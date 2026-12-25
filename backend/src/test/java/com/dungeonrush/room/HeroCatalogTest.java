package com.dungeonrush.room;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class HeroCatalogTest {
    @Test void loadsSharedSheetsAndPreservesCounterKeys() {
        var catalog = HeroCatalog.load();
        assertEquals("Kael’thyr", catalog.get("kael-thyr").name());
        assertEquals(2, catalog.get("echo").limits().get("Solo Final · 2x por sala"));
        var ki = catalog.get("kai-tung").limits();
        assertEquals(4, ki.get("Ki · passiva · 4 por sala"));
        assertFalse(ki.containsKey("Golpe Atordoante · ação bônus · 1 Ki"));
        catalog.values().forEach(hero -> {
            assertTrue(hero.hp() > 0);
            assertFalse(hero.name().isBlank());
        });
    }
}
