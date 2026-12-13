import { useRef, useState } from "react";

/** A play button for a clip, with a slower speed. It counts the plays; there is no limit. */
export function AudioPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);

  const play = (rate: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = 0;
    element.playbackRate = rate;
    void element.play();
    setPlays((n) => n + 1);
  };

  return (
    <div className="audio">
      <audio ref={audio} src={src} preload="auto" onPlay={() => setPlaying(true)} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} />
      <button type="button" className="audio-play" onClick={() => play(1)} aria-label="Luister">
        <span aria-hidden>{playing ? "■" : "▶"}</span> {plays === 0 ? "Luister" : "Nog een keer"}
      </button>
      <button type="button" className="audio-slow" onClick={() => play(0.75)}>
        Langzaam
      </button>
      {plays > 0 && <span className="muted audio-count">{plays}×</span>}
    </div>
  );
}
