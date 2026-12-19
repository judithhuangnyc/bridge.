import Navigation, { Brand } from "@/components/navigation";
import BridgeMosaic from "@/components/bridge-mosaic";
import { ArrowRight, Lock } from "@/components/icons";

const steps = [
  ["01", "Tell your story", "Speak or type in the language that feels most natural to you."],
  ["02", "Shape it with Bridge", "Use our guided tools to express yourself in clear English without losing your voice."],
  ["03", "Open new doors", "Use your story in applications and interviews, or share it with the Bridge community."],
];

export default function Home() {
  return <div id="top" className="mosaic-site">
    <Navigation />
    <main>
      <section className="mosaic-container mosaic-hero">
        <div>
          <p className="mosaic-kicker"><span /> Language · Belonging · Opportunity</p>
          <h1 className="serif mosaic-display mt-6">A mosaic of stories.<br /><em>A bridge between worlds.</em></h1>
          <p className="mosaic-lede mt-7">Bridge helps learners affected by conflict and displacement share their experiences in English, connect with global communities, and discover new opportunities.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/tell-your-story/" className="mosaic-button mosaic-button-primary">Tell Your Story <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
            <a href="/stories/" className="mosaic-button mosaic-button-outline">Explore Stories</a>
          </div>
          <p className="mosaic-muted mt-6 flex items-center gap-2 text-sm"><Lock className="h-4 w-4" aria-hidden="true" /> Your story stays in your control.</p>
        </div>
        <figure className="mosaic-art-frame">
          <BridgeMosaic />
          <figcaption><span>01 / The Bridge</span><span>Ceramic mosaic study</span></figcaption>
        </figure>
      </section>

      <section id="how-it-works" className="mosaic-band">
        <div className="mosaic-container py-16 sm:py-24">
          <p className="mosaic-kicker"><span /> How it works</p>
          <h2 className="serif mosaic-section-title mt-4 max-w-2xl">Your words matter. We help them travel further.</h2>
          <div className="mt-10 grid gap-x-9 gap-y-7 md:grid-cols-3">
            {steps.map(([number, title, copy]) => <article key={number} className="mosaic-step">
              <span aria-hidden="true" className="mosaic-step-number">{number}</span>
              <h3 className="serif mt-5 text-2xl">{title}</h3>
              <p className="mosaic-muted mt-2 max-w-[32ch] leading-relaxed">{copy}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section id="start" className="mosaic-container py-14 sm:py-20">
        <div className="mosaic-callout">
          <div><p className="mosaic-kicker"><span /> Make a beginning</p><h2 className="serif mosaic-section-title mt-4">A place to begin, without pressure.</h2><p className="mt-4 max-w-xl leading-relaxed">You do not need perfect English. Bring the story you have, and take it one step at a time.</p></div>
          <a href="/tell-your-story/" className="mosaic-button mosaic-button-light">Tell Your Story <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
        </div>
      </section>

      <section id="for-partners" className="mosaic-container mosaic-partners pb-16 sm:pb-24">
        <div><p className="mosaic-kicker"><span /> For organizations</p><h2 className="serif mosaic-section-title mt-4">Help more learners find the words for what comes next.</h2></div>
        <div><p className="mosaic-muted max-w-sm leading-relaxed">Bridge works alongside schools, NGOs, and community programs to make opportunity more accessible.</p><a className="mosaic-text-link mt-5" href="#contact">Partner with Bridge <ArrowRight className="h-4 w-4" aria-hidden="true" /></a></div>
      </section>
    </main>
    <footer id="about-us" className="mosaic-band"><div className="mosaic-container flex flex-wrap items-center justify-between gap-6 py-8"><Brand /><p className="mosaic-muted text-sm">Stories that open doors.</p><div id="signin" className="flex gap-5 text-sm"><a id="contact" className="mosaic-text-link" href="mailto:hello@bridge.example">Contact</a></div></div></footer>
  </div>;
}
