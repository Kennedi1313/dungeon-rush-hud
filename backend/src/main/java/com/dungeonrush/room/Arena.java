package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.*;

/** Arena matches run on the server. Private seat credentials never enter a room frame. */
final class Arena {
    static final Map<String,HeroCatalog.Hero> heroes = HeroCatalog.load();
    record Seat(int slot, String hero, boolean ready) {
        String id() { return "seat-" + slot; }
    }
    record Save(Map<String,Seat> seats, List<String> order, Map<String,Integer> hp, int index,
                int round, int winner, int match, List<String> events, DigitalTable.Save dice, boolean physical, Map<String,Stats> stats, Map<String,Map<String,Integer>> uses) {}
    record Marker(String id, String kind, String icon, String color, Integer value, String name, Integer max) {}
    record Stats(int ac, List<String> statuses, List<String> timed, List<Marker> markers) {}
    private final Map<String,Stats> stats = new HashMap<>();
    private final boolean physical;
    private final Map<String,Map<String,Integer>> uses=new HashMap<>();
    private boolean use(String id,JsonNode p) {
        String name=p.path("ability").asText();
        int limit=hero(id).limits().getOrDefault(name, 0), delta=p.path("delta").asInt();
        if(limit<1 || (delta!=1 && delta!=-1)) return false;
        var counts=new HashMap<>(uses.getOrDefault(id,Map.of()));
        int used=counts.getOrDefault(name,0)+delta;
        if(limit-used>99 || used>limit) return false;
        counts.put(name,used);
        uses.put(id,Map.copyOf(counts));
        log(label(id)+" · "+name.split(" · ")[0]+" · "+(limit-used));
        return true;
    }
    private static final Set<String> CONDITIONS=Set.of("Atordoado","Restrito","Vantagem","Desvantagem");
    private static final Set<String> ICONS=Set.of("flame","wave","shield","star","skull","diamond","moon","bolt","target");
    private Stats stats(String id) {
        return stats.getOrDefault(id,new Stats(hero(id).ac(),List.of(),List.of(),List.of()));
    }
    private List<String> conditions(JsonNode values) {
        var result=new ArrayList<String>();
        for (var v:values) if (CONDITIONS.contains(v.asText()) && !result.contains(v.asText())) result.add(v.asText());
        return List.copyOf(result);
    }
    private boolean adjust(String id, JsonNode p) {
        var old=stats(id);
        int value=p.path("hp").asInt(-1), ac=p.path("ac").asInt(old.ac());
        if (value<0 || value>hero(id).hp() || ac < -999 || ac>999) return false;
        var status=p.has("statuses")?conditions(p.get("statuses")):old.statuses();
        var timed=p.has("timedStatuses")?conditions(p.get("timedStatuses")):old.timed();
        if (!status.containsAll(timed)) return false;
        var markers=new ArrayList<Marker>();
        if (!p.has("markers")) markers.addAll(old.markers());
        for (var m:p.path("markers")) {
            String key=m.path("id").asText(""), icon=m.path("icon").asText(""), color=m.path("color").asText("");
            String kind = m.path("kind").asText("duration");
            boolean counter = "counter".equals(kind);
            if (!counter && !"duration".equals(kind)) return false;
            if (m.hasNonNull("value") && !m.get("value").isInt()) return false;
            if (m.hasNonNull("max") && !m.get("max").isInt()) return false;
            Integer amount = m.hasNonNull("value") ? m.get("value").asInt() : null;
            Integer max = counter && m.hasNonNull("max") ? m.get("max").asInt() : null;
            String name = counter ? m.path("name").asText("").strip() : "";
            if (markers.size()>=32 || !key.matches("[a-zA-Z0-9_-]{1,64}") || !ICONS.contains(icon)
                    || !color.matches("#[0-9a-fA-F]{6}") || name.length()>24 || name.chars().anyMatch(Character::isISOControl)
                    || (max!=null && (max<1 || max>99)) || (counter && amount==null)
                    || (amount!=null && (amount < (counter ? 0 : 1) || amount > (max==null ? 99 : max)))
                    || markers.stream().anyMatch(t->t.id().equals(key))) return false;
            markers.add(new Marker(key,kind,icon,color,amount,name.isEmpty()?null:name,max));
        }
        var changes=new ArrayList<String>();
        if (value!=hp.get(id)) changes.add(hp.get(id)+" → "+value+" PV");
        if (ac!=old.ac()) changes.add("CA "+old.ac()+" → "+ac);
        for (var st:old.statuses()) if (!status.contains(st)) changes.add("−"+st);
        for (var st:status) if (!old.statuses().contains(st)||old.timed().contains(st)!=timed.contains(st))
            changes.add("+"+st+(timed.contains(st)?"":" ∞"));
        if (!markers.equals(old.markers())) {
            for (var m : old.markers()) {
                if (markers.stream().noneMatch(next -> next.id().equals(m.id()))) changes.add("−"+markerLabel(m));
            }
            for (var m : markers) {
                var previous = old.markers().stream().filter(t -> t.id().equals(m.id())).findFirst().orElse(null);
                if (previous == null) changes.add("+"+markerLabel(m));
                else if (!previous.equals(m)) changes.add(markerLabel(previous)+" → "+m.value());
            }
        }
        if (changes.isEmpty()) return false;
        hp.put(id,value);
        stats.put(id,new Stats(ac,status,timed,List.copyOf(markers)));
        log(label(id)+" · "+String.join(" · ",changes));
        if (!alive(id) && (id.equals(actor()) || order.stream().noneMatch(h->alive(h)&&side(h)==side(id)))) advance();
        return true;
    }
    private String markerLabel(Marker m) {
        return (m.name()!=null ? m.name() : switch(m.icon()){
            case "flame" -> "Chama"; case "wave" -> "Onda"; case "shield" -> "Escudo";
            case "star" -> "Estrela"; case "skull" -> "Crânio"; case "diamond" -> "Diamante";
            case "moon" -> "Lua"; case "bolt" -> "Raio"; default -> "Alvo";
        })+" "+(m.value()==null?"∞":m.value());
    }
    private void finish(String id) {
        var old=stats(id);
        var markers=new ArrayList<Marker>();
        for(var m:old.markers()) {
            if (!"duration".equals(m.kind()) || m.value()==null) markers.add(m);
            else if (m.value()>1) markers.add(new Marker(m.id(),m.kind(),m.icon(),m.color(),m.value()-1,m.name(),m.max()));
        }
        stats.put(id,new Stats(old.ac(),old.statuses().stream().filter(st->!old.timed().contains(st)).toList(),
                List.of(),List.copyOf(markers)));
    }
    private final Map<String,Seat> seats = new HashMap<>();
    private final List<String> order = new ArrayList<>();
    private final Map<String,Integer> hp = new HashMap<>();
    private final List<String> events = new ArrayList<>();
    private int index, round, match = 1, winner = -1;
    private DigitalTable dice = DigitalTable.forArena();

