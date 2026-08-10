"use client";

import { useEffect, useState } from "react";
import Navigation from "@/components/navigation";
import { ArrowRight, Check } from "@/components/icons";

export default function SubmitYourStoryPage() {
  const [story, setStory] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setStory(window.localStorage.getItem("bridge-submission-draft") || ""); }, []);
  function submit() {
    if (story.trim().length < 10) { setError("Please add a little more of your story before submitting."); return; }
    // This is intentionally a review-only frontend flow until moderation storage is connected.
    window.localStorage.setItem("bridge-submission-draft", story.trim());
    setSubmitted(true); setError("");
  }

  return <main className="min-h-screen bg-mist"><div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-14 sm:pt-20"><div className="text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Share Your Stories</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Submit Your Story</h1><p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#627F97]">Your story can help others feel seen. Every submission is reviewed before it is published on Bridge.</p></div>
      <section className="mt-12 rounded-3xl bg-white p-6 shadow-soft sm:p-8">{submitted ? <div className="py-8 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#DDF3E5] text-[#347A54]"><Check className="h-7 w-7" /></span><h2 className="serif mt-6 text-3xl text-ink">Thank you for sharing your story.</h2><p className="mx-auto mt-4 max-w-lg leading-relaxed text-[#627F97]">Your submission will be reviewed before it appears on Bridge.</p><a href="/share-your-stories/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#1F6D9F] px-5 py-3 font-bold text-white">Visit Share Your Stories <ArrowRight className="h-4 w-4" /></a></div> : <><label htmlFor="submission" className="text-xl font-bold text-ink">Your final English story</label><p className="mt-2 leading-relaxed text-[#627F97]">You can paste your final version here, or edit the version Bridge prepared for you.</p><textarea id="submission" value={story} onChange={(event) => setStory(event.target.value)} placeholder="Paste your final English story here..." className="mt-6 min-h-72 w-full resize-y rounded-2xl border border-[#D5E8F5] bg-[#FBFDFF] p-5 leading-relaxed text-ink outline-none placeholder:text-[#9BB1C2] focus:border-[#67A9D4] focus:ring-4 focus:ring-[#E3F4FF]"/><p className="mt-3 text-right text-xs text-[#8AA1B3]">{story.length.toLocaleString()} characters</p>{error && <p role="alert" className="mt-4 rounded-xl bg-[#FFF0F0] px-4 py-3 text-center text-sm font-medium text-[#A34B4B]">{error}</p>}<button onClick={submit} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#1F6D9F] px-6 py-4 text-base font-bold text-white transition hover:bg-[#175982]">Submit for review <ArrowRight className="h-5 w-5" /></button><p className="mt-4 text-center text-xs leading-relaxed text-[#8AA1B3]">Submitting here does not publish your story automatically. Bridge will need a moderation system before public publication is enabled.</p></>}</section>
    </section>
  </main>;
}
