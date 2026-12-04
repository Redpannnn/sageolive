"use client";

import { useEffect, useRef, type ReactNode } from "react";

type VideoSlideProps = {
  src: string;
  /** true → full-bleed object-cover dalam section setinggi layar */
  fill?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * Section berisi video. Video auto-play saat terlihat di viewport
 * dan pause saat tidak terlihat (hemat bandwidth & CPU).
 */
export default function VideoSlide({
  src,
  fill = true,
  className = "",
  children,
}: VideoSlideProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (!video || !section) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {
            /* autoplay bisa diblok — diabaikan */
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  if (fill) {
    return (
      <section
        ref={sectionRef}
        className={`relative h-svh w-full overflow-hidden bg-[#fdf0f1] ${className}`}
        aria-label="Bagian video undangan"
      >
        <video
          ref={videoRef}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {children}
      </section>
    );
  }

  // Mode natural: video tampil penuh lebar kolom, tinggi mengikuti rasio asli
  return (
    <section
      ref={sectionRef}
      className={`relative w-full overflow-hidden bg-[#fdf0f1] ${className}`}
      aria-label="Bagian video undangan"
    >
      <video
        ref={videoRef}
        src={src}
        muted
        loop
        playsInline
        preload="auto"
        className="block h-auto w-full"
      />
      {children}
    </section>
  );
}
