package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/** The server validates Arena actions against the same sheets bundled into the web client. */
final class HeroCatalog {
    record Hero(String name, int hp, int ac, int initiative, Map<String, Integer> limits) {}

    static Map<String, Hero> load() {
        var mapper = new ObjectMapper();
        var heroes = new HashMap<String, Hero>();
        try {
            var files = new PathMatchingResourcePatternResolver().getResources("classpath*:heroes/*.json");
            for (var file : files) {
                try (var stream = file.getInputStream()) {
                    var sheet = mapper.readTree(stream);
                    var id = sheet.required("id").asText();
                    var hero = new Hero(sheet.required("name").asText(), sheet.required("hp").asInt(),
                        sheet.required("ac").asInt(), sheet.required("initiative").asInt(), limits(sheet));
                    if (!(id + ".json").equals(file.getFilename()) || heroes.put(id, hero) != null)
                        throw new IllegalStateException("Ficha inválida ou repetida: " + id);
                }
            }
        } catch (IOException e) {
            throw new IllegalStateException("Erro ao carregar as fichas", e);
        }
        if (heroes.isEmpty()) throw new IllegalStateException("Catálogo de heróis vazio");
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
