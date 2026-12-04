"use client";

import { useEffect, useRef, useState } from "react";

export type CoverRect = {
  scale: number;
  dispW: number;
  dispH: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
};

/**
 * Hitung rect tampilan video/image di dalam container (pola object-fit).
 * Dipakai buat overlay presisi (nama tamu di cover) supaya nempel
 * persis di elemen video di semua ukuran layar.
 *
 * mode "auto"    → cover kalau container portrait, contain kalau landscape
 * mode "cover"   → selalu cover
 * mode "contain" → selalu contain
 */
export function useCoverRect(
  natW: number,
  natH: number,
  mode: "auto" | "cover" | "contain" = "auto"
) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<CoverRect>({
    scale: 1,
    dispW: natW,
    dispH: natH,
    offX: 0,
    offY: 0,
    w: natW,
    h: natH,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const compute = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const effMode =
        mode === "auto" ? (h / w >= 1.05 ? "cover" : "contain") : mode;
      const scale =
        effMode === "cover"
          ? Math.max(w / natW, h / natH)
          : Math.min(w / natW, h / natH);
      const dispW = natW * scale;
      const dispH = natH * scale;
      setRect({
        scale,
        dispW,
        dispH,
        offX: (dispW - w) / 2,
        offY: (dispH - h) / 2,
        w,
        h,
      });
    };

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [natW, natH, mode]);

  return { ref, rect };
}
