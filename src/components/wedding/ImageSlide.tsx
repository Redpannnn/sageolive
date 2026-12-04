"use client";

type ImageSlideProps = {
  src: string;
  alt: string;
  className?: string;
  /** Dimensi asli gambar — buat reserve ruang sebelum gambar selesai load */
  imgWidth?: number;
  imgHeight?: number;
  /** true → load langsung (tanpa lazy) — penting buat slide penutup */
  eager?: boolean;
};

/**
 * Section berisi gambar — ukuran page mengikuti ukuran gambar
 * (tinggi mengikuti rasio asli gambar, penuh lebar kolom).
 * Kalau imgWidth/imgHeight diisi, ruang di-reserve sejak awal
 * (width/height attribute → aspect-ratio) supaya section tidak
 * runtuh jadi 0px sebelum gambar selesai di-load.
 */
export default function ImageSlide({
  src,
  alt,
  className = "",
  imgWidth,
  imgHeight,
  eager = false,
}: ImageSlideProps) {
  return (
    <section
      className={`relative w-full overflow-hidden bg-[#fdf0f1] ${className}`}
      aria-label={alt}
    >
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        width={imgWidth}
        height={imgHeight}
        className="block h-auto w-full select-none"
        draggable={false}
      />
    </section>
  );
}
