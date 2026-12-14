import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ankiWords, coreWords } from "../data/anki";
import { annotateText, lookupSelection, wiktionaryUrl, type GlossInfo, type LookupMatch, type TextSpan, type VocabEntry } from "../data/lookup";
import { RichText } from "./RichText";

interface Props {
  /** For example "E-mail" or "Mededeling": what kind of text it is. It also picks the look. */
  label?: string;
  title?: string;
  /** Paragraphs are separated by an empty line; a single newline is a line break. */
  text: string;
  /** New words with their meaning: { "uitnodigen": "to invite" }. Highlighted inline when `showHints` is true. */
  glossary?: Record<string, string>;
  /** Show inline highlights and hover tooltips for glossary words (default true). */
  showHints?: boolean;
  /** Called when the learner hovers/taps a glossed word or looks up a selected word. */
  onLookup?(word: string): void;
}

interface PositionedGloss {
  gloss: GlossInfo;
  left: number;
  top: number;
}

interface SelectionPrompt {
  selectedText: string;
  clauseText: string;
  left: number;
  top: number;
}

interface LookupCard {
  query: string;
  matches: LookupMatch[];
  left: number;
  top: number;
}

const localDictionary: VocabEntry[] = [...ankiWords, ...coreWords];

/** Extracts the sentence around `offset` inside a paragraph so split-verb lookup stays within one sentence. */
function sentenceAround(paragraph: string, offset: number): string {
  const safeOffset = Math.max(0, Math.min(paragraph.length, offset));
  let start = safeOffset;
  while (start > 0 && !/[.!?\n]/.test(paragraph[start - 1])) start--;
  let end = safeOffset;
  while (end < paragraph.length && !/[.!?\n]/.test(paragraph[end])) end++;
  if (end < paragraph.length && /[.!?]/.test(paragraph[end])) end++;
  return paragraph.slice(start, end).trim() || paragraph;
}

function clampLeft(x: number, width: number, margin = 105): number {
  if (width <= margin * 2) return width / 2;
  return Math.max(margin, Math.min(width - margin, x));
}

