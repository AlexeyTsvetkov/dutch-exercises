import { Fragment } from "react";

/**
 * Inline text from an exercise. `___` becomes a gap, `**text**` is bold and `*text*` is italic;
 * everything else is plain text (no HTML from the JSON reaches the page).
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(___|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part === "___") return <span key={i} className="gap" aria-label="gap" />;
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
