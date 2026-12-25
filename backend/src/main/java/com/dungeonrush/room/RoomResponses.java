package com.dungeonrush.room;

public final class RoomResponses {
    private RoomResponses() {
    }

    public record RoomAccessResponse(String roomCode, String token, PlayerRole role) {
    }

    public record RoomResponse(String roomCode, RoomPhase phase, int currentRoom, java.util.List<PublicCombatant> combatants) {
        public static RoomResponse from(Room room) {
            return new RoomResponse(room.code(), room.phase(), room.currentRoom(), room.combatants());
        }
    }
}
