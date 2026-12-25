package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RoomService {
    private static final int FINAL_ROOM = 5;
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private final Map<String, JsonNode> presentations = new ConcurrentHashMap<>();
    private final Map<String, String> viewerTokens = new ConcurrentHashMap<>();

    private final Map<String, Arena> arenas = new ConcurrentHashMap<>();
    private final Map<String, DigitalTable> tables = new ConcurrentHashMap<>();

    private final Map<String, JsonNode> games = new ConcurrentHashMap<>();
    private final Map<String, Long> versions = new ConcurrentHashMap<>();
    private final RoomStore store;

    public RoomService() { this.store = null; }

    @org.springframework.beans.factory.annotation.Autowired
    RoomService(RoomStore store) { this.store = store.enabled() ? store : null; }

    synchronized Arena arena(String code) { return arenas.get(code); }

    synchronized DigitalTable table(String code) { return tables.get(code); }

    synchronized JsonNode resume(String code, String token) {
        authenticateMaster(code,token);
        return games.get(code);
    }

    synchronized void play(String code, String token, JsonNode payload, java.util.Set<String> online) {
        var room = authenticate(code,token);
        var table = tables.get(code);
        var arena = arenas.get(code);
        if (arena != null) {
            if (arena.play(token,room.masterToken().equals(token),payload,online)) persist(code);
            return;
        }
        if(table == null || !online.contains(room.masterToken())) return;
        var before = table.save();
        table.play(token,room.masterToken().equals(token),payload,online);
        if(!before.equals(table.save())) persist(code);
    }

    private void persist(String code) {
        if(store == null) return;
        var table = tables.get(code);
        long version = versions.getOrDefault(code,0L);
        try {
            store.write(new RoomStore.Save(rooms.get(code),presentations.get(code),games.get(code),
                    table == null ? null : table.save(), arenas.containsKey(code) ? arenas.get(code).save() : null), version);
            versions.put(code,version+1);
        } catch(RuntimeException failure) {
            rooms.remove(code);
            tables.remove(code);
            arenas.remove(code);
            games.remove(code);
            presentations.remove(code);
            versions.remove(code);
            throw failure;
        }
    }

    private synchronized Room lookup(String code) {
        var room = rooms.get(code);
        if(room != null || store == null) return room;
        var stored = store.load(code);
        if(stored == null) return null;
        var data = stored.save();
        room = data.room();
        if (data.arena() != null) arenas.put(code, new Arena(data.arena()));
        if(data.digital()!=null) tables.put(code,DigitalTable.restore(data.digital(),room,data.view()));
        if(data.view()!=null && data.view().isObject()) presentations.put(code,data.view());
        if(data.game()!=null && data.game().isObject()) games.put(code,data.game());
        versions.put(code,stored.version());
        for (var player : room.players()) viewerTokens.put(player.token(),code);
        rooms.put(code,room);
        return room;
    }

    public RoomResponses.RoomAccessResponse createRoom() { return createRoom(false); }

    public RoomResponses.RoomAccessResponse createRoom(boolean digital) { return createRoom(digital,false); }

    public synchronized RoomResponses.RoomAccessResponse createRoom(boolean digital, boolean arena) {
        String code;
        do {
            code = generateCode();
        } while (lookup(code)!=null);

        String masterToken = UUID.randomUUID().toString();
        Room room = new Room(code, masterToken, RoomPhase.ROOM_PREPARATION, 1, Instant.now(), List.of(), List.of());
        if (arena) arenas.put(code, new Arena(!digital));
        else if (digital) tables.put(code, new DigitalTable());
        rooms.put(code, room);
        persist(code);
        return new RoomResponses.RoomAccessResponse(code, masterToken, PlayerRole.MASTER);
    }

    public synchronized RoomResponses.RoomAccessResponse joinRoom(String code) {
        findRoom(code);
        String viewerToken = UUID.randomUUID().toString();
        viewerTokens.put(viewerToken, code.toUpperCase());
        Room room = findRoom(code);
        rooms.put(room.code(), new Room(room.code(), room.masterToken(), room.phase(), room.currentRoom(), room.createdAt(), room.combatants(), appendPlayer(room.players(), viewerToken)));
        persist(room.code());
        return new RoomResponses.RoomAccessResponse(code.toUpperCase(), viewerToken, PlayerRole.VIEWER);
    }

    public RoomResponses.RoomResponse getRoom(String code) {
        return RoomResponses.RoomResponse.from(findRoom(code));
    }

    public Room authenticate(String code, String token) {
        if (code == null || token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais ausentes");
        }
        Room room = findRoom(code);
        if (!room.masterToken().equals(token) && !room.code().equals(viewerTokens.get(token))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido");
        }
        return room;
    }

    public synchronized Room applyMasterCommand(String code, String token, RoomCommand command) {
        Room room = authenticateMaster(code, token);
        Room updated = switch (command.type()) {
            case "START_COMBAT" -> new Room(room.code(), room.masterToken(), RoomPhase.BATTLE, room.currentRoom(), room.createdAt(), room.combatants(), room.players());
            case "ADVANCE_ROOM" -> {
                if (room.currentRoom() >= FINAL_ROOM) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A sala final não pode avançar");
                }
                yield new Room(room.code(), room.masterToken(), RoomPhase.ROOM_PREPARATION, room.currentRoom() + 1, room.createdAt(),
                    room.combatants().stream().filter(combatant -> "hero".equals(combatant.type())).toList(), room.players());
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comando desconhecido");
        };
        rooms.put(updated.code(), updated);
        persist(updated.code());
        return updated;
    }

    public synchronized Room syncCombatants(String code, String token, List<PublicCombatant> combatants, int currentRoom) {
        Room room = authenticateMaster(code, token);
        if (currentRoom < 1 || currentRoom > FINAL_ROOM) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sala inválida");
        }
        Map<String, PublicCombatant> merged = new LinkedHashMap<>();
        room.combatants().forEach(combatant -> merged.put(combatant.id(), combatant));
        combatants.forEach(combatant -> merged.put(combatant.id(), combatant));
        Room updated = new Room(room.code(), room.masterToken(), room.phase(), currentRoom, room.createdAt(), List.copyOf(merged.values()), room.players());
        rooms.put(updated.code(), updated);
        persist(updated.code());
        return updated;
    }

    private Room authenticateMaster(String code, String token) {
        Room room = authenticate(code, token);
        if (!room.masterToken().equals(token)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas o mestre pode editar a sala");
        }
        return room;
    }

    public synchronized Room syncView(String code, String token, RoomPhase phase, int currentRoom, List<PublicCombatant> combatants) {
        return syncView(code, token, phase, currentRoom, combatants, null);
    }

    public synchronized Room syncView(String code, String token, RoomPhase phase, int currentRoom, List<PublicCombatant> combatants, JsonNode presentation) {
        return syncView(code,token,phase,currentRoom,combatants,presentation,null);
    }

    synchronized Room syncView(String code, String token, RoomPhase phase, int currentRoom,
                               List<PublicCombatant> combatants, JsonNode presentation, JsonNode game) {
        Room room = authenticateMaster(code, token);
        if (phase == null || currentRoom < 1 || currentRoom > FINAL_ROOM || combatants == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado inválido");
        }
        Room updated = new Room(room.code(), room.masterToken(), phase, currentRoom, room.createdAt(), List.copyOf(combatants), room.players());
        rooms.put(updated.code(), updated);
        if (table(code) != null) table(code).sync(currentRoom, presentation, combatants);
        if (presentation != null && presentation.isObject()) presentations.put(room.code(), presentation.deepCopy());
        else presentations.remove(room.code());
        if(game!=null && game.isObject()) games.put(code,game.deepCopy());
        persist(updated.code());
        return updated;
    }

    synchronized RoomStateMessage snapshot(String code, boolean masterOnline, int viewerCount) {
        Room room = findRoom(code);
        return new RoomStateMessage("ROOM_STATE", room.code(), room.phase(), room.currentRoom(),
                null, room.combatants(), masterOnline, viewerCount, presentationFor(code));
    }

    public JsonNode presentationFor(String code) {
        return presentations.get(code);
    }

    public synchronized Room selectHero(String code, String playerToken, String heroId) {
        if (!viewerTokens.containsKey(playerToken)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas players podem escolher heróis");
        }
        Room room = authenticate(code, playerToken);
        if (room.phase() == RoomPhase.BATTLE) throw new ResponseStatusException(HttpStatus.CONFLICT, "A seleção já foi encerrada");
        if (room.players().stream().anyMatch(player -> heroId.equals(player.heroId()) && !player.token().equals(playerToken))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este herói já foi escolhido");
        }
        List<PlayerSlot> players = room.players().stream()
                .map(player -> player.token().equals(playerToken) ? new PlayerSlot(player.token(), heroId, player.ready()) : player)
                .toList();
        Room updated = new Room(room.code(), room.masterToken(), room.phase(), room.currentRoom(), room.createdAt(), room.combatants(), players);
        rooms.put(updated.code(), updated);
        persist(updated.code());
        return updated;
    }

    public synchronized Room toggleReady(String code, String playerToken) {
        if (!viewerTokens.containsKey(playerToken)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas players podem confirmar presença");
        }
        Room room = authenticate(code, playerToken);
        PlayerSlot player = room.players().stream().filter(item -> item.token().equals(playerToken)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player não encontrado"));
        if (player.heroId() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Escolha um herói antes de confirmar");
        }
        List<PlayerSlot> players = room.players().stream()
                .map(item -> item.token().equals(playerToken) ? new PlayerSlot(item.token(), item.heroId(), !item.ready()) : item)
                .toList();
        Room updated = new Room(room.code(), room.masterToken(), room.phase(), room.currentRoom(), room.createdAt(), room.combatants(), players);
        rooms.put(updated.code(), updated);
        persist(updated.code());
        return updated;
    }

    private List<PlayerSlot> appendPlayer(List<PlayerSlot> players, String token) {
        return java.util.stream.Stream.concat(players.stream(), java.util.stream.Stream.of(new PlayerSlot(token, null, false))).toList();
    }

    private Room findRoom(String code) {
        Room room = lookup(code.toUpperCase());
        if (room == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Sala não encontrada");
        }
        return room;
    }

    private String generateCode() {
        StringBuilder code = new StringBuilder(6);
        for (int index = 0; index < 6; index++) {
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
