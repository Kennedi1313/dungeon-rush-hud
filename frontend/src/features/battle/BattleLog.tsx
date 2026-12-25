export function BattleLog({ lines = [] }: { lines?: string[] }) {
  return (
    <details className="duel-log">
      <summary>Histórico de combate</summary>
      {lines.length ? lines.map((line, i) => <p key={i}>{line}</p>) : <p>Nenhum registro</p>}
    </details>
  );
}
