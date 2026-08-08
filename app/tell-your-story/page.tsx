"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Navigation from "@/components/navigation";
import { ArrowRight, Check } from "@/components/icons";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
type InputMode = "text" | "image";

export default function TellYourStoryPage() {
  const router = useRouter();
  const [mode, setMode] = useState<InputMode>("text");
  const [story, setStory] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageDragging, setImageDragging] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);

  function preventDrop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); }

  function selectImage(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) { setError("Please upload a JPG, JPEG, PNG, or WEBP image."); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError("Please choose an image smaller than 4 MB."); return; }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImage(null); setImagePreview("");
    if (imageInput.current) imageInput.current.value = "";
  }

  async function fileToBase64(file: File) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error("Bridge could not read that image."));
      reader.readAsDataURL(file);
    });
    return dataUrl.split(",")[1];
  }

  async function generateVersion() {
    if (mode === "text" && story.trim().length < 10) { setError("Please write at least a few sentences so Bridge can help."); return; }
    if (mode === "image" && !image) { setError("Please choose an image containing your written story."); return; }
    setGenerating(true); setError("");
    try {
      const payload = mode === "text"
        ? { story: story.trim() }
        : { image: { data: await fileToBase64(image as File), mimeType: (image as File).type, name: (image as File).name } };
      const response = await fetch("/.netlify/functions/generate-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) throw new Error("Bridge AI is not deployed yet. Please redeploy this site from the Git-connected Netlify project so the generate-story function is included.");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if (typeof data.output !== "string") throw new Error("Bridge could not understand that response. Please try again.");
      window.localStorage.setItem("bridge-original-story", mode === "text" ? story : `Uploaded image: ${(image as File).name}`);
      window.localStorage.setItem("bridge-ai-output", data.output);
      router.push("/results/");
    } catch (fetchError) { setError(fetchError instanceof Error ? fetchError.message : "Bridge could not create a version right now."); }
    finally { setGenerating(false); }
  }

  return <main className="min-h-screen bg-mist">
    <div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-14 sm:pt-20">
      <div className="text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Your space, your pace</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Tell Your Story</h1><p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#627F97]">Write your experiences or upload an image with written text. Bridge turns your story into clear English while preserving your authentic voice.</p></div>

      <div className="mt-12 space-y-6">
        <section className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[.14em] text-[#73ADD2]">Choose how to share</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button onClick={() => { setMode("text"); setError(""); }} className={`rounded-2xl border p-5 text-left transition ${mode === "text" ? "border-[#67A9D4] bg-[#F0F9FF] ring-2 ring-[#DFF2FF]" : "border-[#D5E8F5] hover:border-[#A3CDE8]"}`}><span className="font-bold text-ink">1. Type your story</span><span className="mt-1 block text-sm leading-relaxed text-[#627F97]">Write in any language that feels natural to you.</span></button>
            <button onClick={() => { setMode("image"); setError(""); }} className={`rounded-2xl border p-5 text-left transition ${mode === "image" ? "border-[#67A9D4] bg-[#F0F9FF] ring-2 ring-[#DFF2FF]" : "border-[#D5E8F5] hover:border-[#A3CDE8]"}`}><span className="font-bold text-ink">2. Upload an image</span><span className="mt-1 block text-sm leading-relaxed text-[#627F97]">Share a photo or scan of written text.</span></button>
          </div>

          {mode === "text" ? <div className="mt-7"><label className="sr-only" htmlFor="story">Describe your experiences</label><textarea id="story" value={story} onChange={(event) => setStory(event.target.value)} placeholder="Describe your experiences..." className="min-h-52 w-full resize-y rounded-2xl border border-[#D5E8F5] bg-[#FBFDFF] p-5 text-base leading-relaxed text-ink outline-none transition placeholder:text-[#9BB1C2] focus:border-[#67A9D4] focus:ring-4 focus:ring-[#E3F4FF]" /><p className="mt-3 text-right text-xs text-[#8AA1B3]">{story.length.toLocaleString()} characters</p></div> : <ImageUpload image={image} preview={imagePreview} dragging={imageDragging} inputRef={imageInput} onDragChange={setImageDragging} onSelect={selectImage} onClear={clearImage} />}
        </section>

        {error && <p role="alert" className="rounded-xl bg-[#FFF0F0] px-4 py-3 text-center text-sm font-medium text-[#A34B4B]">{error}</p>}
        <button onClick={generateVersion} disabled={generating} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F6D9F] px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#175982] disabled:cursor-wait disabled:opacity-70">{generating ? "Creating your Clear English version…" : <>Generate Clear English Version <ArrowRight className="h-5 w-5" /></>}</button>
        <p className="text-center text-xs leading-relaxed text-[#8AA1B3]">Your story is private and stays in your control. We’ll never share it without your permission.</p>
      </div>
    </section>
  </main>;
}

function ImageUpload({ image, preview, dragging, inputRef, onDragChange, onSelect, onClear }: { image: File | null; preview: string; dragging: boolean; inputRef: React.RefObject<HTMLInputElement | null>; onDragChange: (value: boolean) => void; onSelect: (file: File | undefined) => void; onClear: () => void }) {
  return <div className="mt-7"><div onDragEnter={() => onDragChange(true)} onDragLeave={() => onDragChange(false)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onDragChange(false); onSelect(event.dataTransfer.files[0]); }} onClick={() => inputRef.current?.click()} className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-[#2D80B6] bg-[#F0F9FF]" : "border-[#CDE4F4] bg-[#FBFDFF] hover:border-[#86BCE0]"}`}><UploadIcon /><p className="mt-3 font-semibold text-[#33617F]">Drop an image of written text here</p><p className="mt-1 text-sm text-[#7E99AC]">JPG, JPEG, PNG, or WEBP · up to 4 MB · or <span className="font-semibold text-[#2D80B6]">browse from your device</span></p><input ref={inputRef} onChange={(event: ChangeEvent<HTMLInputElement>) => onSelect(event.target.files?.[0])} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" /></div>{image && <div className="mt-5 flex items-center gap-4 rounded-2xl border border-[#DCEBF5] bg-[#F8FCFF] p-3"><img src={preview} alt="Selected story upload" className="h-20 w-20 rounded-xl object-cover"/><div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{image.name}</p><p className="mt-1 text-sm text-[#627F97]">{(image.size / 1024 / 1024).toFixed(1)} MB · Ready to read</p></div><button onClick={(event) => { event.stopPropagation(); onClear(); }} className="rounded-full px-3 py-2 text-sm font-bold text-[#286B9B] hover:bg-[#E8F5FD]">Remove</button></div>}</div>;
}

function UploadIcon() { return <svg className="mx-auto h-10 w-10 text-[#62A8D2]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" /></svg>; }
