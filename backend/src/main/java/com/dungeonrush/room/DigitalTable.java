package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.security.SecureRandom;
import java.util.*;

/** One monitor per table serializes claims, die rolls and acknowledgements. */
final class DigitalTable {
    private static final Map<String, JsonNode> POTIONS = SharedCatalog.load("potions");
    private static final Map<String, JsonNode> TRAPS = SharedCatalog.load("traps");
    private static final Set<Integer> DICE = Set.of(4,6,8,10,12,20,100);
    private static final SecureRandom RANDOM = new SecureRandom();
    private final Map<String,String> owners = new LinkedHashMap<>();
    private final Set<String> ready = new HashSet<>();
    private final Map<String,Integer> saves = new HashMap<>();
    private final List<ObjectNode> history = new ArrayList<>();
    private final Map<String,Long> cooldown = new HashMap<>();
    private final JsonNodeFactory json = JsonNodeFactory.instance;
    private JsonNode view = json.objectNode();
    private List<PublicCombatant> units = List.of();
    private ObjectNode pending;
    private boolean locked;
    private int room, seq;
    private String turn = "", roller = "";
    record Save(Map<String,String> owners, Map<String,Integer> saves, List<ObjectNode> history,
                ObjectNode pending, boolean locked, int seq, String roller, Set<String> ready) {}

    synchronized Save save() {
        return new Save(new LinkedHashMap<>(owners), Map.copyOf(saves), List.copyOf(history),
                pending, locked, seq, roller,Set.copyOf(ready));
    }

    static DigitalTable restore(Save save, Room room, JsonNode view) {
        var table = new DigitalTable();
        table.sync(room.currentRoom(), view, room.combatants());
        table.owners.putAll(save.owners());
        if(save.ready()!=null) table.ready.addAll(save.ready());
        table.saves.putAll(save.saves());
        table.history.addAll(save.history());
        table.pending=save.pending();
        table.locked=save.locked();
        table.seq=save.seq();
        table.roller=save.roller();
        return table;
    }

    static DigitalTable forArena() {
        var table = new DigitalTable();
        table.room = 1;
        return table;
    }

    static DigitalTable restoreArena(Save save) {
        var table = new DigitalTable();
        table.history.addAll(save.history());
        table.seq = save.seq();
        table.room = 1;
        return table;
    }

    private String screen() { return view.path("screen").asText(); }
    private String actor() { return view.path("turn").path("combatantId").asText(); }
    private boolean living(String id) {
        return units.stream().anyMatch(u -> id.equals(u.id()) && u.hp()>0 && "hero".equals(u.type()));
    }
    private boolean present(String id, Set<String> online) {
        return owners.entrySet().stream().anyMatch(e -> e.getValue().equals(id) && online.contains(e.getKey()));
    }

    synchronized void sync(int number, JsonNode next, List<PublicCombatant> roster) {
        if (next==null) return;
        if (pending != null && next.path("ack").asInt() == pending.path("id").asInt()) {
            // Show the result only after the host has committed the use for this turn.
            if (number == room && pending.get("result") instanceof ObjectNode result
                    && next.path("heldRewardIds").isArray() && !holds(next, pending.path("rewardId").asText())) {
                remember(result);
            }
            pending = null;
        }
        if (room!=number || ("lobby".equals(next.path("screen").asText()) && !"lobby".equals(screen()) && room!=0)) {
            saves.clear(); roller=""; pending=null;
            if ("lobby".equals(next.path("screen").asText())) {
                locked=false; ready.clear(); owners.clear(); history.clear();
            }
        }
        // A recreated room has a restored master save but no live reservations yet.
        if (room==0 && !"lobby".equals(next.path("screen").asText())) {
            locked=true;
            seq=Math.max(seq,next.path("ack").asInt());
        }
        room=number; view=next; units=roster;
        String key=room+"/"+view.path("turn").path("round").asInt()+"/"+actor();
        turn=key;
    }

