import { useCallback, useEffect, useRef, useState } from "react";

/** A play button for a clip, with a slower speed. It counts the plays; there is no limit. */
export function AudioPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  const stop = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    element.pause();
    element.currentTime = 0;
    setPlaying(false);
  }, []);

  const play = useCallback((rate: number) => {
    const element = audio.current;
    if (!element) return;
    setError(false);
    element.currentTime = 0;
    element.playbackRate = rate;
    setPlays((n) => n + 1);
    Promise.resolve(element.play()).catch(() => {
      setPlaying(false);
      setError(true);
    });
  }, []);

  // Keyboard shortcuts so the learner can replay clips during dictation without leaving the text field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.code === "KeyR") {
        event.preventDefault();
        play(1);
      } else if (event.code === "KeyS") {
        event.preventDefault();
        play(0.75);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play]);

  return (
    <div className="audio">
      <audio
        ref={audio}
        src={src}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setError(true);
        }}
      />
      <button
        type="button"
        className="audio-play"
        onClick={() => (playing ? stop() : play(1))}
        aria-label={playing ? "Stop" : "Listen"}
        title="Replay (Alt+R)"
      >
        <span aria-hidden>{playing ? "■" : "▶"}</span> {playing ? "Stop" : plays === 0 ? "Listen" : "Again"}
      </button>
      <button type="button" className="audio-slow" onClick={() => play(0.75)} title="Slow (Alt+S)">
        Slow
      </button>
      {plays > 0 && <span className="muted audio-count">{plays}×</span>}
      {error && (
        <span className="muted" role="alert">
          Could not play audio.
        </span>
      )}
    </div>
  );
}
