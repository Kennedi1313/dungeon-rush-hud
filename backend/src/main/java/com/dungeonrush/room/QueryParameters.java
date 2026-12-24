package com.dungeonrush.room;

import java.util.Arrays;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.web.socket.WebSocketSession;

final class QueryParameters {
    private QueryParameters() {
    }

    static Map<String, String> from(WebSocketSession session) {
        String query = session.getUri() == null ? "" : session.getUri().getQuery();
        return Arrays.stream(query == null ? new String[0] : query.split("&"))
                .map(pair -> pair.split("=", 2))
                .filter(pair -> pair.length == 2)
                .collect(Collectors.toMap(pair -> pair[0], pair -> pair[1]));
    }
}
