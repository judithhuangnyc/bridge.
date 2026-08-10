import Navigation from "@/components/navigation";
import { Heart } from "@/components/icons";

export default function ShareYourStoriesPage() {
  return <main className="min-h-screen bg-mist"><div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-5xl px-5 pb-20 pt-14 sm:pt-20"><div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Community voices</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Share Your Stories</h1><p className="mt-5 text-lg leading-relaxed text-[#627F97]">A future home for stories of resilience, hope, and the paths learners are building. Every story shown here is reviewed before publication.</p></div>
      <div className="mx-auto mt-12 max-w-2xl rounded-3xl bg-white p-8 text-center shadow-soft sm:p-12"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#E5F5FF] text-[#2B78AA]"><Heart className="h-6 w-6" /></span><h2 className="serif mt-6 text-3xl text-ink">Stories are coming soon.</h2><p className="mx-auto mt-4 max-w-md leading-relaxed text-[#627F97]">There are no approved community stories to share yet. When Bridge’s review process is ready, this page will feature submissions that have been thoughtfully approved for publication.</p><a href="/submit-your-story/" className="mt-7 inline-block rounded-full border border-[#BBD9EC] px-5 py-3 font-bold text-[#286B9B] transition hover:border-[#7CB6DA]">Submit your story for review</a></div>
    </section>
  </main>;
}
