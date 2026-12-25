package com.dungeonrush.room;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.Set;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ArenaTest {
    final ObjectMapper mapper = new ObjectMapper();
    final Set<String> online = Set.of("p0","p1","p2","p3");
    Arena arena = new Arena(false);

    ObjectNode view() { return arena.frame("ABCDEF","p0",true,online,mapper); }
    ObjectNode command(String op) {
        return mapper.createObjectNode().put("op",op).put("room",1)
            .put("turn",view().path("digital").path("turn").asText());
    }
    boolean send(int i,ObjectNode cmd) { return arena.play("p"+i,i==0,cmd,online); }

    @Test void mirrorsOnOppositeTeams() {
        arena = new Arena(true);
        for(int i=0;i<4;i++) {
            assertTrue(send(i,command("seat").put("slot",i)));
            assertTrue(send(i,command("pick").put("target",i%2==0?"cedric":"atlas")));
            assertTrue(send(i,command("ready").put("ready",true)));
        }
        arena = new Arena(arena.save());
        assertTrue(view().at("/arena/physical").asBoolean());
        int active=Integer.parseInt(view().at("/presentation/turn/combatantId").asText().substring(5));
        assertFalse(send(active,command("free").put("count",1).put("sides",20)));
        assertTrue(send(active,command("end")));
        assertTrue(send(0,command("adjust").put("hp",10)));
        assertEquals(30,arena.save().hp().get("seat-2"));
        assertEquals(10,arena.save().hp().get("seat-0"));
    }

    @Test void manualMatch() throws Exception {
        var names = new String[]{"nyssa","cedric","eldrin","atlas"};
        for(int i=0;i<4;i++){
            assertTrue(send(i,command("seat").put("slot",i)));
            if(i==1) assertFalse(send(i,command("pick").put("target","nyssa")));
            assertTrue(send(i,command("pick").put("target",names[i])));
            assertTrue(send(i,command("ready").put("ready",true)));
        }
        assertEquals("seat-0",view().at("/presentation/turn/combatantId").asText());
        var roll=command("free").put("count",2).put("sides",20).put("mode","advantage");
        assertFalse(send(1,roll));
        assertFalse(send(0,command("attack").put("target","atlas")));
        assertTrue(send(0,roll));
        assertEquals(40,arena.save().hp().get("seat-3"));
        var pass=command("end");
        assertFalse(send(2,pass));
        assertTrue(send(0,pass));
        assertFalse(send(0,pass));
        assertTrue(send(3,command("adjust").put("hp",0)));
        arena=new Arena(mapper.readValue(mapper.writeValueAsBytes(arena.save()),Arena.Save.class));
        assertEquals(1,view().at("/digital/rolls").size());
        assertEquals(0,arena.save().hp().get("seat-3"));
        assertTrue(send(2,command("adjust").put("hp",0)));
        assertEquals(0,arena.save().winner());
        assertTrue(send(0,command("rematch")));
        assertFalse(send(0,roll));
        assertEquals(0,view().at("/digital/rolls").size());
    }
}