/** A Dutch text to read, shown like the document it is: an e-mail, a notice, an advert. */
export function Passage({ label, title, text, glossary, showHints = true, onLookup }: Props) {
  const kind = label?.toLowerCase().replace(/[^a-z]/g, "");
  const email = kind === "email";
  const articleRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [hovered, setHovered] = useState<PositionedGloss>();
  const [selectionPrompt, setSelectionPrompt] = useState<SelectionPrompt>();
  const [lookupCard, setLookupCard] = useState<LookupCard>();

  const paragraphs = useMemo((): { items: TextSpan[][][]; matchedKeys: Set<string> } => {
    const raw = text.split(/\n\s*\n/);
    if (!showHints || !glossary || Object.keys(glossary).length === 0) {
      return {
        items: raw.map((p) => p.split("\n").map((line): TextSpan[] => [{ text: line }])),
        matchedKeys: new Set<string>(),
      };
    }
    const matchedKeys = new Set<string>();
    const items = raw.map((p) =>
      p.split("\n").map((line) => {
        const result = annotateText(line, glossary);
        for (const k of result.matchedKeys) matchedKeys.add(k);
        return result.spans;
      }),
    );
    return { items, matchedKeys };
  }, [text, glossary, showHints]);

  // Any glossary entries that did not appear verbatim/inflected in the text stay visible below as fallback.
  const unmatchedGlossary = useMemo(() => {
    if (!showHints || !glossary) return [];
    return Object.entries(glossary).filter(([key]) => !paragraphs.matchedKeys.has(key));
  }, [glossary, paragraphs.matchedKeys, showHints]);

  const clearCloseTimer = () => {
    if (closeTimer.current !== undefined) {
      clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  };

  const openGloss = useCallback(
    (gloss: GlossInfo, target: HTMLElement) => {
      clearCloseTimer();
      const box = articleRef.current?.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const left = box ? clampLeft(rect.left - box.left + rect.width / 2, box.width) : 0;
      const top = box ? rect.top - box.top : 0;
      setHovered({ gloss, left, top });
      setLookupCard(undefined);
      setSelectionPrompt(undefined);
      onLookup?.(gloss.headword);
    },
    [onLookup],
  );

  const scheduleCloseGloss = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setHovered(undefined), 90);
  };

  const inspectSelection = useCallback(() => {
    const article = articleRef.current;
    const sel = window.getSelection();
    if (!article || !sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionPrompt(undefined);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!article.contains(range.startContainer) || !article.contains(range.endContainer)) {
      setSelectionPrompt(undefined);
      return;
    }
    const selectedText = sel.toString().trim();
    if (!selectedText || selectedText.length > 60 || selectedText.split(/\s+/).length > 6) {
      setSelectionPrompt(undefined);
      return;
    }
    // Find the containing paragraph element to supply exact sentence context for split-verb lookup.
    const node = range.startContainer.nodeType === Node.ELEMENT_NODE ? (range.startContainer as Element) : range.startContainer.parentElement;
    const paragraphEl = node?.closest("p, h2, dd") ?? article;
    const paragraphText = paragraphEl.textContent ?? selectedText;
    const prefixRange = document.createRange();
    prefixRange.setStart(paragraphEl, 0);
    prefixRange.setEnd(range.startContainer, range.startOffset);
    const clauseText = sentenceAround(paragraphText, prefixRange.toString().length);

    const box = article.getBoundingClientRect();
    const rect = typeof range.getBoundingClientRect === "function" ? range.getBoundingClientRect() : paragraphEl.getBoundingClientRect();
    setSelectionPrompt({
      selectedText,
      clauseText,
      left: clampLeft(rect.left - box.left + rect.width / 2, box.width, 60),
      top: rect.top - box.top,
    });
    setHovered(undefined);
  }, []);

  // Support mobile touch selection handles (where mouseup may not fire after dragging handles).
  useEffect(() => {
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelectionPrompt(undefined);
        return;
      }
      if (articleRef.current && sel.rangeCount > 0 && articleRef.current.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        inspectSelection();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHovered(undefined);
        setSelectionPrompt(undefined);
        setLookupCard(undefined);
      }
    };
    const onDocClick = (event: MouseEvent) => {
      if (articleRef.current && !articleRef.current.contains(event.target as Node)) {
        setHovered(undefined);
        setSelectionPrompt(undefined);
        setLookupCard(undefined);
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onDocClick);
    return () => {
      clearCloseTimer();
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onDocClick);
    };
  }, [inspectSelection]);

  const runLookup = () => {
    if (!selectionPrompt) return;
    const matches = lookupSelection({
      selectedText: selectionPrompt.selectedText,
      clauseText: selectionPrompt.clauseText,
      glossary,
      dictionary: localDictionary,
    });
    const box = articleRef.current?.getBoundingClientRect();
    setLookupCard({
      query: selectionPrompt.selectedText,
      matches,
      left: box ? clampLeft(selectionPrompt.left, box.width, 120) : selectionPrompt.left,
      top: selectionPrompt.top,
    });
    setSelectionPrompt(undefined);
    onLookup?.(matches[0]?.headword ?? selectionPrompt.selectedText.toLowerCase());
  };

  const activeLink = hovered?.gloss.linkId;

  return (
    <>
      <article
        ref={articleRef}
        className={`passage ${kind ? `passage-${kind}` : ""}`}
        lang="nl"
        onMouseUp={inspectSelection}
        onKeyUp={inspectSelection}
        onClick={() => {
          setLookupCard(undefined);
          if (window.getSelection()?.isCollapsed) setHovered(undefined);
        }}
      >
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
        {paragraphs.items.map((lines, i) => (
          <p key={i}>
            {lines.map((spans, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {spans.map((span, k) =>
                  span.gloss ? (
                    <span
                      key={k}
                      className={`gloss-word ${activeLink === span.gloss.linkId ? "gloss-word-active" : ""}`}
                      tabIndex={0}
                      role="button"
                      aria-expanded={activeLink === span.gloss.linkId}
                      data-link={span.gloss.linkId}
                      onMouseEnter={(event) => openGloss(span.gloss!, event.currentTarget)}
                      onMouseLeave={scheduleCloseGloss}
                      onFocus={(event) => openGloss(span.gloss!, event.currentTarget)}
                      onBlur={() => setHovered(undefined)}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (activeLink === span.gloss!.linkId) setHovered(undefined);
                        else openGloss(span.gloss!, event.currentTarget);
                      }}
                    >
                      {span.text}
                    </span>
                  ) : (
                    <RichText key={k} text={span.text} />
                  ),
                )}
              </Fragment>
            ))}
          </p>
        ))}

        {hovered && (
          <div
            className="gloss-tooltip"
            role="tooltip"
            lang="en"
            style={{ left: hovered.left, top: hovered.top }}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleCloseGloss}
          >
            <strong lang="nl">{hovered.gloss.headword}</strong>
            {hovered.gloss.splitNote && (
              <span className="gloss-split" lang="nl">
                {" "}
                ({hovered.gloss.splitNote})
              </span>
            )}
            <span className="gloss-meaning">{hovered.gloss.meaning}</span>
          </div>
        )}

        {selectionPrompt && !lookupCard && (
          <button
            type="button"
            className="lookup-trigger"
            lang="en"
            style={{ left: selectionPrompt.left, top: selectionPrompt.top }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation();
              runLookup();
            }}
          >
            Look up
          </button>
        )}

        {lookupCard && (
          <div
            className="lookup-popover"
            role="dialog"
            aria-label="Word lookup"
            lang="en"
            style={{ left: lookupCard.left, top: lookupCard.top }}
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="lookup-close" aria-label="Close" onClick={() => setLookupCard(undefined)}>
              ×
            </button>
            {lookupCard.matches.length > 0 ? (
              <ul className="lookup-list">
                {lookupCard.matches.slice(0, 2).map((match) => (
                  <li key={match.headword}>
                    <strong lang="nl">{match.headword}</strong>
                    {match.splitNote && (
                      <span className="gloss-split" lang="nl">
                        {" "}
                        ({match.splitNote})
                      </span>
                    )}
                    <span className="gloss-meaning">{match.meaning ?? "In your Anki list"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lookup-empty">
                <strong lang="nl">{lookupCard.query}</strong>
                <span className="gloss-meaning">Not in local list</span>
              </p>
            )}
            {!lookupCard.matches.some((m) => m.meaning) && (
              <a
                className="lookup-link"
                href={wiktionaryUrl(lookupCard.matches[0]?.headword ?? lookupCard.query)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Wiktionary ↗
              </a>
            )}
          </div>
        )}
      </article>

      {unmatchedGlossary.length > 0 && (
        <dl className="glossary" aria-label="New words">
          <span className="glossary-label">New words</span>
          {unmatchedGlossary.map(([word, meaning]) => (
            <div key={word}>
              <dt lang="nl">{word}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
