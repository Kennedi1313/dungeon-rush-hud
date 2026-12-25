package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.Map;

/** The server validates Arena actions against the same sheets bundled into the web client. */
final class HeroCatalog {
    record Hero(String name, int hp, int ac, int initiative, Map<String, Integer> limits) {}

    static Map<String, Hero> load() {
        var heroes = new HashMap<String, Hero>();
        SharedCatalog.load("heroes").forEach((id, sheet) ->
            heroes.put(id, new Hero(sheet.required("name").asText(), sheet.required("hp").asInt(),
                sheet.required("ac").asInt(), sheet.required("initiative").asInt(), limits(sheet))));
        return Map.copyOf(heroes);
    }

    private static Map<String, Integer> limits(JsonNode sheet) {
        var result = new HashMap<String, Integer>();
        for (var group : sheet.required("groups")) {
            for (var ability : group.required("abilities")) {
                boolean ki = ability.has("kiPool");
                if (!ki && !ability.has("perRoom")) continue;
                int limit = ability.get(ki ? "kiPool" : "perRoom").asInt();
                // Preserve the full counter key used by existing rooms.
                String title = ability.required("name").asText() + " · " + limit + (ki ? " por sala" : "x por sala");
                if (limit < 1 || result.put(title, limit) != null)
                    throw new IllegalStateException("Limite inválido: " + title);
            }
        }
        return Map.copyOf(result);
    }
}
