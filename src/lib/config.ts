/**
 * ─────────────────────────────────────────────────────────────────
 *  Konfigurasi utama website undangan pernikahan
 *  The Wedding of Maestro & Farida
 * ─────────────────────────────────────────────────────────────────
 *
 *  Semua asset di-serve lokal dari /public/assets/wedding biar
 *  100% pasti jalan (link jsDelivr buat SLIDE-5.mp4 rusak karena
 *  limit ukuran package 50MB). Kalau mau balik ke CDN tinggal
 *  ganti string di bawah.
 */
const BASE = "/assets/wedding";

export const ASSET = {
  /** Video cover (slide 1) — amplop */
  cover: `${BASE}/SLIDE-1.mp4`,
  /** Video pembuka (slide 2) — QS. Ar-Rum: 21 */
  opening: `${BASE}/SLIDE-2.mp4`,
  /** Kartu ayat (slide 3) */
  quote: `${BASE}/slide3.jpg`,
  /** Kartu mempelai (slide 4) */
  couple: `${BASE}/slide4.jpg`,
  /** Video save the date (slide 5) — ada border/frame ornamental di atas */
  saveTheDate: `${BASE}/SLIDE-5.mp4`,
  /** Kartu akad & resepsi (slide 6) */
  event: `${BASE}/slide6.jpg`,
  /** Background galeri & gift (slide 7) + RSVP (slide 8) */
  wallpaper: `${BASE}/BG.jpg`,
  /** Kartu penutup (slide 9) */
  closing: `${BASE}/slide9.jpg`,
  /** Lagu latar (auto play saat slide 2 dibuka) */
  music: "/music/tiaraanidini.mp3",
};

/** Foto galeri (preview besar + thumbnail kecil). */
export const GALLERY_PHOTOS = [
  `${BASE}/p10.jpg`,
  `${BASE}/p9.jpg`,
  `${BASE}/p8.jpg`,
  `${BASE}/p7.jpg`,
];

export const WEDDING = {
  couple: "Maestro & Farida",
  monogram: "M & F",
  groomShort: "Maestro",
  brideShort: "Farida",
  groomFull: "Maestro Ade Pratama",
  brideFull: "Farida Septiani",
  groomParents: "Bapak Arif & Ibu Dewi",
  brideParents: "Bapak Anto & Ibu Umi",
  /** Target countdown — akad nikah, Selasa 27 Juli 2027 pukul 09.00 WIB */
  dateISO: "2027-07-27T09:00:00+07:00",
  dateLabel: "Selasa, 27 Juli 2027",
  timeLabel: "Pukul 09.00 - Selesai",
  venue: "Rumah Mempelai Wanita",
  address: "Watukebo, Wongsorejo, Banyuwangi",
};

/**
 * Daftar hadiah online — GANTI dengan rekening asli kalian.
 * Format: { platform, account, holder }
 */
export const GIFTS = [
  { platform: "BCA", account: "1234567890", holder: "Maestro Ade Pratama" },
  { platform: "Mandiri", account: "0987654321", holder: "Farida Septiani" },
  { platform: "DANA", account: "0812xxxxxxx", holder: "Farida Septiani" },
];

/**
 * Posisi area countdown di video SLIDE-5.mp4 (1080x1920).
 * Diukur dari frame video: border ornamental di atas,
 * area dalam border kira-kira x 20–80%, y 20–40%.
 * Semua nilai dalam persen terhadap ukuran natural video.
 */
export const COUNTDOWN_BOX = {
  videoW: 1080,
  videoH: 1920,
  /** Pusat-x tiap kotak (4 kotak: Hari, Jam, Menit, Detik) */
  centersX: [27.4, 42.5, 57.6, 72.6],
  /** Pusat-y keseluruhan blok countdown (angka + label) */
  numY: 31.5,
  /** Ukuran font angka relatif terhadap lebar video (fraksi) */
  numScale: 0.055,
  /** Ukuran font label relatif terhadap lebar video (fraksi) */
  labelScale: 0.026,
};

/** Posisi overlay di video cover SLIDE-1.mp4 (1080x1920), dalam persen. */
export const COVER_BOX = {
  videoW: 1080,
  videoH: 1920,
  /** Pusat-y nama tamu (di bawah teks "Bapak/Ibu/Saudara/i" video) */
  nameY: 86.5,
  /** Pusat-y tombol Buka (di bawah amplop, di antara bunga) */
  buttonY: 70.5,
};
