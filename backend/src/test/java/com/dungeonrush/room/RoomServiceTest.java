package com.dungeonrush.room;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class RoomServiceTest {
    private final RoomService service = new RoomService();

    @Test
    void onlyMasterCanPublishBattleView() {
        var master = service.createRoom();
        var viewer = service.joinRoom(master.roomCode());
        var hero = new PublicCombatant("eldrin", "Eldrin", "hero", 20, 25, 10, 3, List.of());
        assertThrows(ResponseStatusException.class, () ->
                service.syncView(master.roomCode(), viewer.token(), RoomPhase.BATTLE, 1, List.of(hero)));
        assertThrows(ResponseStatusException.class, () ->
                service.syncCombatants(master.roomCode(), viewer.token(), List.of(hero), 1));
        assertThrows(ResponseStatusException.class, () ->
                service.applyMasterCommand(master.roomCode(), viewer.token(), new RoomCommand("START_COMBAT", null, null)));
        var room = service.syncView(master.roomCode(), master.token(), RoomPhase.BATTLE, 1, List.of(hero));
        assertEquals(RoomPhase.BATTLE, room.phase());
        assertEquals(List.of(hero), service.authenticate(master.roomCode(), viewer.token()).combatants());
    }

    @Test
    void nextRoomReplacesPreviousCombatants() {
        var master = service.createRoom();
        var monster = new PublicCombatant("ogro", "Ogro", "monster", 35, 35, 10, 1, List.of());
        service.syncView(master.roomCode(), master.token(), RoomPhase.BATTLE, 1, List.of(monster));
        var room = service.syncView(master.roomCode(), master.token(), RoomPhase.ROOM_PREPARATION, 2, List.of());
        assertEquals(2, room.currentRoom());
        assertTrue(room.combatants().isEmpty());
    }

    @Test
    void retainsPresentationForLateViewers() {
        var master = service.createRoom();
        var presentation = new ObjectMapper().createObjectNode().put("screen", "door").put("roll", 2);
        service.syncView(master.roomCode(), master.token(), RoomPhase.ROOM_PREPARATION, 2, List.of(), presentation);
        var viewer = service.joinRoom(master.roomCode());
        assertEquals("door", service.presentationFor(service.authenticate(master.roomCode(), viewer.token()).code()).path("screen").asText());
        assertThrows(ResponseStatusException.class, () -> service.syncView(master.roomCode(), viewer.token(),
                RoomPhase.BATTLE, 2, List.of(), presentation));
    }
}