    Arena(boolean physical) { this.physical = physical; }
    Arena(Save save) {
        physical = save.physical();
        if(save.uses()!=null) uses.putAll(save.uses());
        if (save.stats()!=null) stats.putAll(save.stats());
        seats.putAll(save.seats()); order.addAll(save.order()); hp.putAll(save.hp());
        events.addAll(save.events()); index=save.index(); round=save.round(); match=save.match();
        winner=save.winner(); dice=DigitalTable.restoreArena(save.dice());
    }
    synchronized Save save() {
        return new Save(Map.copyOf(seats),List.copyOf(order),Map.copyOf(hp),index,round,winner,
                match,List.copyOf(events),dice.save(),physical,Map.copyOf(stats),Map.copyOf(uses));
    }
    private String actor() { return order.isEmpty() || winner >= 0 ? "" : order.get(index); }
    private String turn() { return match + "/" + round + "/" + actor(); }
    private Seat seat(String id) {
        return seats.values().stream().filter(s -> s.id().equals(id)).findFirst().orElseThrow();
    }
    private int side(String id) { return seat(id).slot()/2; }
    private HeroCatalog.Hero hero(String id) { return heroes.get(seat(id).hero()); }
    private String label(String id) { return hero(id).name() + (side(id)==0 ? " (Lua)" : " (Sol)"); }
    private void log(String text) {
        events.add(0,text);
        if (events.size()>40) events.remove(events.size()-1);
    }
    private boolean alive(String hero) { return hp.getOrDefault(hero,0)>0; }
    private void begin() {
        var sorted = new ArrayList<>(seats.values());
        Collections.shuffle(sorted);
        sorted.sort(Comparator.comparingInt((Seat s) -> heroes.get(s.hero()).initiative()).reversed());
        for (var s : sorted) {
            order.add(s.id());
            hp.put(s.id(), heroes.get(s.hero()).hp());
        }
        round=1;
        log("Duelo iniciado · " + label(actor()) + " começa");
    }
    private void advance() {
        for (int team=0;team<2;team++) {
            int check=team;
            if (order.stream().noneMatch(id -> side(id)==check && alive(id))) {
                winner=1-team;
                return;
            }
        }
        finish(actor());
        do {
            index=(index+1)%4;
            if (index==0) round++;
        } while (!alive(actor()));
    }

