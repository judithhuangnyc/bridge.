"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Navigation from "@/components/navigation";
import { ArrowRight, Check } from "@/components/icons";
import { getCountryNames } from "./countries";

const draftKey = "bridge-submission-draft";
const formName = "story-submissions";
const formAction = "/__forms.html";
const inputClass = "mt-2 w-full rounded-xl border border-[#D5E8F5] bg-[#FBFDFF] px-4 py-3 text-ink outline-none focus:border-[#67A9D4] focus:ring-4 focus:ring-[#E3F4FF]";
const choiceClass = "mt-1 h-4 w-4 shrink-0 accent-[#1F6D9F]";

function saveDraft(story: string | null) {
  try {
    if (story === null) window.localStorage.removeItem(draftKey);
    else window.localStorage.setItem(draftKey, story);
  } catch {
    return;
  }
}

export default function SubmitYourStoryPage() {
  const [story, setStory] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [preference, setPreference] = useState<"anonymous" | "named" | "">("");
  const [countries, setCountries] = useState<string[]>([]);

  useEffect(() => {
    setCountries(getCountryNames());
    try {
      setStory(window.localStorage.getItem(draftKey) || "");
    } catch {
      return;
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const formData = new FormData(event.currentTarget);
    const body = new URLSearchParams();
    for (const [name, value] of formData) {
      if (typeof value === "string") body.append(name, value);
    }
    const finalStory = (body.get("story") ?? "").trim();
    if (finalStory.length < 10) {
      setError("Please add a little more of your story before submitting.");
      return;
    }

    saveDraft(story);
    if (body.get("bot-field")) {
      setError("Your story could not be submitted. Please try again.");
      return;
    }

    const publicationPreference = body.get("publication_preference");
    if (publicationPreference !== "anonymous" && publicationPreference !== "named") {
      setError("Please choose how you would like your story to appear.");
      return;
    }

    const name = (body.get("first_name_or_pseudonym") ?? "").trim();
    if (publicationPreference === "named" && !name) {
      setError("Please provide a first name or pseudonym for named publication.");
      return;
    }

    if (body.get("storage_consent") !== "yes" || body.get("publication_consent") !== "yes") {
      setError("Please confirm both consent statements before submitting.");
      return;
    }

    body.set("story", finalStory);
    body.set("title", (body.get("title") ?? "").trim());
    body.set("first_name_or_pseudonym", name);
    body.set("country_of_origin", (body.get("country_of_origin") ?? "").trim());
    body.set("include_country", publicationPreference === "named" && body.get("include_country") === "yes" ? "yes" : "no");
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(formAction, { method: "POST", body });
      if (!response.ok) throw new Error("Story submission failed");
      saveDraft(null);
      setSubmitted(true);
    } catch {
      setError("We couldn’t confirm your submission. Your draft is still here, and you can try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="min-h-screen bg-mist"><div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-14 sm:pt-20"><div className="text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Share Your Stories</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Submit Your Story</h1><p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#627F97]">Your story can help others feel seen. Every submission is reviewed before it is published on Bridge.</p></div>
      <section className="mt-12 rounded-3xl bg-white p-6 shadow-soft sm:p-8">{submitted ? <div className="py-8 text-center" role="status"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#DDF3E5] text-[#347A54]"><Check className="h-7 w-7" /></span><h2 className="serif mt-6 text-3xl text-ink">Thank you for trusting Bridge with your story.</h2><p className="mx-auto mt-4 max-w-lg leading-relaxed text-[#627F97]">Your submission will be reviewed before being considered for publication.</p><a href="/share-your-stories/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#1F6D9F] px-5 py-3 font-bold text-white">Visit Share Your Stories <ArrowRight className="h-4 w-4" /></a></div> : (
        <form name={formName} method="POST" action={formAction} onSubmit={submit}>
          <input type="hidden" name="form-name" value={formName} />
          <div hidden><label>Leave this field blank <input name="bot-field" type="text" autoComplete="off" tabIndex={-1} /></label></div>
          <aside aria-label="Privacy and sharing" className="mb-8 rounded-2xl border border-[#DCEBF5] bg-[#F2FAFF] p-5 text-sm leading-relaxed text-[#456982]">
            <p>Your story belongs to you. You decide how it is shared. Please avoid including sensitive information that could put you or others at risk. Every submission is reviewed by Bridge before publication.</p>
            <p className="mt-3 font-semibold">You can use Bridge’s translation tools without submitting your story for publication.</p>
          </aside>
          <fieldset disabled={submitting || countries.length === 0} className="min-w-0 space-y-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="story-title" className="font-bold text-ink">Story Title <span className="text-sm font-normal text-[#627F97]">(Optional)</span></label>
                <input id="story-title" name="title" type="text" className={inputClass} />
              </div>
              <div>
                <label htmlFor="publication-name" className="font-bold text-ink">First Name or Pseudonym <span className="text-sm font-normal text-[#627F97]">{preference === "named" ? "(Required)" : "(Optional)"}</span></label>
                <input id="publication-name" name="first_name_or_pseudonym" type="text" required={preference === "named"} className={inputClass} />
              </div>
              <div>
                <label htmlFor="country-of-origin" className="font-bold text-ink">Country of Origin <span className="text-sm font-normal text-[#627F97]">(Optional)</span></label>
                <input id="country-of-origin" name="country_of_origin" type="text" list="story-countries" autoComplete="off" placeholder="Type to search" className={inputClass} />
                <datalist id="story-countries">{countries.map((country) => <option key={country} value={country} />)}</datalist>
              </div>
              <div>
                <label htmlFor="story-email" className="font-bold text-ink">Email Address <span className="text-sm font-normal text-[#627F97]">(Optional)</span></label>
                <input id="story-email" name="email" type="email" autoComplete="email" aria-describedby="email-privacy" className={inputClass} />
                <p id="email-privacy" className="mt-2 text-sm text-[#627F97]">For private follow-up only. It will never be published.</p>
              </div>
            </div>
            <div>
              <label htmlFor="submission" className="text-xl font-bold text-ink">Your Story <span className="text-sm font-normal text-[#627F97]">(Required)</span></label>
              <p id="story-help" className="mt-2 leading-relaxed text-[#627F97]">You can paste your final English version here, or edit the version Bridge prepared for you.</p>
              <textarea id="submission" name="story" required value={story} onChange={(event) => setStory(event.target.value)} aria-describedby="story-help" placeholder="Paste your final English story here..." className="mt-4 min-h-72 w-full resize-y rounded-2xl border border-[#D5E8F5] bg-[#FBFDFF] p-5 leading-relaxed text-ink outline-none placeholder:text-[#9BB1C2] focus:border-[#67A9D4] focus:ring-4 focus:ring-[#E3F4FF]" />
              <p className="mt-2 text-right text-xs text-[#627F97]">{story.length.toLocaleString()} characters</p>
            </div>
            <fieldset className="space-y-3">
              <legend className="mb-3 text-xl font-bold text-ink">How would you like your story to appear? <span className="text-sm font-normal text-[#627F97]">(Required)</span></legend>
              <label className="flex cursor-pointer gap-3 rounded-xl border border-[#D5E8F5] p-4 has-[:checked]:border-[#67A9D4] has-[:checked]:bg-[#F2FAFF]">
                <input type="radio" name="publication_preference" value="anonymous" required checked={preference === "anonymous"} onChange={() => setPreference("anonymous")} aria-labelledby="anonymous-label" aria-describedby="anonymous-description" className={choiceClass} />
                <span><span id="anonymous-label" className="block font-bold text-ink">Publish anonymously</span><span id="anonymous-description" className="mt-1 block text-sm leading-relaxed text-[#627F97]">My story may be published without my name or country of origin.</span></span>
              </label>
              <label className="flex cursor-pointer gap-3 rounded-xl border border-[#D5E8F5] p-4 has-[:checked]:border-[#67A9D4] has-[:checked]:bg-[#F2FAFF]">
                <input type="radio" name="publication_preference" value="named" required checked={preference === "named"} onChange={() => setPreference("named")} aria-labelledby="named-label" aria-describedby="named-description" className={choiceClass} />
                <span><span id="named-label" className="block font-bold text-ink">Publish with my first name or pseudonym</span><span id="named-description" className="mt-1 block text-sm leading-relaxed text-[#627F97]">My story may be published under the name I provided.</span></span>
              </label>
              {preference === "named" && <label className="ml-4 flex gap-3 text-sm leading-relaxed text-ink"><input type="checkbox" name="include_country" value="yes" className={choiceClass} /> Include my country of origin alongside my published story.</label>}
            </fieldset>
            <fieldset className="space-y-3 border-t border-[#DCEBF5] pt-4">
              <legend className="pr-3 text-xl font-bold text-ink">Consent <span className="text-sm font-normal text-[#627F97]">(Required)</span></legend>
              <label className="flex gap-3 leading-relaxed text-ink"><input type="checkbox" name="storage_consent" value="yes" required className={choiceClass} /> I consent to Bridge storing and reviewing my submitted story and the information I have provided.</label>
              <label className="flex gap-3 leading-relaxed text-ink"><input type="checkbox" name="publication_consent" value="yes" required className={choiceClass} /> I give Bridge permission to publicly share my story according to my selected publication preferences.</label>
            </fieldset>
          </fieldset>
          {error && <p role="alert" className="mt-4 rounded-xl bg-[#FFF0F0] px-4 py-3 text-center text-sm font-medium text-[#A34B4B]">{error}</p>}
          <button type="submit" disabled={submitting || countries.length === 0} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#1F6D9F] px-6 py-4 text-base font-bold text-white transition hover:bg-[#175982] disabled:opacity-60">{submitting ? "Submitting…" : "Submit for Review"} <ArrowRight className="h-5 w-5" /></button>
          <p className="mt-4 text-center text-xs leading-relaxed text-[#8AA1B3]">Submitting here does not publish your story automatically.</p>
        </form>
      )}</section>
    </section>
  </main>;
}
