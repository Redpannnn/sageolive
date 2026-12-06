"use client";

import { MailOpen } from "lucide-react";
import { ASSET, COVER_BOX } from "@/lib/config";
import { useCoverRect } from "@/hooks/use-cover-rect";

type CoverSlideProps = {
  guestName: string;
  onOpen: () => void;
};

/**
 * Slide 1 — Cover undangan (amplop).
 * Video full-screen + nama tamu (menempel presisi di bawah teks
 * "Kepada Yth. Bapak/Ibu/Saudara/i" milik video) + tombol Buka
 * di bawah gambar amplop. Setelah dibuka, komponen ini di-unmount
 * (slide 1 tidak muncul lagi).
 */
export default function CoverSlide({ guestName, onOpen }: CoverSlideProps) {
  // Video cover 1080x1920 (9:16). Mode auto: cover di HP (portrait),
  // contain di desktop (landscape) supaya semua teks video tetap terlihat.
  const { ref, rect } = useCoverRect(
    COVER_BOX.videoW,
    COVER_BOX.videoH,
    "auto"
  );

  const nameTop = (COVER_BOX.nameY / 100) * rect.dispH - rect.offY;
  const buttonTop = (COVER_BOX.buttonY / 100) * rect.dispH - rect.offY;

  return (
    <div
      ref={ref}
      className="fixed inset-0 z-[80] overflow-hidden bg-[#fdf0f1]"
      role="dialog"
      aria-label="Cover undangan"
    >
      <video
        src={ASSET.cover}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
        style={{ width: rect.dispW, height: rect.dispH }}
      />

      {/* Nama tamu — tepat di bawah teks "Kepada Yth." milik video */}
      <div
        className="absolute inset-x-0 z-10 px-8 text-center transition-[top] duration-200"
        style={{ top: nameTop }}
      >
        <span className="block break-words font-script text-3xl leading-snug text-[#454229] [text-shadow:0_1px_10px_rgba(235,240,226,0.95)] sm:text-4xl">
          {guestName}
        </span>
      </div>

      {/* Tombol Buka — di bawah gambar amplop, di antara rangkaian bunga */}
      <div
        className="absolute inset-x-0 z-10 flex justify-center transition-[top] duration-200"
        style={{ top: buttonTop }}
      >
        <button
          onClick={onOpen}
          className="animate-soft-pulse flex items-center gap-1 whitespace-nowrap rounded-full bg-[#454229] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-white shadow-md shadow-[#454229]/30 transition-transform hover:scale-105 hover:bg-[#35331f] active:scale-95 sm:text-xs"
        >
          <MailOpen className="h-3 w-3" aria-hidden />
          Buka Undangan
        </button>
      </div>
    </div>
  );
}
