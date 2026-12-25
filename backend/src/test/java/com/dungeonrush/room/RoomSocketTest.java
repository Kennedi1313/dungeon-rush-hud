package com.dungeonrush.room;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.util.HashMap;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.*;

class RoomSocketTest {
    private final RoomService service = new RoomService();
    private final ObjectMapper mapper = new ObjectMapper();
    private final RoomWebSocketHandler handler = new RoomWebSocketHandler(mapper, service);

    private WebSocketSession connect(RoomResponses.RoomAccessResponse access) throws Exception {
        var socket = mock(WebSocketSession.class);
        when(socket.getAttributes()).thenReturn(new HashMap<>());
        when(socket.isOpen()).thenReturn(true);
        when(socket.getUri()).thenReturn(URI.create("ws://localhost/ws?roomCode=" + access.roomCode() + "&token=" + access.token()));
        handler.afterConnectionEstablished(socket);
        return socket;
    }

    @Test void authenticatesOnlineWithoutCredentialsInUrl() throws Exception {
        var access = service.createRoom();
        var socket = mock(WebSocketSession.class);
        when(socket.getAttributes()).thenReturn(new HashMap<>());
        when(socket.isOpen()).thenReturn(true);
        when(socket.getUri()).thenReturn(URI.create("wss://game.example/ws"));
        handler.afterConnectionEstablished(socket);
        verify(socket, never()).sendMessage(any());
        var auth = java.util.Map.of("type", "AUTH", "roomCode", access.roomCode(), "token", access.token());
        handler.handleTextMessage(socket, new TextMessage(mapper.writeValueAsString(auth)));
        assertEquals(PlayerRole.MASTER, socket.getAttributes().get("role"));
        verify(socket).sendMessage(new TextMessage(mapper.writeValueAsString(service.snapshot(access.roomCode(), true, 0))));
    }

    @Test void presenceAndPrivacy() throws Exception {
        var master = service.createRoom();
        var viewer = service.joinRoom(master.roomCode());
        var host = connect(master);
        var phone = connect(viewer);
        var snapshot = mapper.writeValueAsString(service.snapshot(master.roomCode(), true, 1));
        assertFalse(snapshot.contains(viewer.token()));
        assertFalse(snapshot.contains(master.token()));
        verify(phone).sendMessage(new TextMessage(snapshot));
        handler.afterConnectionClosed(host, CloseStatus.NORMAL);
        verify(phone).sendMessage(new TextMessage(mapper.writeValueAsString(service.snapshot(master.roomCode(), false, 1))));
        handler.handleTextMessage(phone, new TextMessage("PING"));
        verify(phone).sendMessage(new TextMessage("PONG"));
    }

    @Test void unavailableRoomStopsRetries() throws Exception {
        var expired = new RoomService().createRoom();
        verify(connect(expired)).close(new CloseStatus(4404, "Room unavailable"));
    }

    @Test void resumingReplacesStaleMasterWithoutCountingDuplicateViewers() throws Exception {
        var master = service.createRoom();
        var viewer = service.joinRoom(master.roomCode());
        var first = connect(master);
        var phone = connect(viewer);
        var current = connect(master);
        var newPhone = connect(viewer);
        var moved = new CloseStatus(4409, "Session resumed elsewhere");
        verify(first).close(moved);
        verify(phone).close(moved);
        handler.handleTextMessage(first, new TextMessage("PING"));
        verify(first, never()).sendMessage(new TextMessage("PONG"));
        handler.afterConnectionClosed(first, moved);
        handler.afterConnectionClosed(phone, moved);
        var expected = new TextMessage(mapper.writeValueAsString(service.snapshot(master.roomCode(), true, 1)));
        verify(current, atLeastOnce()).sendMessage(expected);
        verify(newPhone, atLeastOnce()).sendMessage(expected);
    }
}