    // One connected host, up to three heroes. Extra viewers spectate a full party.
    private boolean canStart(int players, Set<String> online) {
        return !locked && pending==null && !owners.isEmpty() && owners.size()==Math.min(3,players)
                && online.containsAll(owners.keySet()) && ready.containsAll(owners.values());
    }

    synchronized ObjectNode snapshot(String token, boolean master, Set<String> online) {
        var out=json.objectNode().put("mine",owners.getOrDefault(token,"")).put("locked",locked)
                .put("turn",turn).put("roller",roller)
                .put("busy",pending!=null);
        if (!locked && "lobby".equals(screen())) {
            out.set("readyHeroes", json.pojoNode(List.copyOf(ready)));
            out.put("canStart",master && canStart(online.size()-1,online));
        }
        out.set("heroes",json.pojoNode(List.copyOf(owners.values())));
        out.set("online",json.pojoNode(owners.values().stream().filter(h->present(h,online)).toList()));
        out.set("saves",json.pojoNode(Map.copyOf(saves)));
        var rolls=out.putArray("rolls");
        for(var roll:history) if(master || !roll.path("secret").asBoolean()) rolls.add(roll);
        if(master && pending!=null) out.set("pending",pending);
        return out;
    }

    private ObjectNode roll(String who,String label,int sides,int count,int mod,boolean secret) {
        return roll(who, label, sides, count, mod, secret, "normal");
    }

    synchronized ObjectNode roll(String who, String label, int sides, int count, int mod, boolean secret, String mode) {
        var event = draw(who,label,sides,count,mod,secret,mode);
        remember(event);
        return event;
    }

    private ObjectNode draw(String who, String label, int sides, int count, int mod, boolean secret, String mode) {
        var event=json.objectNode().put("id",++seq).put("who",who).put("label",label)
                .put("sides",sides).put("mod",mod).put("secret",secret).put("room",room);
        int total=0;
        var values=event.putArray("values");
        for(int i=0;i<count;i++){
            int n=RANDOM.nextInt(sides)+1;
            values.add(n);
            total+=n;
        }
        if (!mode.equals("normal")) {
            int first = values.get(0).asInt(), second = values.get(1).asInt();
            boolean keepSecond = mode.equals("advantage") ? second > first : second < first;
            event.put("kept", keepSecond ? 1 : 0);
            total = keepSecond ? second : first;
        }
        event.put("total",total+mod);
        return event;
    }

    private void remember(ObjectNode event) {
        history.add(event);
        if (history.size() > 100) history.remove(0);
    }

    private boolean holds(JsonNode state, String id) {
        for (var item : state.path("heldRewardIds")) if (id.equals(item.textValue())) return true;
        return false;
    }

