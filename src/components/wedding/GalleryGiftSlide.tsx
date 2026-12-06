"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, EyeOff, Gift, Heart, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSET, GALLERY_PHOTOS, GIFTS } from "@/lib/config";

/**
 * Slide 7 — Our Gallery + Wedding Gift.
 * Wallpaper BG.jpg. Galeri: preview besar + thumbnail kecil 1 baris,
 * klik thumbnail → ganti preview besar. Gift: tulisan + tombol
 * Hadiah yang bisa hide/unhide daftar rekening.
 */
export default function GalleryGiftSlide() {
  const [selected, setSelected] = useState(0);
  const [showGift, setShowGift] = useState(false);

  const copyAccount = async (account: string, platform: string) => {
    try {
      await navigator.clipboard.writeText(account);
      toast.success(`Nomor ${platform} disalin`, { description: account });
    } catch {
      toast.error("Gagal menyalin nomor", { description: account });
    }
  };

  return (
    <section
      className="relative w-full overflow-hidden"
      aria-label="Galeri dan hadiah"
    >
      {/* Wallpaper */}
      <img
        src={ASSET.wallpaper}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#f4f3ec]/40" aria-hidden />

      <div className="relative z-10 mx-auto flex w-full max-w-[420px] flex-col gap-12 px-5 py-16">
        {/* ── Our Gallery ── */}
        <div>
          <header className="text-center">
            <p className="flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-[0.3em] text-[#454229]/75">
              <ImageIcon className="h-3.5 w-3.5" aria-hidden />
              Our Gallery
            </p>
            <h2 className="mt-2 font-script text-4xl text-[#454229]">
              Momen Bahagia Kami
            </h2>
          </header>

          {/* Preview besar */}
          <div className="relative mt-7 overflow-hidden rounded-[1.75rem] border-4 border-white/80 shadow-[0_18px_50px_rgba(69,66,41,0.25)]">
            {GALLERY_PHOTOS.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`Foto prewedding ${i + 1}`}
                loading="lazy"
                className={`aspect-[636/954] w-full select-none object-cover transition-opacity duration-500 ${
                  i === selected ? "animate-fade-in opacity-100" : "hidden"
                }`}
                draggable={false}
              />
            ))}
          </div>

          {/* Thumbnail kecil — 1 baris penuh (6 kolom) */}
          <div
            className="mt-4 grid grid-cols-6 gap-1.5"
            role="tablist"
            aria-label="Pilih foto galeri"
          >
            {GALLERY_PHOTOS.map((src, i) => (
              <button
                key={src}
                role="tab"
                aria-selected={i === selected}
                aria-label={`Lihat foto ${i + 1}`}
                onClick={() => setSelected(i)}
                className={`overflow-hidden rounded-lg border-2 transition-all duration-200 hover:scale-[1.04] active:scale-95 ${
                  i === selected
                    ? "border-[#454229] shadow-md shadow-[#454229]/30"
                    : "border-white/70 opacity-80 hover:opacity-100"
                }`}
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="aspect-[636/954] w-full select-none object-cover"
                  draggable={false}
                />
              </button>
            ))}
          </div>
        </div>

        {/* ── Wedding Gift ── */}
        <div className="rounded-[2rem] border border-white/70 bg-white/80 px-6 py-10 text-center shadow-[0_20px_60px_rgba(69,66,41,0.22)] backdrop-blur-md">
          <header>
            <p className="flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-[0.3em] text-[#454229]/75">
              <Gift className="h-3.5 w-3.5" aria-hidden />
              Wedding Gift
            </p>
            <h2 className="mt-2 font-script text-4xl text-[#454229]">
              Tanda Kasih
            </h2>
          </header>

          <p className="mt-4 text-[15px] leading-relaxed text-[#454229]/90">
            Doa restu anda merupakan karunia yang sangat berarti bagi kami, dan
            jika memberi adalah tanda kasih, anda dapat memberikan kado secara
            online.
          </p>

          <Button
            onClick={() => setShowGift((v) => !v)}
            aria-expanded={showGift}
            className="mt-7 gap-2 rounded-full bg-[#454229] px-8 py-2.5 text-sm font-medium text-white shadow-lg shadow-[#454229]/30 hover:bg-[#35331f]"
          >
            {showGift ? (
              <EyeOff className="h-4 w-4" aria-hidden />
            ) : (
              <Gift className="h-4 w-4" aria-hidden />
            )}
            {showGift ? "Tutup Hadiah" : "Lihat Hadiah"}
          </Button>

          {/* Daftar rekening — bisa hide/unhide */}
          {showGift && (
            <ul className="animate-fade-in mt-6 space-y-3 text-left">
              {GIFTS.map((g, i) => (
                <li
                  key={`${g.platform}-${i}`}
                  className="flex items-center gap-3 rounded-2xl border border-[#454229]/20 bg-[#f4f3ec] px-4 py-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#454229]/10 text-lg font-semibold text-[#454229]">
                    {g.platform.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#454229]/75">
                      {g.platform}
                    </p>
                    <p className="truncate text-[15px] font-semibold tabular-nums text-[#454229]">
                      {g.account}
                    </p>
                    <p className="truncate text-xs text-[#454229]/70">
                      a.n. {g.holder}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Salin nomor ${g.platform}`}
                    onClick={() => copyAccount(g.account, g.platform)}
                    className="h-9 w-9 shrink-0 rounded-full border-[#454229]/30 text-[#454229] hover:bg-[#454229] hover:text-white"
                  >
                    <Copy className="h-4 w-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-[#454229]/75">
            <Heart className="h-3 w-3 fill-current" aria-hidden />
            Terima kasih atas kehadiran dan doa restunya
          </p>
        </div>
      </div>
    </section>
  );
}
