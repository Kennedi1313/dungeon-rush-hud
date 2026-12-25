package com.dungeonrush.room;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import java.io.IOException;
import org.springframework.web.server.ResponseStatusException;
import com.fasterxml.jackson.core.JsonProcessingException;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.adapter.standard.StandardWebSocketSession;

@Component
public class RoomWebSocketHandler extends TextWebSocketHandler {
    @Value("${dungeon.online:false}")
    private boolean online;
    private final ObjectMapper objectMapper;
    private final RoomService roomService;
    private final Map<String, Set<WebSocketSession>> sessionsByRoom = new ConcurrentHashMap<>();

    public RoomWebSocketHandler(ObjectMapper objectMapper, RoomService roomService) {
        this.objectMapper = objectMapper;
        this.roomService = roomService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        session.setTextMessageSizeLimit(1024);
        if (session instanceof StandardWebSocketSession standard) {
            standard.getNativeSession().setMaxIdleTimeout(12_000L);
        }
        // Only local mode accepts clients built before the AUTH frame.
        if (!online && session.getUri() != null && session.getUri().getQuery() != null) {
            Map<String, String> query = QueryParameters.from(session);
            authenticate(session, query.get("roomCode"), query.get("token"));
        }
    }

    private void authenticate(WebSocketSession session, String code, String token) throws IOException {
        Room room;
        try {
            room = roomService.authenticate(code, token);
        } catch (ResponseStatusException invalid) {
            session.close(invalid.getStatusCode().is5xxServerError() ? CloseStatus.SERVER_ERROR : new CloseStatus(4404, "Room unavailable"));
            return;
        }
        // Allow timer throttling on phones, then retire abandoned connections.
        if (session instanceof StandardWebSocketSession standard) {
            standard.getNativeSession().setMaxIdleTimeout(90_000L);
        }
        session.setTextMessageSizeLimit(262144);
        PlayerRole role = room.masterToken().equals(token) ? PlayerRole.MASTER : PlayerRole.VIEWER;
        session.getAttributes().put("roomCode", room.code());
        session.getAttributes().put("token", token);
        session.getAttributes().put("role", role);
        // One writer per credential. A resumed tab replaces the previous socket.
        var replaced = new java.util.ArrayList<WebSocketSession>();
        sessionsByRoom.compute(room.code(), (key, current) -> {
            Set<WebSocketSession> active = current == null ? ConcurrentHashMap.newKeySet() : current;
            for (var peer : active) {
                if (token.equals(peer.getAttributes().get("token"))) replaced.add(peer);
            }
            active.removeAll(replaced);
            active.add(session);
            return active;
        });
        for (var peer : replaced) {
            try {
                send(peer, new TextMessage("SESSION_REPLACED"));
                peer.close(new CloseStatus(4409, "Session resumed elsewhere"));
            }
            catch (IOException | IllegalStateException ignored) { }
        }
        broadcast(room.code());
    }

    @Override
    public void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String roomCode = (String) session.getAttributes().get("roomCode");
        String token = (String) session.getAttributes().get("token");
        if (roomCode == null) {
            try {
                var auth = objectMapper.readTree(message.getPayload());
                if (!"AUTH".equals(auth.path("type").asText())) {
                    session.close(CloseStatus.POLICY_VIOLATION);
                    return;
                }
                authenticate(session, auth.path("roomCode").asText(), auth.path("token").asText());
            } catch (JsonProcessingException invalid) {
                session.close(CloseStatus.BAD_DATA);
            }
            return;
        }
        var members = sessionsByRoom.get(roomCode);
        if (members == null || !members.contains(session)) return;
        if ("PING".equals(message.getPayload())) {
            send(session, new TextMessage("PONG"));
            return;
        }

