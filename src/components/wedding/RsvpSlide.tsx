"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, MessageCircleHeart, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ASSET } from "@/lib/config";

type RsvpSlideProps = {
  /** Nama tamu dari cover (?to=kode) — dipakai buat prefill nama */
  guestName: string;
};

type Ucapan = {
  id: string;
  name: string;
  attendance: string;
  count: number;
  message: string | null;
  createdAt: string;
};

const ATTENDANCE_OPTIONS = [
  { value: "hadir", label: "Hadir" },
  { value: "tidak", label: "Tidak Hadir" },
  { value: "ragu", label: "Masih Ragu" },
];

const ATTENDANCE_BADGE: Record<string, { label: string; className: string }> = {
  hadir: { label: "Hadir", className: "bg-[#454229] text-white" },
  tidak: { label: "Tidak Hadir", className: "bg-[#6e6a4a]/15 text-[#6e6a4a]" },
  ragu: { label: "Masih Ragu", className: "bg-[#8c8454]/15 text-[#8c8454]" },
};

/** Format waktu relatif sederhana (contoh: "2 jam lalu"). */
function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} hari lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Slide 8 — RSVP / Konfirmasi kehadiran.
 * Background BG.jpg. Ucapan yang diketik tamu langsung tampil
 * di daftar ucapan di website.
 */
export default function RsvpSlide({ guestName }: RsvpSlideProps) {
  // Nama prefill dari cover, tapi tamu boleh ganti sendiri
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const name = nameOverride ?? guestName;
  const [attendance, setAttendance] = useState("hadir");
  const [count, setCount] = useState("1");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Daftar ucapan dari tamu lain (tampil di website)
  const [ucapan, setUcapan] = useState<Ucapan[]>([]);
  const [loadingUcapan, setLoadingUcapan] = useState(true);

  const fetchUcapan = useCallback(async () => {
    try {
      const res = await fetch("/api/rsvp", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.ok && Array.isArray(data.rows)) {
        setUcapan(data.rows as Ucapan[]);
      }
    } catch {
      // Diamkan — daftar ucapan hanya pelengkap
    } finally {
      setLoadingUcapan(false);
    }
  }, []);

  useEffect(() => {
    fetchUcapan();
  }, [fetchUcapan]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Nama wajib diisi ya");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          attendance,
          count: Number(count) || 1,
          message: message.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error ?? "Gagal mengirim ucapan");
      }
      toast.success("Terima kasih!", {
        description: "Ucapan & doa restu Anda sudah kami terima.",
      });
      setMessage("");
      await fetchUcapan();
    } catch (err) {
      toast.error("Gagal mengirim ucapan", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      className="relative w-full overflow-hidden"
      aria-label="RSVP dan ucapan"
    >
      {/* Wallpaper */}
      <img
        src={ASSET.wallpaper}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#f4f3ec]/40" aria-hidden />

      <div className="relative z-10 mx-auto w-full max-w-[420px] px-5 py-16">
        <header className="text-center">
          <p className="flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-[0.3em] text-[#454229]/75">
            <MessageCircleHeart className="h-3.5 w-3.5" aria-hidden />
            RSVP
          </p>
          <h2 className="mt-2 font-script text-4xl text-[#454229]">
            Kehadiran & Doa Restu
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#454229]/80">
            Mohon konfirmasi kehadiran Anda dan tinggalkan ucapan serta doa
            untuk kami.
          </p>
        </header>

        {/* Form RSVP */}
        <form
          onSubmit={handleSubmit}
          className="mt-7 rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(69,66,41,0.22)] backdrop-blur-md"
        >
          <div className="space-y-1.5">
            <Label htmlFor="rsvp-name" className="text-[#454229]">
              Nama
            </Label>
            <Input
              id="rsvp-name"
              value={name}
              onChange={(e) => setNameOverride(e.target.value)}
              placeholder="Nama Anda"
              maxLength={100}
              className="rounded-xl border-[#454229]/30 bg-white/90 text-[#454229] focus-visible:ring-[#454229]/40"
            />
          </div>

          <div className="mt-4 space-y-1.5">
            <Label className="text-[#454229]">Konfirmasi Kehadiran</Label>
            <RadioGroup
              value={attendance}
              onValueChange={setAttendance}
              className="mt-1 grid grid-cols-3 gap-2"
            >
              {ATTENDANCE_OPTIONS.map((opt) => (
                <Label
                  key={opt.value}
                  htmlFor={`att-${opt.value}`}
                  className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-[#454229]/25 bg-white/90 px-2 py-3 text-xs font-medium text-[#454229] transition hover:border-[#454229]/50 has-[[data-state=checked]]:border-[#454229] has-[[data-state=checked]]:bg-[#454229] has-[[data-state=checked]]:text-white"
                >
                  <RadioGroupItem
                    id={`att-${opt.value}`}
                    value={opt.value}
                    className="sr-only"
                  />
                  <span className="text-center leading-tight">{opt.label}</span>
                </Label>
              ))}
            </RadioGroup>
          </div>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor="rsvp-count" className="text-[#454229]">
              Jumlah Hadir
            </Label>
            <Select value={count} onValueChange={setCount}>
              <SelectTrigger
                id="rsvp-count"
                className="w-full rounded-xl border-[#454229]/30 bg-white/90 text-[#454229] focus-visible:ring-[#454229]/40"
              >
                <SelectValue placeholder="Pilih jumlah" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} orang
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor="rsvp-message" className="text-[#454229]">
              Ucapan & Doa
            </Label>
            <Textarea
              id="rsvp-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan ucapan dan doa restu Anda..."
              rows={4}
              maxLength={500}
              className="resize-none rounded-xl border-[#454229]/30 bg-white/90 text-[#454229] focus-visible:ring-[#454229]/40"
            />
            <p className="text-right text-[11px] text-[#454229]/70">
              {message.length}/500
            </p>
          </div>

          <Button
            type="submit"
            disabled={sending}
            className="mt-3 w-full gap-2 rounded-full bg-[#454229] py-3 text-sm font-medium text-white shadow-lg shadow-[#454229]/30 hover:bg-[#35331f]"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
            {sending ? "Mengirim..." : "Kirim Ucapan"}
          </Button>
        </form>

        {/* Daftar ucapan — tampil langsung di website */}
        <div className="mt-8">
          <h3 className="text-center text-sm font-semibold uppercase tracking-[0.2em] text-[#454229]">
            Ucapan & Doa ({ucapan.length})
          </h3>

          <div className="ucapan-scroll mt-4 max-h-96 space-y-3 overflow-y-auto rounded-[1.5rem] border border-white/60 bg-white/60 p-4 backdrop-blur-sm">
            {loadingUcapan ? (
              <div className="flex items-center justify-center py-8 text-[#454229]/75">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              </div>
            ) : ucapan.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#454229]/70">
                Belum ada ucapan. Jadilah yang pertama memberi doa restu!
              </p>
            ) : (
              ucapan.map((u) => {
                const badge =
                  ATTENDANCE_BADGE[u.attendance] ?? ATTENDANCE_BADGE.ragu;
                return (
                  <article
                    key={u.id}
                    className="animate-fade-in rounded-2xl bg-white/85 p-4 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#454229]/12 text-sm font-semibold text-[#454229]">
                        {u.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#454229]">
                          {u.name}
                          {u.count > 1 && (
                            <span className="ml-1.5 text-xs font-normal text-[#454229]/70">
                              ({u.count} orang)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#454229]/70">
                          {timeAgo(u.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    {u.message && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#454229]/90">
                        {u.message}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
