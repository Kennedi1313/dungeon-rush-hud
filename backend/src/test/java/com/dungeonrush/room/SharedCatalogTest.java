package com.dungeonrush.room;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SharedCatalogTest {
    @Test void campaignSheetsArePackagedForTheServer() {
        assertEquals(10, SharedCatalog.load("monsters").get("rato-gigante").required("hp").asInt());
        assertTrue(SharedCatalog.load("bosses").get("balor").required("groups").isArray());
        var traps = SharedCatalog.load("traps");
        assertEquals(14, traps.get("pitfall").required("dc").asInt());
        assertEquals(8, traps.get("pitfall").required("damageDie").asInt());
        assertFalse(traps.get("vinhas").has("damageDie"));
        var potions = SharedCatalog.load("potions");
        assertTrue(potions.get("pocao-mana").required("archived").asBoolean());
        assertEquals("revive", potions.get("pocao-vida").required("kind").asText());
    }
}
