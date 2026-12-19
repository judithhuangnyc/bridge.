"use client";
import { useState } from "react";
import { Menu } from "./icons";

export function Brand() {
  return <a href="/" className="mosaic-brand" aria-label="Bridge home"><svg viewBox="0 0 36 32" width="36" height="32" aria-hidden="true"><path d="M2 29 4 18 10 16 12 20 11 29Z" fill="#203B54"/><path d="m5 15 6-8 5 5-4 6Z" fill="#73A6C4"/><path d="m13 6 8-3 3 7-7 2Z" fill="#E4C47D"/><path d="m23 4 7 5-4 6-4-4Z" fill="#D99B83"/><path d="m31 11 3 8-7 2-1-5Z" fill="#83B5AD"/><path d="m28 23 7-2v8h-7Z" fill="#203B54"/></svg><span className="serif">bridge</span></a>;
}

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const links = ["How it works", "For partners", "About us"];
  return <header className="mosaic-container relative z-20 flex items-center justify-between gap-4 py-5">
    <Brand />
    <nav aria-label="Main navigation" className="mosaic-nav hidden items-center gap-5 text-sm md:flex lg:gap-8"><a href="/stories/">Stories</a>{links.map((link) => <a key={link} href={`/#${link.toLowerCase().replaceAll(" ", "-")}`}>{link}</a>)}</nav>
    <div className="hidden items-center gap-4 md:flex"><a className="mosaic-button mosaic-button-outline !min-h-10 !px-4 !py-2 text-sm" href="/tell-your-story/">Get started</a></div>
    <button type="button" onClick={() => setOpen(!open)} className="mosaic-menu md:hidden" aria-expanded={open} aria-controls="mobile-navigation" aria-label="Toggle navigation"><Menu className="h-6 w-6" /></button>
    <nav id="mobile-navigation" aria-label="Mobile navigation" hidden={!open} className="mosaic-mobile-nav md:hidden"><a href="/stories/">Stories</a>{links.map((link) => <a key={link} onClick={() => setOpen(false)} href={`/#${link.toLowerCase().replaceAll(" ", "-")}`}>{link}</a>)}<a className="mosaic-button mosaic-button-primary" href="/tell-your-story/">Get started</a></nav>
  </header>;
}
