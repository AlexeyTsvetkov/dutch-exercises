interface Props {
  tiles: string[];
  /** Indexes of `tiles`, in the order the learner placed them. */
  placed: number[];
  onChange(placed: number[]): void;
  locked: boolean;
  /** Colours the placed tiles after the check. */
  correct?: boolean;
}

/** Tiles to put in order: click a tile below to add it, click a placed tile to take it back. */
export function TileBank({ tiles, placed, onChange, locked, correct }: Props) {
  const free = tiles.map((_, i) => i).filter((i) => !placed.includes(i));
  return (
    <div className="tiles">
      <div
        className={`tile-line ${correct === undefined ? "" : correct ? "tile-line-good" : "tile-line-bad"}`}
        aria-label="Your sentence"
      >
        {placed.length === 0 && <span className="muted tile-placeholder">Klik op de woorden</span>}
        {placed.map((i) => (
          <button
            key={i}
            type="button"
            className="tile"
            lang="nl"
            disabled={locked}
            onClick={() => onChange(placed.filter((p) => p !== i))}
          >
            {tiles[i]}
          </button>
        ))}
      </div>
      {free.length > 0 && (
        <div className="tile-bank" aria-label="Words">
          {free.map((i) => (
            <button key={i} type="button" className="tile" lang="nl" disabled={locked} onClick={() => onChange([...placed, i])}>
              {tiles[i]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
