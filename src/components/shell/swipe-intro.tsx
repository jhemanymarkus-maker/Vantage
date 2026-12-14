"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { LogoMark } from "./logo";
import { Orbit } from "@/components/ui/orbit";

const THRESHOLD = 0.22; // deel van schermhoogte dat je minimaal moet vegen
const FLING = 0.5; // px/ms: snelle veeg opent ook bij korte afstand

/**
 * Startscherm voor mobiel: veeg omhoog om het dashboard te openen.
 * Volgt de vinger 1:1, laat los = openen of terugveren. Alleen zichtbaar onder `md`.
 */
export function SwipeIntro() {
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  const cover = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; lastY: number; lastT: number; v: number } | null>(null);

  // Geen scrollen van de pagina eronder zolang het startscherm zichtbaar is.
  useEffect(() => {
    if (open || gone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open, gone]);

  const animateTo = useCallback((y: number, onDone?: () => void) => {
    const el = cover.current;
    if (!el) return;
    el.style.transition = "transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)";
    el.style.transform = `translate3d(0, ${y}px, 0)`;
    if (onDone) window.setTimeout(onDone, 450);
  }, []);

  const openUp = useCallback(() => {
    setOpen(true);
    animateTo(-window.innerHeight, () => setGone(true));
  }, [animateTo]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, v: 0 };
    if (cover.current) cover.current.style.transition = "none";
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !cover.current) return;
    const dy = Math.min(0, e.clientY - d.startY); // alleen omhoog
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.v = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY; d.lastT = e.timeStamp;
    cover.current.style.transform = `translate3d(0, ${dy}px, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dy = e.clientY - d.startY;
    if (-dy > window.innerHeight * THRESHOLD || -d.v > FLING) openUp();
    else animateTo(0);
  };

  if (gone) return null;

  return (
    <div
      ref={cover}
      role="dialog"
      aria-label="Startscherm. Veeg omhoog om te openen."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " " || e.key === "ArrowUp") { e.preventDefault(); openUp(); } }}
      tabIndex={0}
      style={{ touchAction: "none" }}
      className="fixed inset-0 z-[100] flex select-none flex-col items-center justify-between overflow-hidden bg-bg px-8 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(6rem+env(safe-area-inset-top))] outline-none md:hidden"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_48%_at_50%_26%,#8b5cf64d,transparent_70%),linear-gradient(to_top,#6a3fd180,#3b1d8f40_30%,transparent_62%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#ffffff26_1px,transparent_1.2px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_70%_45%_at_50%_30%,#000,transparent_75%)]" />

      <div className="relative flex flex-col items-center text-center">
        <span className="intro-float relative grid place-items-center">
          <Orbit className="absolute w-[22rem] max-w-none opacity-80" />
          <span aria-hidden className="absolute size-36 rounded-full bg-[radial-gradient(closest-side,#8b5cf666,transparent)] blur-xl" />
          <LogoMark className="relative size-20 drop-shadow-[0_16px_44px_#8b5cf6bb]" />
        </span>
        <h1 className="mt-8 text-[44px] font-semibold leading-none tracking-[-0.04em]">Vantage</h1>
        <p className="mt-4 max-w-[17rem] text-[15px] leading-relaxed text-muted">
          Alles van je webshop in één oogopslag.
        </p>
      </div>

      <div className="relative flex flex-col items-center gap-3 text-muted">
        <span className="swipe-chevrons flex flex-col items-center" aria-hidden>
          <ChevronUp className="-mb-3 size-6 opacity-40" />
          <ChevronUp className="size-6" />
        </span>
        <p className="text-sm font-medium text-text">Veeg omhoog om te beginnen</p>
        <button
          type="button"
          onClick={openUp}
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-1 text-xs text-faint underline underline-offset-4 active:text-muted"
        >
          Of tik hier om te openen
        </button>
      </div>
    </div>
  );
}
