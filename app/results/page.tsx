"use client";

import { useEffect, useState } from "react";
import Navigation from "@/components/navigation";
import { Check } from "@/components/icons";

export default function ResultsPage() {
  const [original, setOriginal] = useState("");
  const [output, setOutput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { setOriginal(window.localStorage.getItem("bridge-original-story") || "Your original story will appear here."); setOutput(window.localStorage.getItem("bridge-ai-output") || "Your Clear English version will appear here after Bridge has processed your story."); setSourceType(window.localStorage.getItem("bridge-source-type") || ""); setTranscript(window.localStorage.getItem("bridge-video-transcript") || ""); }, []);

  async function copyVersion() { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
  function downloadVersion() { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([output], { type: "text/plain" })); link.download = "bridge-clear-english.txt"; link.click(); URL.revokeObjectURL(link.href); }
  function submitForReview() { window.localStorage.setItem("bridge-submission-draft", output); window.location.href = "/submit-your-story/"; }

  return <main className="min-h-screen bg-mist"><div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-6xl px-5 pb-20 pt-14 lg:px-8 lg:pt-20"><div className="max-w-2xl"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Your English version</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Your story, made clear.</h1><p className="mt-5 text-lg leading-relaxed text-[#627F97]">Bridge has shaped your words into clear English while keeping your voice at the center.</p></div>
      {sourceType === "video" ? <div className="mt-12 space-y-6"><StoryPanel title="Original Story" label="Your video" className="bg-white"><p className="whitespace-pre-wrap text-[15px] leading-7 text-[#456982]">{original}</p></StoryPanel><section className="rounded-3xl border border-[#DCEBF5] bg-white p-6 shadow-soft sm:p-8"><div className="flex items-start justify-between gap-4"><h2 className="text-xl font-bold text-ink">Transcript / Subtitles</h2><span className="rounded-full bg-[#E5F5FF] px-3 py-1 text-xs font-bold text-[#5F8EAC]">Editable</span></div><p className="mt-2 text-sm leading-relaxed text-[#627F97]">A faithful record of the spoken story. Timestamped subtitle segments are retained for a future subtitle export.</p><textarea aria-label="Transcript and subtitles" value={transcript} onChange={(event) => setTranscript(event.target.value)} className="mt-6 min-h-52 w-full resize-y rounded-xl border border-[#CBE4F5] bg-[#FBFDFF] p-4 leading-7 text-[#315B78] outline-none focus:ring-4 focus:ring-[#E3F4FF]" /></section><StoryPanel title="Clear English" label="Clear, natural English" className="border-[#BDE2F8] bg-[#F2FAFF]"><textarea aria-label="Clear English version" value={output} onChange={(event) => setOutput(event.target.value)} className="min-h-48 w-full resize-y rounded-xl border border-[#CBE4F5] bg-white p-4 leading-7 text-[#315B78] outline-none focus:ring-4 focus:ring-[#E3F4FF]"/><div className="mt-7 flex items-center gap-2 text-sm font-semibold text-[#2775A7]"><Check className="h-5 w-5" />Authentic voice preserved</div></StoryPanel></div> : <div className="mt-12 grid gap-6 lg:grid-cols-2"><StoryPanel title="Original Story" label="Your words" className="bg-white"><p className="whitespace-pre-wrap text-[15px] leading-7 text-[#456982]">{original}</p></StoryPanel><StoryPanel title="Clear English" label="Clear, natural English" className="border-[#BDE2F8] bg-[#F2FAFF]"><textarea aria-label="Clear English version" value={output} onChange={(event) => setOutput(event.target.value)} className="min-h-48 w-full resize-y rounded-xl border border-[#CBE4F5] bg-white p-4 leading-7 text-[#315B78] outline-none focus:ring-4 focus:ring-[#E3F4FF]"/><div className="mt-7 flex items-center gap-2 text-sm font-semibold text-[#2775A7]"><Check className="h-5 w-5" />Authentic voice preserved</div></StoryPanel></div>}
      <div className="mt-10 flex flex-wrap gap-3"><button onClick={copyVersion} className="rounded-full border border-[#BBD9EC] bg-white px-5 py-2.5 text-sm font-bold text-[#286B9B]">{copied ? "Copied!" : "Copy"}</button><button onClick={downloadVersion} className="rounded-full border border-[#BBD9EC] bg-white px-5 py-2.5 text-sm font-bold text-[#286B9B]">Download</button><button onClick={submitForReview} className="rounded-full bg-[#1F6D9F] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#175982]">Submit this story to Share Your Stories</button></div>
      <p className="mt-3 text-sm leading-relaxed text-[#627F97]">Submitting is optional. You can copy or download your Clear English story without submitting it for publication.</p>
    </section>
  </main>;
}

function StoryPanel({ title, label, className, children }: { title: string; label: string; className: string; children: React.ReactNode }) { return <article className={`rounded-3xl border p-6 shadow-soft sm:p-8 ${className}`}><div className="flex items-start justify-between gap-4"><h2 className="text-xl font-bold text-ink">{title}</h2><span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#5F8EAC]">{label}</span></div><div className="mt-7">{children}</div></article>; }
