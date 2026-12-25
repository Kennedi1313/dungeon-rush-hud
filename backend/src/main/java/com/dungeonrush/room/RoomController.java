package com.dungeonrush.room;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/rooms")
public class RoomController {
    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @PostMapping
    public RoomResponses.RoomAccessResponse createRoom(@org.springframework.web.bind.annotation.RequestParam(defaultValue = "false") boolean digital,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "false") boolean arena) {
        return roomService.createRoom(digital, arena);
    }

    @PostMapping("/{code}/join")
    public RoomResponses.RoomAccessResponse joinRoom(@PathVariable String code) {
        return roomService.joinRoom(normalizeCode(code));
    }

    @PostMapping("/{code}/resume")
    public java.util.Map<String,Object> resume(@PathVariable String code,
            @org.springframework.web.bind.annotation.RequestHeader("X-Room-Token") String token) {
        String id=normalizeCode(code);
        var room = roomService.authenticate(id,token);
        if (roomService.arena(id) != null) return java.util.Map.of("arena",true);
        if (!room.masterToken().equals(token)) return java.util.Map.of("role","VIEWER");
        var state = roomService.resume(id,token);
        return java.util.Map.of("digital",roomService.table(id)!=null,
            "save",state==null ? com.fasterxml.jackson.databind.node.NullNode.instance : state);
    }

    @GetMapping("/{code}")
    public RoomResponses.RoomResponse getRoom(@PathVariable String code) {
        return roomService.getRoom(normalizeCode(code));
    }

    private String normalizeCode(String code) {
        String normalized = code.trim().toUpperCase();
        if (!normalized.matches("[A-Z2-9]{6}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código de sala inválido");
        }
        return normalized;
    }
}
