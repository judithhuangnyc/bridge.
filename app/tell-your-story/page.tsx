"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Navigation from "@/components/navigation";
import { ArrowRight, Check } from "@/components/icons";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 7 * 60;
type InputMode = "text" | "image" | "video";

export default function TellYourStoryPage() {
  const router = useRouter();
  const [mode, setMode] = useState<InputMode>("text");
  const [story, setStory] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageDragging, setImageDragging] = useState(false);
  const [video, setVideo] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [videoDragging, setVideoDragging] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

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

  async function selectVideo(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) { setError("Please upload an MP4, MOV, or WEBM video."); return; }
    if (file.size > MAX_VIDEO_BYTES) { setError("Please choose a video smaller than 50 MB."); return; }
    const duration = await new Promise<number>((resolve, reject) => {
      const element = document.createElement("video");
      const url = URL.createObjectURL(file);
      element.preload = "metadata";
      element.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(element.duration); };
      element.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Bridge could not read this video.")); };
      element.src = url;
    }).catch((validationError) => { setError(validationError instanceof Error ? validationError.message : "Bridge could not read this video."); return null; });
    if (duration === null) return;
    if (!Number.isFinite(duration) || duration > MAX_VIDEO_SECONDS) { setError("Please upload a video that is 7 minutes or shorter."); return; }
    setVideo(file); setVideoDuration(duration); setError("");
  }

  function clearVideo() { setVideo(null); setVideoDuration(null); if (videoInput.current) videoInput.current.value = ""; }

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
    if (mode === "video" && !video) { setError("Please choose a video containing your spoken story."); return; }
    setGenerating(true); setError("");
    try {
      if (mode === "video") { await generateFromVideo(video as File); return; }
      const payload = mode === "text" ? { story: story.trim() } : { image: { data: await fileToBase64(image as File), mimeType: (image as File).type, name: (image as File).name } };
      const response = await fetch("/.netlify/functions/generate-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(response.status === 503 || response.status === 504
          ? "Bridge AI is busy right now. Please try again in a moment."
          : "Bridge AI is temporarily unavailable. Please try again in a moment.");
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if (typeof data.output !== "string") throw new Error("Bridge could not understand that response. Please try again.");
      window.localStorage.setItem("bridge-original-story", mode === "text" ? story : `Uploaded image: ${(image as File).name}`);
      window.localStorage.setItem("bridge-ai-output", data.output);
      window.localStorage.setItem("bridge-source-type", mode);
      window.localStorage.removeItem("bridge-video-transcript");
      window.localStorage.removeItem("bridge-video-segments");
      router.push("/results/");
    } catch (fetchError) { setError(userFacingError(fetchError)); }
    finally { setGenerating(false); }
  }

  async function generateFromVideo(selectedVideo: File) {
    let objectPath = "";
    let geminiFileName = "";
    try {
      setProcessingMessage("Uploading your video…");
      const sessionResponse = await fetch("/.netlify/functions/create-video-upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: selectedVideo.name, mimeType: selectedVideo.type, size: selectedVideo.size }) });
      const session = await readJson(sessionResponse, "Bridge could not prepare your private video upload.");
      objectPath = session.path;
      if (!sessionResponse.ok || typeof objectPath !== "string" || typeof session.signedUrl !== "string") throw new Error(session.error || "Bridge could not prepare your private video upload.");
      const uploadResponse = await fetch(session.signedUrl, { method: "PUT", headers: { "Content-Type": selectedVideo.type, "x-upsert": "false" }, body: selectedVideo });
      if (!uploadResponse.ok) throw new Error("STORAGE_UPLOAD_FAILED");
      const deadline = Date.now() + 5 * 60 * 1000;
      while (Date.now() < deadline) {
        setProcessingMessage("Listening to your story…");
        const processResponse = await fetch("/.netlify/functions/process-video-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ objectPath, geminiFileName }) });
        const result = await readJson(processResponse, "Bridge could not process this video. Please try again.");
        if (!processResponse.ok) throw new Error(result.error || "Bridge could not process this video. Please try again.");
        if (typeof result.geminiFileName === "string") geminiFileName = result.geminiFileName;
        if (result.status === "complete") {
          if (typeof result.transcript !== "string" || typeof result.clearEnglish !== "string") throw new Error("Bridge received an incomplete video result. Please try again.");
          setProcessingMessage("Preparing your Clear English version…");
          window.localStorage.setItem("bridge-original-story", `Video submission: ${selectedVideo.name}${videoDuration ? ` (${formatDuration(videoDuration)})` : ""}`);
          window.localStorage.setItem("bridge-source-type", "video");
          window.localStorage.setItem("bridge-video-transcript", result.transcript);
          window.localStorage.setItem("bridge-video-segments", JSON.stringify(Array.isArray(result.segments) ? result.segments : []));
          window.localStorage.setItem("bridge-ai-output", result.clearEnglish);
          router.push("/results/");
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 5000));
      }
      throw new Error("VIDEO_PROCESSING_TIMEOUT");
    } catch (videoError) {
      if (objectPath) fetch("/.netlify/functions/cleanup-video-upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ objectPath, geminiFileName }) }).catch(() => undefined);
      throw videoError;
    }
  }

  return <main className="min-h-screen bg-mist">
    <div className="border-b border-[#DCEBF5] bg-white"><Navigation /></div>
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-14 sm:pt-20">
      <div className="text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#4385B2]">Your space, your pace</p><h1 className="serif mt-3 text-5xl tracking-tight text-ink sm:text-6xl">Tell Your Story</h1><p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#627F97]">Write your experiences or upload an image with written text. Bridge turns your story into clear English while preserving your authentic voice.</p></div>

      <div className="mt-12 space-y-6">
        <section className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[.14em] text-[#73ADD2]">Choose how to share</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <button onClick={() => { setMode("text"); setError(""); }} className={`rounded-2xl border p-5 text-left transition ${mode === "text" ? "border-[#67A9D4] bg-[#F0F9FF] ring-2 ring-[#DFF2FF]" : "border-[#D5E8F5] hover:border-[#A3CDE8]"}`}><span className="font-bold text-ink">1. Type your story</span><span className="mt-1 block text-sm leading-relaxed text-[#627F97]">Write in any language that feels natural to you.</span></button>
            <button onClick={() => { setMode("image"); setError(""); }} className={`rounded-2xl border p-5 text-left transition ${mode === "image" ? "border-[#67A9D4] bg-[#F0F9FF] ring-2 ring-[#DFF2FF]" : "border-[#D5E8F5] hover:border-[#A3CDE8]"}`}><span className="font-bold text-ink">2. Upload an image</span><span className="mt-1 block text-sm leading-relaxed text-[#627F97]">Share a photo or scan of written text.</span></button>
            <button onClick={() => { setMode("video"); setError(""); }} className={`rounded-2xl border p-5 text-left transition ${mode === "video" ? "border-[#67A9D4] bg-[#F0F9FF] ring-2 ring-[#DFF2FF]" : "border-[#D5E8F5] hover:border-[#A3CDE8]"}`}><span className="font-bold text-ink">3. Upload a video</span><span className="mt-1 block text-sm leading-relaxed text-[#627F97]">Share your story in your own words.</span></button>
          </div>

          {mode === "text" ? <div className="mt-7"><label className="sr-only" htmlFor="story">Describe your experiences</label><textarea id="story" value={story} onChange={(event) => setStory(event.target.value)} placeholder="Describe your experiences..." className="min-h-52 w-full resize-y rounded-2xl border border-[#D5E8F5] bg-[#FBFDFF] p-5 text-base leading-relaxed text-ink outline-none transition placeholder:text-[#9BB1C2] focus:border-[#67A9D4] focus:ring-4 focus:ring-[#E3F4FF]" /><p className="mt-3 text-right text-xs text-[#8AA1B3]">{story.length.toLocaleString()} characters</p></div> : mode === "image" ? <ImageUpload image={image} preview={imagePreview} dragging={imageDragging} inputRef={imageInput} onDragChange={setImageDragging} onSelect={selectImage} onClear={clearImage} /> : <VideoUpload video={video} duration={videoDuration} dragging={videoDragging} inputRef={videoInput} onDragChange={setVideoDragging} onSelect={selectVideo} onClear={clearVideo} />}
        </section>

        {error && <p role="alert" className="rounded-xl bg-[#FFF0F0] px-4 py-3 text-center text-sm font-medium text-[#A34B4B]">{error}</p>}
        <button onClick={generateVersion} disabled={generating} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F6D9F] px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#175982] disabled:cursor-wait disabled:opacity-70">{generating ? (processingMessage || "Creating your Clear English version…") : <>Generate Clear English Version <ArrowRight className="h-5 w-5" /></>}</button>
        <p className="text-center text-xs leading-relaxed text-[#8AA1B3]">Your story is private and stays in your control. Video uploads are used to create your transcript and Clear English version and are not published by Bridge.</p>
      </div>
    </section>
  </main>;
}

function ImageUpload({ image, preview, dragging, inputRef, onDragChange, onSelect, onClear }: { image: File | null; preview: string; dragging: boolean; inputRef: React.RefObject<HTMLInputElement | null>; onDragChange: (value: boolean) => void; onSelect: (file: File | undefined) => void; onClear: () => void }) {
  return <div className="mt-7"><div onDragEnter={() => onDragChange(true)} onDragLeave={() => onDragChange(false)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onDragChange(false); onSelect(event.dataTransfer.files[0]); }} onClick={() => inputRef.current?.click()} className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-[#2D80B6] bg-[#F0F9FF]" : "border-[#CDE4F4] bg-[#FBFDFF] hover:border-[#86BCE0]"}`}><UploadIcon /><p className="mt-3 font-semibold text-[#33617F]">Drop an image of written text here</p><p className="mt-1 text-sm text-[#7E99AC]">JPG, JPEG, PNG, or WEBP · up to 4 MB · or <span className="font-semibold text-[#2D80B6]">browse from your device</span></p><input ref={inputRef} onChange={(event: ChangeEvent<HTMLInputElement>) => onSelect(event.target.files?.[0])} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" /></div>{image && <div className="mt-5 flex items-center gap-4 rounded-2xl border border-[#DCEBF5] bg-[#F8FCFF] p-3"><img src={preview} alt="Selected story upload" className="h-20 w-20 rounded-xl object-cover"/><div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{image.name}</p><p className="mt-1 text-sm text-[#627F97]">{(image.size / 1024 / 1024).toFixed(1)} MB · Ready to read</p></div><button onClick={(event) => { event.stopPropagation(); onClear(); }} className="rounded-full px-3 py-2 text-sm font-bold text-[#286B9B] hover:bg-[#E8F5FD]">Remove</button></div>}</div>;
}

function UploadIcon() { return <svg className="mx-auto h-10 w-10 text-[#62A8D2]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" /></svg>; }
function VideoUpload({ video, duration, dragging, inputRef, onDragChange, onSelect, onClear }: { video: File | null; duration: number | null; dragging: boolean; inputRef: React.RefObject<HTMLInputElement | null>; onDragChange: (value: boolean) => void; onSelect: (file: File | undefined) => void; onClear: () => void }) { return <div className="mt-7"><div onDragEnter={() => onDragChange(true)} onDragLeave={() => onDragChange(false)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onDragChange(false); onSelect(event.dataTransfer.files[0]); }} onClick={() => inputRef.current?.click()} className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-[#2D80B6] bg-[#F0F9FF]" : "border-[#CDE4F4] bg-[#FBFDFF] hover:border-[#86BCE0]"}`}><VideoIcon /><p className="mt-3 font-semibold text-[#33617F]">Drop your video story here</p><p className="mt-1 text-sm text-[#7E99AC]">MP4, MOV, or WEBM · up to 7 minutes · 50 MB maximum</p><input ref={inputRef} onChange={(event: ChangeEvent<HTMLInputElement>) => onSelect(event.target.files?.[0])} className="hidden" type="file" accept="video/mp4,video/quicktime,video/webm" /></div>{video && <div className="mt-5 flex items-center gap-4 rounded-2xl border border-[#DCEBF5] bg-[#F8FCFF] p-3"><span className="grid h-14 w-14 place-items-center rounded-xl bg-[#E4F3FD] text-[#2D80B6]"><Check className="h-6 w-6" /></span><div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{video.name}</p><p className="mt-1 text-sm text-[#627F97]">{duration ? formatDuration(duration) : "Duration unavailable"} · {(video.size / 1024 / 1024).toFixed(1)} MB</p></div><button onClick={(event) => { event.stopPropagation(); onClear(); }} className="rounded-full px-3 py-2 text-sm font-bold text-[#286B9B] hover:bg-[#E8F5FD]">Remove</button></div>}</div>; }
function VideoIcon() { return <svg className="mx-auto h-10 w-10 text-[#62A8D2]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><rect x="3" y="6" width="12" height="12" rx="2"/><path strokeLinecap="round" strokeLinejoin="round" d="m15 10 5-3v10l-5-3v-4Z" /></svg>; }
function formatDuration(seconds: number) { const minutes = Math.floor(seconds / 60); const remainder = Math.floor(seconds % 60).toString().padStart(2, "0"); return `${minutes}:${remainder}`; }
async function readJson(response: Response, fallback: string) { if (!(response.headers.get("content-type") || "").includes("application/json")) throw new Error(fallback); return response.json(); }
function userFacingError(error: unknown) { if (error instanceof Error && /^(Please|Bridge|Gemini)/.test(error.message)) return error.message; if (error instanceof Error && error.message === "STORAGE_UPLOAD_FAILED") return "Bridge could not upload your private video. Please try again."; if (error instanceof Error && error.message === "VIDEO_PROCESSING_TIMEOUT") return "Gemini is taking too long to process this video. Please try a shorter video."; return "Bridge could not create a version right now. Please try again."; }
