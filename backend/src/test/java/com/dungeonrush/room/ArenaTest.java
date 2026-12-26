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
        var edit=command("adjust").put("hp",10).put("ac",15);
        edit.putArray("statuses").add("Vantagem");
        edit.putArray("timedStatuses").add("Vantagem");
        edit.putArray("markers").addObject().put("id","one").put("icon","wave").put("color","#78bde8").put("value",2);
        var counter = edit.withArray("markers").addObject().put("id","two").put("kind","counter")
            .put("name","Almas").put("icon","skull").put("color","#a9d391").put("max",5);
        assertFalse(send(0,edit));
        counter.put("value",6);
        assertFalse(send(0,edit));
        counter.put("value",0);
        assertTrue(send(0,edit));
        counter.put("value",3);
        assertTrue(send(0,edit));
        var skill=command("use").put("ability","Ataque Preciso · ação bônus · 2x por sala").put("delta",1);
        assertTrue(send(0,skill)); assertTrue(send(0,skill)); assertFalse(send(0,skill));
        arena=new Arena(arena.save());
        assertEquals(15,arena.save().stats().get("seat-0").ac());
        assertEquals(2,arena.save().uses().get("seat-0").get(skill.get("ability").asText()));
        assertFalse(arena.save().uses().containsKey("seat-2"));
        skill.put("delta",-1);
        for (int i=0; i<3; i++) assertTrue(send(0,skill));
        assertEquals(-1,arena.save().uses().get("seat-0").get(skill.get("ability").asText()));
        for(int n=0;n<4;n++){
            int i=Integer.parseInt(view().at("/presentation/turn/combatantId").asText().substring(5));
            assertTrue(send(i,command("end")));
        }
        assertTrue(arena.save().stats().get("seat-0").statuses().isEmpty());
        assertEquals(1,arena.save().stats().get("seat-0").markers().get(0).value());
        var savedCounter = arena.save().stats().get("seat-0").markers().get(1);
        assertEquals("Almas",savedCounter.name());
        assertEquals(3,savedCounter.value());
        assertEquals(5,savedCounter.max());
        assertEquals(30,arena.save().hp().get("seat-2"));
        assertEquals(10,arena.save().hp().get("seat-0"));
    }

    @Test void manualExcessHpPersistsPerSeatForAnyHero() {
        var picks = new String[]{"luthien", "azrael", "azrael", "fenrir"};
        for (int i=0; i<4; i++) {
            assertTrue(send(i, command("seat").put("slot",i)));
            assertTrue(send(i, command("pick").put("target",picks[i])));
            assertTrue(send(i, command("ready").put("ready",true)));
        }
        assertTrue(send(0, command("adjust").put("hp",26)));
        assertTrue(send(3, command("adjust").put("hp",41)));
        assertTrue(send(1, command("adjust").put("hp",41)));
        assertFalse(send(1, command("adjust").put("hp",1000)));
        arena = new Arena(arena.save());
        assertEquals(41, arena.save().hp().get("seat-1"));
        assertEquals(35, arena.save().hp().get("seat-2"));
        assertTrue(send(1, command("adjust").put("hp",38)));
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
        assertFalse(send(0,command("rematch")));
        assertEquals("DEFEAT",arena.frame("ABCDEF","p2",false,online,mapper).path("phase").asText());
        assertFalse(send(0,roll));
        assertEquals(1,view().at("/digital/rolls").size());
    }
}
