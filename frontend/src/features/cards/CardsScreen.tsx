"use client";

import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { HudIcon } from "../../components/ui/HudIcon";
import { CardViewer } from "./CardViewer";
import {
  catalogEntries,
  catalogTypes,
  catalogTypeLabels,
  type CatalogFilter,
} from "./catalog-types";

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .trim();

export function CardsScreen({ onBack }: { onBack: () => void }) {
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [filter, setFilter] = useState<CatalogFilter>("all");
  const [query, setQuery] = useState("");
  const term = normalize(query);
  const cards = catalogEntries.filter(
    (card) => (filter === "all" || card.type === filter) && normalize(card.name).includes(term),
  );
  return (
    <main className="app-shell cards-shell">
      <section className="screen cards-screen panel">
        <header className="page-header">
          <div>
            <p className="eyebrow">Dungeon Rush</p>
            <h2 className="page-title">Catálogo de Cartas</h2>
          </div>
          <div className="header-actions">
            <Button variant="secondary" className="compact-header-button" onClick={onBack}>
              Voltar
            </Button>
          </div>
        </header>
        <div className="catalog-search">
          <input
            type="search"
            aria-label="Buscar carta por nome"
            placeholder="Buscar carta por nome"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span role="status">
            {cards.length} {cards.length === 1 ? "carta" : "cartas"}
          </span>
        </div>
        <nav className="catalog-filters" aria-label="Filtrar por tipo de carta">
          {(["all", ...catalogTypes] as const).map((type) => (
            <button
              type="button"
              key={type}
              aria-pressed={filter === type}
              onClick={() => setFilter(type)}
            >
              {catalogTypeLabels[type]}
            </button>
          ))}
        </nav>
        {!cards.length && (
          <div className="no-cards">
            <p>Nenhuma carta encontrada.</p>
            <Button
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Limpar filtros
            </Button>
          </div>
        )}
        <div className="cards-grid">
          {cards.map(({ name, type }) => (
            <button
              className="catalog-card character-select-card"
              key={name}
              onClick={() => {
                setSelectedCard(name);
              }}
              type="button"
            >
              <CharacterPortrait name={name} />
              <span className="catalog-card-info">
                <strong>{name}</strong>
                <small>
                  {
                    {
                      hero: "Herói",
                      boss: "Chefe",
                      monster: "Monstro",
                      potion: "Poção",
                      trap: "Armadilha",
                    }[type]
                  }
                </small>
              </span>
              <HudIcon name="card" />
            </button>
          ))}
        </div>
      </section>
      {selectedCard && <CardViewer cardName={selectedCard} initialSide="front" onClose={() => setSelectedCard(null)} />}
    </main>
  );
}
