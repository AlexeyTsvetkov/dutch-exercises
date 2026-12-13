import { RichText } from "./RichText";

interface Props {
  /** For example "E-mail" or "Mededeling": what kind of text it is. */
  label?: string;
  title?: string;
  /** Paragraphs are separated by an empty line; a single newline is a line break. */
  text: string;
}

/** A Dutch text to read, shown like a document. */
export function Passage({ label, title, text }: Props) {
  return (
    <article className="passage" lang="nl">
      {label && <p className="passage-label">{label}</p>}
      {title && <h2 className="passage-title">{title}</h2>}
      {text.split(/\n\s*\n/).map((paragraph, i) => (
        <p key={i}>
          {paragraph.split("\n").map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              <RichText text={line} />
            </span>
          ))}
        </p>
      ))}
    </article>
  );
}