    synchronized boolean play(String token, boolean host, JsonNode p, Set<String> online) {
        if (p==null || p.path("room").asInt()!=1) return false;
        String sentTurn = p.path("turn").asText();
        if (!turn().equals(sentTurn) && !(round>0 && p.path("op").asText().equals("adjust") &&
                sentTurn.startsWith(match + "/") && !sentTurn.startsWith(match + "/0/"))) return false;
        var mine=seats.get(token);
        String op=p.path("op").asText();
        String target=p.path("target").asText();
        if (round==0) {
            if (op.equals("leave")) return seats.remove(token)!=null;
            if (op.equals("seat")) {
                int slot=p.path("slot").asInt(-1);
                if (slot<0 || slot>=4 || seats.values().stream().anyMatch(s->s.slot()==slot)) return false;
                if (mine!=null && mine.ready()) return false;
                boolean conflict = mine!=null && seats.values().stream().anyMatch(s ->
                        s.slot()/2==slot/2 && !s.equals(mine) && s.hero().equals(mine.hero()));
                seats.put(token,new Seat(slot,mine==null || conflict?"":mine.hero(),false));
                return true;
            }
            if (op.equals("release") && host) {
                int slot=p.path("slot").asInt(-1);
                return seats.entrySet().removeIf(e -> e.getValue().slot()==slot && !online.contains(e.getKey()));
            }
            if (mine==null) return false;
            if (op.equals("pick") && heroes.containsKey(target) && !mine.ready() &&
                    seats.values().stream().noneMatch(s -> s.slot()/2==mine.slot()/2 && s.hero().equals(target))) {
                seats.put(token,new Seat(mine.slot(),target,false));
                return true;
            }
            if (op.equals("ready") && !mine.hero().isEmpty()) {
                seats.put(token,new Seat(mine.slot(),mine.hero(),p.path("ready").asBoolean()));
                if (seats.size()==4 && online.containsAll(seats.keySet()) && seats.values().stream().allMatch(Seat::ready))
                    begin();
                return true;
            }
            return false;
        }
        if (winner>=0) return false;
        if (mine==null) return false;
        String id=mine.id();
        if (op.equals("passOffline") && side(id)==side(actor()) && seats.entrySet().stream()
                .noneMatch(e->e.getValue().id().equals(actor()) && online.contains(e.getKey()))) {
            log(label(actor())+" · desconectado, turno passado");
            advance();
            return true;
        }
        if (op.equals("use")) return use(id,p);
        if (op.equals("adjust")) return adjust(id,p);
        if (!id.equals(actor())) return false;
        if (op.equals("end")) {
            log(label(id)+" passou a vez");
            advance();
            return true;
        }
        if (!physical && !stats(id).statuses().contains("Atordoado") && op.equals("free")) {
            var before=dice.save();
            dice.freeRoll(token,false,id,p);
            return !before.equals(dice.save());
        }
        return false;
    }

    synchronized ObjectNode frame(String code,String token,boolean host,Set<String> online,ObjectMapper mapper) {
        var mine=seats.get(token);
        var frame=mapper.createObjectNode().put("type","ROOM_STATE").put("roomCode",code).put("currentRoom",1)
                .put("masterOnline",true).put("viewerCount",online.size())
                .put("phase",round==0?"ROOM_PREPARATION":winner>=0?(mine!=null && mine.slot()/2!=winner?"DEFEAT":"VICTORY"):"BATTLE");
        var a=frame.putObject("arena").put("physical",physical).put("host",host).put("slot",mine==null?-1:mine.slot())
                .put("round",round).put("winner",winner).put("match",match);
        a.set("events",mapper.valueToTree(events));
        var list=a.putArray("seats");
        var digital=dice.snapshot(token,false,online).put("turn",turn()).put("locked",round>0)
                .put("mine",mine==null?"":round==0?mine.hero():mine.id());
        var picked=digital.putArray("heroes");
        var present=digital.putArray("online");
        for (var entry : seats.entrySet()) {
            var seat=entry.getValue();
            boolean connected=online.contains(entry.getKey());
            list.addObject().put("slot",seat.slot()).put("hero",seat.hero()).put("ready",seat.ready()).put("online",connected);
            if (!seat.hero().isEmpty()) {
                picked.add(round==0 ? seat.hero() : seat.id());
                if (connected) present.add(round==0 ? seat.hero() : seat.id());
            }
        }
        frame.set("digital",digital);
        var roster=frame.putArray("combatants");
        for (var id : order) {
            var h=hero(id);
            var st=stats(id);
            ObjectNode unit=mapper.valueToTree(new PublicCombatant(id,h.name(),"hero",hp.get(id),h.hp(),st.ac(),h.initiative(),st.statuses()));
            unit.put("baseAc",h.ac());
            unit.set("timedStatuses",mapper.valueToTree(st.timed()));
            var markers=unit.putArray("markers");
            for(var m:st.markers()) {
                ObjectNode entry=mapper.valueToTree(m);
                if(m.value()==null) entry.remove("value");
                if(m.name()==null) entry.remove("name");
                if(m.max()==null) entry.remove("max");
                markers.add(entry);
            }
            roster.add(unit);
        }
        var view=frame.putObject("presentation").put("screen",round==0?"lobby":winner>=0?"outcome":"battle");
        view.set("abilityUses",mapper.valueToTree(uses));
        if (!actor().isEmpty()) view.putObject("turn").put("round",round).put("combatantId",actor());
        return frame;
    }
}
