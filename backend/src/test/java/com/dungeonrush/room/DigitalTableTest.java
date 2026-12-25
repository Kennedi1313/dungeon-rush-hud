package com.dungeonrush.room;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DigitalTableTest {
    final ObjectMapper mapper = new ObjectMapper();
    final DigitalTable table = new DigitalTable();
    final Set<String> online = Set.of("gm", "a", "b");
    final List<PublicCombatant> party = List.of(
        new PublicCombatant("eldrin", "Eldrin", "hero", 25, 25, 10, 3, List.of()),
        new PublicCombatant("brok", "Brok", "hero", 30, 30, 12, 4, List.of()));

    ObjectNode frame(String player) {
        return mapper.valueToTree(table.snapshot(player, player.equals("gm"), online));
    }

    void play(String player, String op, String hero) {
        table.play(player, player.equals("gm"), mapper.createObjectNode()
            .put("op", op).put("hero", hero).put("room", 1).put("turn", "1/1/brok"), online);
    }

    void ready(String player,String hero,boolean value) {
        table.play(player,false,mapper.createObjectNode().put("op","ready").put("hero",hero)
                .put("room",1).put("ready",value),online);
    }

    @Test void readyLocksOnlyMyCurrentHeroAndRequiresEveryone() throws Exception {
        var lobby=mapper.createObjectNode().put("screen","lobby");
        lobby.putObject("catalog").put("eldrin","Eldrin").put("brok","Brok");
        table.sync(1,lobby,List.of());
        play("a","pick","eldrin");
        ready("a","eldrin",true);
        play("gm","start","");
        assertFalse(frame("gm").path("locked").asBoolean());
        play("a","pick","brok");
        assertEquals("eldrin",frame("a").path("mine").asText());
        play("b","pick","brok");
        ready("b","eldrin",true);
        play("gm","start","");
        assertFalse(frame("gm").path("canStart").asBoolean());
        ready("b","brok",true);
        assertTrue(frame("gm").path("canStart").asBoolean());
        assertFalse(table.snapshot("gm",true,Set.of("gm","a")).path("canStart").asBoolean());
        var saved=mapper.readValue(mapper.writeValueAsBytes(table.save()),DigitalTable.Save.class);
        assertEquals(Set.of("eldrin","brok"),saved.ready());
        ready("a","eldrin",false);
        play("gm","start","");
        assertFalse(frame("gm").path("locked").asBoolean());
        play("a","leave","");
        play("b","leave","");
        assertTrue(frame("gm").path("readyHeroes").isEmpty());
    }

    @Test void claimsAndDoorAreExclusive() {
        var lobby = mapper.createObjectNode().put("screen", "lobby");
        lobby.putObject("catalog").put("eldrin","Eldrin").put("brok","Brok");
        table.sync(1, lobby, List.of());
        play("gm","pick","eldrin");
        play("a","pick","eldrin");
        play("gm","release","eldrin");
        assertEquals("eldrin",frame("a").path("mine").asText());
        play("b","pick","eldrin");
        assertEquals("", frame("gm").path("mine").asText());
        assertEquals("", frame("b").path("mine").asText());
        play("b","pick","brok");
        ready("a","eldrin",true);
        ready("b","brok",true);
        play("gm","start","");
        var door=mapper.createObjectNode().put("screen","door")
            .put("ack",frame("gm").path("pending").path("id").asInt());
        table.sync(1,door,party);
        play("gm","door","");
        play("b","door","");
        play("a","door","");
        assertEquals(1, frame("a").path("rolls").size());
        assertEquals("brok",frame("a").path("roller").asText());
        assertFalse(frame("a").has("pending"));
        int n=frame("gm").path("pending").path("roll").asInt();
        assertTrue(n>=1 && n<=20);
        table.sync(1,door.put("roll",n).put("ack",frame("gm").path("pending").path("id").asInt()),party);
        play("a","door","");
        assertEquals(1, frame("a").path("rolls").size());
    }

    @Test void privateRollsAndTurnRules() {
        var view=mapper.createObjectNode().put("screen","battle");
        view.putObject("turn").put("combatantId","brok").put("round",1);
        table.sync(1,view,party);
        play("a","resume","eldrin");
        play("b","resume","brok");
        var p=mapper.createObjectNode().put("op","free").put("room",1).put("turn","1/1/brok")
            .put("sides",8).put("count",2).put("mod",3).put("secret",true);
        table.play("a",false,p,online);
        assertEquals(0,frame("gm").path("rolls").size());
        table.play("gm",true,p,online);
        assertEquals(0,frame("a").path("rolls").size());
        assertEquals(1,frame("gm").path("rolls").size());
        table.play("b",false,p.put("count",99),online);
        assertEquals(1,frame("gm").path("rolls").size());
        table.play("b",false,p.put("count",2),online);
        var roll=frame("a").path("rolls").get(0);
        assertFalse(roll.path("secret").asBoolean());
        assertEquals(roll.path("values").get(0).asInt()+roll.path("values").get(1).asInt()+3,
            roll.path("total").asInt());
    }

    @Test void d20UsesOneDieAndAddsTheModifierOnce() {
        for (String mode : List.of("advantage", "disadvantage", "normal")) {
            var game = new DigitalTable();
            var view = mapper.createObjectNode().put("screen","battle");
            view.putObject("turn").put("combatantId","brok").put("round",1);
            game.sync(1, view, party);
            var p = mapper.createObjectNode().put("op","free").put("room",1).put("turn","1/1/brok")
                .put("sides",20).put("count",2).put("mod",-3).put("mode",mode);
            if (!mode.equals("normal")) {
                game.play("gm",true,p.put("sides",8),online);
                game.play("gm",true,p.put("sides",20).put("count",3),online);
                assertTrue(game.snapshot("gm",true,online).path("rolls").isEmpty());
            }
            game.play("gm",true,p.put("count",2),online);
            var roll = game.snapshot("gm",true,online).path("rolls").get(0);
            var values = roll.path("values");
            int a = values.get(0).asInt(), b = values.get(1).asInt();
            int expected = mode.equals("normal") ? a+b : mode.equals("advantage") ? Math.max(a,b) : Math.min(a,b);
            assertEquals(expected-3,roll.path("total").asInt());
            if (mode.equals("normal")) assertFalse(roll.has("kept"));
            else assertEquals(expected,values.get(roll.path("kept").asInt()).asInt());
        }
    }

    @Test void onlyActiveOwnerCanSpendHeldPotionOnce() {
        var view = mapper.createObjectNode().put("screen","battle");
        view.putObject("turn").put("combatantId","brok").put("round",1);
        view.putArray("heldRewardIds").add("pocao-cura").add("sorte-liquida");
        table.sync(1,view,party);
        play("a","resume","eldrin");
        play("b","resume","brok");
        var request = mapper.createObjectNode().put("op","potion").put("room",1)
            .put("turn","1/1/brok").put("rewardId","pocao-cura").put("hero","brok");
        table.play("a",false,request,online);
        table.play("b",false,request.put("turn","1/2/brok"),online);
        table.play("b",false,request.put("turn","1/1/brok").put("rewardId","pocao-vida"),online);
        assertFalse(frame("gm").has("pending"));
        table.play("b",false,request.put("rewardId","pocao-cura"),online);
        table.play("b",false,request.put("rewardId","sorte-liquida"),online);
        var pending = frame("gm").path("pending");
        assertEquals("potion",pending.path("kind").asText());
        assertEquals("pocao-cura",pending.path("rewardId").asText());
        assertEquals("brok",pending.path("hero").asText());
        assertEquals(1,pending.path("round").asInt());
        assertFalse(frame("a").has("pending"));
        var result = pending.path("result");
        assertEquals(8, result.path("sides").asInt());
        assertEquals(2, result.path("values").size());
        assertEquals(0, frame("a").path("rolls").size());
        view.put("ack",pending.path("id").asInt());
        view.putArray("heldRewardIds").add("sorte-liquida");
        table.sync(1,view,party);
        table.sync(1,view,party);
        assertEquals(1,frame("a").path("rolls").size());
        assertEquals(result,frame("b").path("rolls").get(0));
    }

    @Test void reviveRequiresDeadHeroAndAllowsMaster() {
        var view = mapper.createObjectNode().put("screen","battle");
        view.putObject("turn").put("combatantId","brok").put("round",1);
        view.putArray("heldRewardIds").add("pocao-vida");
        table.sync(1,view,List.of(party.get(1),
            new PublicCombatant("eldrin", "Eldrin", "hero", 0, 25, 10, 3, List.of()),
            new PublicCombatant("goblin", "Goblin", "monster", 0, 12, 11, 2, List.of())));
        var request = mapper.createObjectNode().put("op","potion").put("room",1)
            .put("turn","1/1/brok").put("rewardId","pocao-vida");
        for (String target : List.of("", "brok","goblin","unknown")) {
            table.play("gm",true,request.put("targetId",target),online);
            assertFalse(frame("gm").has("pending"));
        }
        table.play("gm",true,request.put("targetId","eldrin"),online);
        assertEquals("eldrin",frame("gm").path("pending").path("targetId").asText());
    }
}