        RoomCommand command;
        try {
            command = objectMapper.readValue(message.getPayload(), RoomCommand.class);
        } catch (JsonProcessingException | RuntimeException exception) {
            return;
        }
        if (command == null) return;
        boolean master = session.getAttributes().get("role") == PlayerRole.MASTER;
        var table = roomService.table(roomCode);
        var arena = roomService.arena(roomCode);
        if (arena != null && !"PLAY".equals(command.type())) return;
        if ((arena != null || table != null) && "PLAY".equals(command.type())) {
            var peers = sessionsByRoom.get(roomCode);
            if (peers == null) return;
            var tokens = onlineTokens(peers);
            roomService.play(roomCode, token, command.payload(), tokens);
            broadcast(roomCode);
            return;
        }
        if (!master) return;
        if ("SYNC_VIEW".equals(command.type())) {
            if (command.payload() == null) return;
            try {
                RoomPhase phase = RoomPhase.valueOf(command.payload().path("phase").asText());
                List<PublicCombatant> combatants = objectMapper.convertValue(command.payload().get("combatants"),
                        objectMapper.getTypeFactory().constructCollectionType(java.util.List.class, PublicCombatant.class));
                roomService.syncView(roomCode, token, phase, command.payload().path("currentRoom").asInt(0),
                        combatants, command.payload().get("presentation"), command.payload().get("save"));
                broadcast(roomCode);
            } catch (IllegalArgumentException exception) {
                return;
            }
            return;
        }
        if (table != null) return;
        if ("SYNC_COMBATANTS".equals(command.type())) {
            if (command.payload() == null || command.payload().get("combatants") == null) return;
            roomService.syncCombatants(roomCode, token,
                    objectMapper.convertValue(command.payload().get("combatants"), objectMapper.getTypeFactory().constructCollectionType(java.util.List.class, PublicCombatant.class)),
                    command.payload().path("currentRoom").asInt(1));
            broadcast(roomCode);
            return;
        }
        if (!"START_COMBAT".equals(command.type()) && !"ADVANCE_ROOM".equals(command.type())) return;
        roomService.applyMasterCommand(roomCode, token, command);
        broadcast(roomCode);
    }

    private void send(WebSocketSession session, TextMessage message) {
        synchronized (session) {
            try {
                if (session.isOpen()) session.sendMessage(message);
            } catch (IOException | IllegalStateException failure) {
                // A lost phone connection must not interrupt updates for the other clients.
                try { session.close(CloseStatus.SERVER_ERROR); } catch (IOException ignored) { }
            }
        }
    }

    private Set<String> onlineTokens(Set<WebSocketSession> sessions) {
        return sessions.stream().filter(WebSocketSession::isOpen)
                .map(peer -> (String) peer.getAttributes().get("token")).collect(java.util.stream.Collectors.toSet());
    }

    private void broadcast(String code) throws IOException {
        Set<WebSocketSession> sessions = sessionsByRoom.get(code);
        if (sessions == null) return;
        synchronized (sessions) {
            var active = sessions.stream().filter(WebSocketSession::isOpen).toList();
            int viewers = (int) active.stream().filter(s -> s.getAttributes().get("role") == PlayerRole.VIEWER).count();
            var state = roomService.snapshot(code, active.size() > viewers, viewers);
            var arena = roomService.arena(code);
            if (arena != null) {
                var tokens = onlineTokens(sessions);
                for (var peer : active) {
                    var frame = arena.frame(code, (String) peer.getAttributes().get("token"),
                            peer.getAttributes().get("role") == PlayerRole.MASTER, tokens, objectMapper);
                    send(peer,new TextMessage(objectMapper.writeValueAsString(frame)));
                }
                return;
            }
            var table = roomService.table(code);
            if (table != null) {
                var tokens = onlineTokens(sessions);
                for (var peer : active) {
                    var data = (com.fasterxml.jackson.databind.node.ObjectNode) objectMapper.valueToTree(state);
                    data.set("digital", table.snapshot((String)peer.getAttributes().get("token"),
                            peer.getAttributes().get("role")==PlayerRole.MASTER, tokens));
                    send(peer,new TextMessage(objectMapper.writeValueAsString(data)));
                }
                return;
            }
            var message = new TextMessage(objectMapper.writeValueAsString(state));
            for (var peer : active) send(peer, message);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws IOException {
        String code = (String) session.getAttributes().get("roomCode");
        if (code == null) return;
        sessionsByRoom.computeIfPresent(code, (key, active) -> {
            active.remove(session);
            return active.isEmpty() ? null : active;
        });
        broadcast(code);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        if (session.isOpen()) session.close(CloseStatus.SERVER_ERROR);
    }
}
