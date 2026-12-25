package com.dungeonrush.room;

import java.time.Instant;
import java.util.List;

public record Room(
        String code,
        String masterToken,
        RoomPhase phase,
        int currentRoom,
        Instant createdAt,
        List<PublicCombatant> combatants,
        List<PlayerSlot> players) {
}
