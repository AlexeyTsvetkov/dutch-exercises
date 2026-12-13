import { RichText } from "./RichText";

interface Props {
  /** For example "E-mail" or "Mededeling": what kind of text it is. It also picks the look. */
  label?: string;
  title?: string;
  /** Paragraphs are separated by an empty line; a single newline is a line break. */
  text: string;
}

/** A Dutch text to read, shown like the document it is: an e-mail, a notice, an advert. */
export function Passage({ label, title, text }: Props) {
  const kind = label?.toLowerCase().replace(/[^a-z]/g, "");
  const email = kind === "email";
  return (
    <article className={`passage ${kind ? `passage-${kind}` : ""}`} lang="nl">
      {email ? (
        <header className="email-header">
          <p className="passage-label">{label}</p>
          {title && (
            <dl>
              <dt>Onderwerp</dt>
              <dd>{title}</dd>
            </dl>
          )}
        </header>
      ) : (
        <>
          {label && <p className="passage-label">{label}</p>}
          {title && <h2 className="passage-title">{title}</h2>}
        </>
      )}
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
