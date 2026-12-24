package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;

public record RoomStateMessage(
        String type,
        String roomCode,
        RoomPhase phase,
        int currentRoom,
        PlayerRole role,
        java.util.List<PublicCombatant> combatants,
        boolean masterOnline,
        int viewerCount,
        JsonNode presentation) {
}
