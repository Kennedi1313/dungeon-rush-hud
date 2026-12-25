package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/** Reads the same versioned sheets as the web client, including from the packaged JAR. */
final class SharedCatalog {
    static Map<String, JsonNode> load(String category) {
        var mapper = new ObjectMapper();
        var sheets = new HashMap<String, JsonNode>();
        try {
            var files = new PathMatchingResourcePatternResolver()
                .getResources("classpath*:" + category + "/*.json");
            for (var file : files) {
                try (var stream = file.getInputStream()) {
                    var sheet = mapper.readTree(stream);
                    var id = sheet.required("id").asText();
                    if (!(id + ".json").equals(file.getFilename()) || sheets.put(id, sheet) != null)
                        throw new IllegalStateException("Ficha inválida ou repetida: " + id);
                }
            }
        } catch (IOException e) {
            throw new IllegalStateException("Erro ao carregar " + category, e);
        }
        if (sheets.isEmpty()) throw new IllegalStateException("Catálogo vazio: " + category);
        return Map.copyOf(sheets);
    }
}
