package com.dungeonrush.room;

import java.util.List;

public record PublicCombatant(
        String id,
        String name,
        String type,
        int hp,
        int maxHp,
        int ac,
        int initiative,
        List<String> statuses) {
}
