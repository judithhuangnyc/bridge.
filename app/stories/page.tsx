import type { Metadata } from "next";
import Navigation, { Brand } from "@/components/navigation";
import { ArrowRight } from "@/components/icons";
import { publishedStories } from "@/content/published-stories";
import StoryWall from "./story-wall";

function showFiction() {
  return publishedStories.length === 0 && (
    process.env.CONTEXT === "deploy-preview" ||
    (process.env.NODE_ENV === "development" && process.env.CONTEXT !== "production")
  );
}

export function generateMetadata(): Metadata {
  return {
    title: "Stories — The Human Mosaic | Bridge",
    description: "Each piece holds a story. Together, they reveal the experiences that connect us.",
    robots: showFiction() ? { index: false, follow: false } : undefined,
  };
}

export default async function StoriesPage() {
  const demo = showFiction();
  const stories = demo ? (await import("@/content/fictional-stories")).fictionalStories : publishedStories.map(({
    id, title, text, attribution, authorizedCountry, publishedOn, color,
  }) => ({ id, title, text, attribution, authorizedCountry, publishedOn, color }));

  return <div className="mosaic-site">
    <Navigation />
    <main className="mosaic-container pt-12 pb-16 sm:pt-20 sm:pb-24">
      <header className="mosaic-gallery-header">
        <div><p className="mosaic-kicker"><span /> Stories / The collection</p><h1 className="serif mosaic-display mt-5">The Human Mosaic</h1><p className="mosaic-lede mt-5">Each piece holds a story. Together, they reveal the experiences that connect us.</p></div>
        <a href="/submit-your-story/" className="mosaic-button mosaic-button-outline">Submit Your Story <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
      </header>
      {demo && <p className="mosaic-preview-note mt-8"><strong>Preview only.</strong> All stories and attributions in this demonstration are fictional. They are not learner testimonials.</p>}
      {stories.length > 0 ? <StoryWall stories={stories} demo={demo} /> : (
        <section className="mosaic-empty mt-10" aria-labelledby="empty-title">
          <svg viewBox="0 0 256 220" aria-hidden="true" className="mosaic-empty-art">
            <path fill="#203B54" d="m20 197 14-61 41-8 13 31-7 38Z"/><path fill="#73A6C4" d="m37 126 27-48 41-6 13 34-27 43-13-32Z"/><path fill="#83B5AD" d="m72 68 28-36 48-10 26 32-36 42-15 8-11-43Z"/><path fill="#D99B83" d="m157 23 51 16 24 38-38 20-47-1 37-40Z"/><path fill="#E4C47D" d="m197 107 38-21 13 54-38 25-37-55Z"/><path fill="#D8CEB9" d="m211 175 37-24 1 46h-41Z"/>
          </svg>
          <div><p className="mosaic-kicker"><span /> The first pieces</p><h2 id="empty-title" className="serif mosaic-section-title mt-4">Every mosaic begins with one piece.</h2><p className="mosaic-muted mt-4 max-w-md leading-relaxed">There are no published stories yet. Every contribution is read and reviewed by Bridge before it becomes part of this collection.</p><a href="/submit-your-story/" className="mosaic-button mosaic-button-primary mt-6">Submit Your Story <ArrowRight className="h-4 w-4" aria-hidden="true" /></a></div>
        </section>
      )}
    </main>
    <footer className="mosaic-band"><div className="mosaic-container flex flex-wrap items-center justify-between gap-5 py-8"><Brand /><a className="mosaic-text-link" href="/tell-your-story/">Find the words for your story <ArrowRight className="h-4 w-4" aria-hidden="true" /></a></div></footer>
  </div>;
}
