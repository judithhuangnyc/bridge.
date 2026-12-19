"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { ArrowRight } from "@/components/icons";
import type { PublishedStory } from "@/content/published-stories";

const number = (index: number) => String(index + 1).padStart(2, "0");
const byline = (story: PublishedStory) => [story.attribution, story.authorizedCountry].filter(Boolean).join(" · ");
const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

function excerpt(text: string) {
  const singleLine = text.trim().replace(/\s+/g, " ");
  return singleLine.length > 155 ? `${singleLine.slice(0, 155).replace(/\s+\S*$/, "")}…` : singleLine;
}

function makeLayout(total: number, sizes: number[]) {
  const positions: { row: number; start: string; width: string; shape: string; insetStart: string; insetEnd: string }[] = [];
  const weightSets = [[1.18, .78, 1.04], [.92, 1.14, .86, 1.08], [.93, 1.25, .82], [1.13, .87]];
  for (let row = 0; positions.length < total; row++) {
    const count = Math.min(sizes[row % sizes.length], total - positions.length);
    const weights = Array.from({ length: count }, (_, column) => weightSets[count === 2 ? 3 : row % 3][(column + (count === 2 ? row : 0)) % weightSets[count === 2 ? 3 : row % 3].length]);
    const sum = weights.reduce((result, weight) => result + weight, 0);
    const edges = [[0, 0, 0]];
    let base = 0;
    weights.forEach((weight, column) => {
      base += weight / sum * 100;
      const direction = (row + column) % 2 === 0 ? 1 : -1;
      edges.push(column === count - 1 ? [100, 100, 100] : [base - direction * 2.2, base + direction * 2.5, base + direction * .95]);
    });

    for (let column = 0; column < count; column++) {
      const left = edges[column].map((edge) => edge + (column === 0 ? 0 : .22));
      const right = edges[column + 1].map((edge) => edge - (column === count - 1 ? 0 : .22));
      const start = Math.min(...left);
      const width = Math.max(...right) - start;
      const relative = (edge: number) => `${((edge - start) / width * 100).toFixed(2)}%`;
      const points = [[left[0], 0], [right[0], 0], [right[1], 53], [right[2], 100], [left[2], 100], [left[1], 53]];
      positions.push({
        row: row + 1,
        start: `${start.toFixed(3)}%`,
        width: `${width.toFixed(3)}%`,
        shape: `polygon(${points.map(([edge, y]) => `${relative(edge)} ${y}%`).join(", ")})`,
        insetStart: `${(Math.max(...left) - start).toFixed(3)}%`,
        insetEnd: `${(start + width - Math.min(...right)).toFixed(3)}%`,
      });
    }
  }
  return positions;
}

export default function StoryWall({ stories, demo }: { stories: readonly PublishedStory[]; demo: boolean }) {
  const [previewIndex, setPreviewIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const dialogTitle = useId();
  const tilesId = useId();
  const desktop = makeLayout(stories.length, [3, 4]);
  const mobile = makeLayout(stories.length, [2]);
  const preview = stories[previewIndex];
  const openStory = openIndex === null ? null : stories[openIndex];

  useEffect(() => {
    if (openIndex !== null && dialog.current && !dialog.current.open) {
      dialog.current.scrollTop = 0;
      dialog.current.showModal();
    }
  }, [openIndex]);

  function openReader(event: MouseEvent<HTMLButtonElement>, index: number) {
    trigger.current = event.currentTarget;
    setPreviewIndex(index);
    setOpenIndex(index);
  }

  function closeReader() {
    dialog.current?.close();
  }

  function restoreFocus() {
    setOpenIndex(null);
    trigger.current?.focus({ preventScroll: true });
  }

  return <section className="mosaic-gallery mt-9" aria-label="Story mosaic">
    <div>
      <p className="mosaic-wall-caption"><span>{stories.length} {stories.length === 1 ? "piece" : "pieces"}</span><span>Choose a tile to read</span></p>
      <div className="mosaic-wall">
        {stories.map((story, index) => {
          const wide = desktop[index];
          const narrow = mobile[index];
          const style = {
            "--desktop-row": wide.row, "--desktop-start": wide.start, "--desktop-width": wide.width, "--desktop-shape": wide.shape,
            "--desktop-inset-start": wide.insetStart, "--desktop-inset-end": wide.insetEnd,
            "--mobile-row": narrow.row, "--mobile-start": narrow.start, "--mobile-width": narrow.width, "--mobile-shape": narrow.shape,
            "--mobile-inset-start": narrow.insetStart, "--mobile-inset-end": narrow.insetEnd,
          } as CSSProperties;
          const descriptionId = `${tilesId}-${index}`;
          return <button type="button" className="mosaic-tile" key={story.id} style={style} data-color={story.color} data-current={index === previewIndex || undefined} aria-label={story.title} aria-describedby={descriptionId} aria-haspopup="dialog" onMouseEnter={() => setPreviewIndex(index)} onFocus={() => setPreviewIndex(index)} onClick={(event) => openReader(event, index)}>
            <span className="mosaic-tile-index" aria-hidden="true">{number(index)}{demo && <><span className="mosaic-tile-fiction"> / Fiction</span></>}</span>
            <span className="serif mosaic-tile-title" aria-hidden="true">{story.title}</span>
            <span className="mosaic-tile-arrow" aria-hidden="true"><ArrowRight width="17" height="17" /></span>
            <span id={descriptionId} className="sr-only">{demo ? "Fictional story. " : ""}{byline(story)}. {excerpt(story.text)}</span>
          </button>;
        })}
      </div>
    </div>
    <aside className="mosaic-inspector" aria-label="Selected story preview">
      <p className="mosaic-kicker"><span /> Piece {number(previewIndex)}{demo ? " / Fictional" : ""}</p>
      <h2 className="serif mt-4 text-3xl leading-tight">{preview.title}</h2>
      <p className="mosaic-muted mt-3 text-sm">{byline(preview)}</p>
      <p className="mosaic-inspector-excerpt mt-5">{excerpt(preview.text)}</p>
      <p className="mosaic-inspector-help mt-6 flex items-center gap-2 text-xs"><ArrowRight width="14" height="14" aria-hidden="true" /> Open the tile to read the full story</p>
    </aside>

    <dialog ref={dialog} className="mosaic-reader" aria-labelledby={dialogTitle} onClose={restoreFocus} onClick={(event) => { if (event.target === event.currentTarget) closeReader(); }}>
      {openStory && <article className="mosaic-reader-content">
        <header className="mosaic-reader-header">
          <button autoFocus type="button" className="mosaic-reader-close" onClick={closeReader} aria-label="Close story"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg><span>Close</span></button>
          <p className="mosaic-kicker"><span /> {demo ? "Fictional sample story" : "The Human Mosaic"}</p>
          <h2 id={dialogTitle} className="serif mosaic-section-title mt-4">{openStory.title}</h2>
          <p className="mosaic-muted mt-4 text-sm">{byline(openStory)}{!demo && <> <span aria-hidden="true">·</span> <time dateTime={openStory.publishedOn}>{formatDate.format(new Date(`${openStory.publishedOn}T00:00:00Z`))}</time></>}</p>
        </header>
        <div className="mosaic-reader-prose">{openStory.text.trim().split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      </article>}
    </dialog>
  </section>;
}
