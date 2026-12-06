"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ASSET } from "@/lib/config";
import CoverSlide from "./CoverSlide";
import VideoSlide from "./VideoSlide";
import ImageSlide from "./ImageSlide";
import CountdownSlide from "./CountdownSlide";
import GalleryGiftSlide from "./GalleryGiftSlide";
import RsvpSlide from "./RsvpSlide";
import MusicToggle from "./MusicToggle";

/**
 * Urutan slide:
 *  1. Cover (SLIDE-1.mp4) — fixed overlay, hilang permanen setelah dibuka
 *  2. SLIDE-2.mp4 — pembuka, musik auto-play mulai di sini
 *  3. slide3.jpg — kartu ayat QS. Ar-Rum: 21
 *  4. slide4.jpg — the groom & the bride
 *  5. SLIDE-5.mp4 — counting days + countdown di border atas
 *  6. slide6.jpg — akad & resepsi
 *  7. BG.jpg — our gallery + wedding gift
 *  8. BG.jpg — RSVP & ucapan
 *  9. slide9.jpg — penutup
 *
 * Dari slide 2 sampai akhir cukup di-scroll ke bawah.
 */
export default function Invitation() {
  const searchParams = useSearchParams();
  const code = (searchParams.get("to") ?? searchParams.get("nama") ?? "").trim();

  const [opened, setOpened] = useState(false);
  // Nama tamu hasil lookup (null = belum/belum perlu lookup)
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Nama default: literal dari URL ?to=..., atau "Tamu Undangan"
  const literalName = code
    ? decodeURIComponent(code).replace(/\+/g, " ")
    : "Tamu Undangan";
  const guestName = resolvedName ?? literalName;

  // Resolusi nama tamu: /?to=<kode> → cek ke database guest manager.
  // Kalau kode tidak terdaftar → tetap pakai literal dari URL.
  useEffect(() => {
    if (!code) return;
    let alive = true;
    fetch(`/api/guests/lookup?code=${encodeURIComponent(code.toLowerCase())}`)
      .then((r) => r.json())
      .then((data: { name?: string | null }) => {
        if (alive) setResolvedName(data?.name ?? literalName);
      })
      .catch(() => {
        if (alive) setResolvedName(literalName);
      });
    return () => {
      alive = false;
    };
  }, [code, literalName]);

  // Kunci scroll selama cover terbuka
  useEffect(() => {
    document.body.style.overflow = opened ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [opened]);

  const startMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.65;
    audio.loop = true;
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  const handleOpen = () => {
    setOpened(true);
    window.scrollTo(0, 0);
    startMusic(); // user gesture dari tombol → autoplay diizinkan browser
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="min-h-svh w-full bg-[#2b1218]">
      {/* Musik latar — mulai saat tombol Buka diklik (masuk slide 2) */}
      <audio ref={audioRef} src={ASSET.music} loop preload="auto" />

      {!opened && <CoverSlide guestName={guestName} onOpen={handleOpen} />}

      {opened && (
        <main className="relative mx-auto w-full max-w-[480px] shadow-[0_0_80px_rgba(0,0,0,0.55)]">
          {/* Slide 2 — pembuka QS. Ar-Rum: 21 */}
          <VideoSlide src={ASSET.opening} fill={false} />

          {/* Slide 3 — kartu ayat (ukuran page ngikutin ukuran gambar) */}
          <ImageSlide
            src={ASSET.quote}
            alt="Ayat suci QS. Ar-Rum: 21"
            imgWidth={1080}
            imgHeight={1070}
          />

          {/* Slide 4 — the groom & the bride */}
          <ImageSlide
            src={ASSET.couple}
            alt="Maestro & Farida"
            imgWidth={1080}
            imgHeight={1920}
          />

          {/* Slide 5 — counting days + countdown di border atas video */}
          <CountdownSlide />

          {/* Slide 6 — akad nikah & resepsi */}
          <ImageSlide
            src={ASSET.event}
            alt="Akad nikah dan resepsi"
            imgWidth={1080}
            imgHeight={2420}
          />

          {/* Slide 7 — our gallery + wedding gift */}
          <GalleryGiftSlide />

          {/* Slide 8 — RSVP & ucapan */}
          <RsvpSlide guestName={guestName} />

          {/* Slide 9 — penutup (eager + dimensi di-reserve biar tidak hilang) */}
          <ImageSlide
            src={ASSET.closing}
            alt="Terima kasih"
            imgWidth={1080}
            imgHeight={1920}
            eager
          />
        </main>
      )}

      {opened && <MusicToggle playing={playing} onToggle={toggleMusic} />}
    </div>
  );
}
