import { setMuted, useMuted } from "../sound";

/** A speaker (after Lucide's "volume-2" and "volume-x", ISC licence): it shows if the answer sounds are on. */
export function MuteButton() {
  const muted = useMuted();
  return (
    <button
      type="button"
      className="mute"
      onClick={() => setMuted(!muted)}
      aria-pressed={muted}
      aria-label={muted ? "Turn sounds on" : "Turn sounds off"}
      title={muted ? "Sounds are off" : "Sounds are on"}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z" />
        {muted ? (
          <>
            <line x1="22" x2="16" y1="9" y2="15" />
            <line x1="16" x2="22" y1="9" y2="15" />
          </>
        ) : (
          <>
            <path d="M16 9a5 5 0 0 1 0 6" />
            <path d="M19.4 18.4a9 9 0 0 0 0-12.7" />
          </>
        )}
      </svg>
    </button>
  );
}