    private void potion(JsonNode request) {
        String id = request.path("rewardId").asText("");
        String target = request.path("targetId").asText("");
        if (!living(actor()) || !holds(view, id)) return;
        var potion = POTIONS.get(id);
        if (potion == null || potion.path("archived").asBoolean()) return;
        String label = potion.required("name").asText();
        String kind = potion.required("kind").asText();
        int sides = 0, count = 0;
        switch (kind) {
            case "heal" -> {
                sides = potion.required("sides").asInt();
                count = potion.required("dice").asInt();
            }
            case "advantage", "will" -> { }
            case "revive" -> {
                var dead = units.stream().filter(u -> target.equals(u.id()) && "hero".equals(u.type()) && u.hp() == 0)
                    .findFirst().orElse(null);
                if (dead == null) return;
                label = "Reviveu " + dead.name() + " · " + potion.required("hp").asInt() + " PV";
            }
            default -> { return; }
        }
        var result = draw(actor(), label, sides, count, 0, false, "normal");
        var event = command("potion").put("hero", actor()).put("rewardId", id)
            .put("round", view.path("turn").path("round").asInt());
        if ("revive".equals(kind)) event.put("targetId", target);
        event.set("result", result);
    }
    private ObjectNode command(String kind) {
        pending=json.objectNode().put("id",++seq).put("kind",kind).put("room",room);
        return pending;
    }
    synchronized void play(String token,boolean master,JsonNode p,Set<String> online) {
        if(p==null || pending!=null || p.path("room").asInt()!=room)return;
        String op=p.path("op").asText(), hero=p.path("hero").asText(), mine=owners.getOrDefault(token,"");
        if("lobby".equals(screen()) && !locked){
            if ("ready".equals(op) && !master && !mine.isEmpty() && mine.equals(hero)
                    && p.path("ready").isBoolean()) {
                if (p.path("ready").asBoolean()) ready.add(mine);
                else ready.remove(mine);
            } else if ("leave".equals(op) && !master) {
                ready.remove(mine);
                owners.remove(token);
            } else if ("pick".equals(op) && !master && !ready.contains(mine)) {
                if(hero.equals(mine)) owners.remove(token);
                else if(view.path("catalog").has(hero) && !owners.containsValue(hero) && (!mine.isEmpty() || owners.size()<3)) owners.put(token,hero);
            } else if(master && "release".equals(op) && !present(hero,online)) {
                owners.values().remove(hero);
                ready.remove(hero);
            } else if(master && "start".equals(op) && canStart(online.size()-1,online)){
                locked=true;
                command("start").set("heroes",json.pojoNode(List.copyOf(owners.values())));
            }
            return;
        }
        if(!locked)return;
        if (master && "release".equals(op) && !present(hero, online)) {
            owners.values().remove(hero);
            return;
        }
        if (!master && "resume".equals(op) && mine.isEmpty() && !owners.containsValue(hero)
                && units.stream().anyMatch(u -> hero.equals(u.id()) && "hero".equals(u.type()))) {
            owners.put(token,hero);
            return;
        }
        if("door".equals(screen()) && room<5 && !view.hasNonNull("roll")){
            if ("door".equals(op) && roller.isEmpty() && living(mine)) {
                roller=mine;
                int n=roll(roller,"Porta da Sorte",20,1,0,false).get("total").asInt();
                command("door").put("roll",n);
            }
            return;
        }
        if(!"battle".equals(screen()))return;
        if(view.hasNonNull("pendingTrapNotice")){
            String id=master?hero:mine;
            if("save".equals(op) && living(id) && !saves.containsKey(id) && (!master || !present(id,online))){
                int n=roll(id,"Armadilha",20,1,0,false).get("total").asInt();
                saves.put(id,n);
                var trap = TRAPS.get(view.path("pendingTrapNotice").asText());
                if (trap != null && trap.has("damageDie") && n < trap.required("dc").asInt()) {
                    roll(id, trap.required("name").asText(), trap.get("damageDie").asInt(), 1, 0, false);
                }
            }
            return;
        }
        if(!turn.equals(p.path("turn").asText()) || view.hasNonNull("turnNotice"))return;
        var unit=units.stream().filter(u->actor().equals(u.id())).findFirst().orElse(null);
        if(!master && (unit==null || unit.hp()<=0 || unit.statuses().contains("Atordoado")))return;
        boolean controls=!mine.isEmpty() && mine.equals(actor());
        if ("potion".equals(op) && (master || controls)) {
            if (unit != null && !unit.statuses().contains("Atordoado")) potion(p);
            return;
        }
        if ("free".equals(op) && (master || controls)) freeRoll(token, master, mine, p);
    }

    synchronized void freeRoll(String token, boolean master, String mine, JsonNode p) {
        int sides=p.path("sides").asInt(),count=p.path("count").asInt(),mod=p.path("mod").asInt();
        if(!DICE.contains(sides)||count<1||count>12||mod< -99||mod>99)return;
        String mode = p.path("mode").asText("normal");
        String label = switch (mode) {
            case "normal" -> "Rolagem livre";
            case "advantage" -> "Vantagem";
            case "disadvantage" -> "Desvantagem";
            default -> null;
        };
        if (label == null || (!mode.equals("normal") && (sides != 20 || count != 2))) return;
        long now=System.currentTimeMillis();
        if(now-cooldown.getOrDefault(token,0L)<1200)return;
        cooldown.put(token,now);
        roll(master?"master":mine,label,sides,count,mod,master && p.path("secret").asBoolean(),mode);
    }
}
