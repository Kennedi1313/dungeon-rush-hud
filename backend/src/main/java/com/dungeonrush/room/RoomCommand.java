package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;

public record RoomCommand(String type, JsonNode payload, String heroId) {
}
