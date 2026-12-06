"use client";

import { useEffect, useRef, useState } from "react";
import { ASSET, COUNTDOWN_BOX, WEDDING } from "@/lib/config";
import { useCountdown } from "@/hooks/use-countdown";

const pad = (n: number) => String(n).padStart(2, "0");
const LABELS = ["Hari", "Jam", "Menit", "Detik"];

/**
 * Slide 5 — Save The Date (video + countdown).
 * Section mengikuti rasio asli video (1080/1920) sehingga
 * overlay countdown (posisi persen) selalu nempel di dalam
 * border ornamental di bagian atas video, di semua ukuran layar.
 */
export default function CountdownSlide() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [w, setW] = useState(0);
  const t = useCountdown(WEDDING.dateISO);
  const values = [String(t.d), pad(t.h), pad(t.m), pad(t.s)];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const compute = () => setW(el.clientWidth);
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const numFont = w * COUNTDOWN_BOX.numScale;
  const labelFont = w * COUNTDOWN_BOX.labelScale;

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#fdf0f1]"
      aria-label="Save the date"
    >
      <video
        src={ASSET.saveTheDate}
        muted
        loop
        playsInline
        preload="auto"
        className="block h-auto w-full"
      />

      {/* Countdown Hari / Jam / Menit / Detik — di dalam border video */}
      <div
        aria-live="polite"
        aria-label={`Countdown menuju ${WEDDING.dateLabel}`}
      >
        {COUNTDOWN_BOX.centersX.map((cx, i) => (
          <div
            key={i}
            className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center tabular-nums"
            style={{
              left: `${cx}%`,
              top: `${COUNTDOWN_BOX.numY}%`,
              width: `${w * 0.145}px`,
            }}
          >
            <span
              className="font-semibold leading-none text-[#454229]"
              style={{ fontSize: numFont ? `${numFont}px` : "1rem" }}
            >
              {values[i]}
            </span>
            <span
              className="mt-[0.35em] font-medium uppercase tracking-widest text-[#454229]/80"
              style={{ fontSize: labelFont ? `${labelFont}px` : "0.6rem" }}
            >
              {LABELS[i]}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
