"use client";

import { Volume2, VolumeX } from "lucide-react";

type MusicToggleProps = {
  playing: boolean;
  onToggle: () => void;
};

/** Tombol bulat melayang untuk nyala/mati musik. */
export default function MusicToggle({ playing, onToggle }: MusicToggleProps) {
  return (
    <button
      onClick={onToggle}
      aria-label={playing ? "Matikan musik" : "Nyalakan musik"}
      className="fixed bottom-4 right-4 z-[70] flex h-11 w-11 items-center justify-center rounded-full bg-[#9d5c63] text-white shadow-lg shadow-[#9d5c63]/40 transition hover:scale-105 active:scale-95"
    >
      <span
        aria-hidden
        className={`absolute inset-1 rounded-full border border-white/30 ${
          playing ? "animate-[spin_5s_linear_infinite] border-t-white/90" : ""
        }`}
      />
      {playing ? (
        <Volume2 className="h-5 w-5" aria-hidden />
      ) : (
        <VolumeX className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}
