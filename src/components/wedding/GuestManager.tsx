"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Heart,
  HelpCircle,
  Link2,
  Loader2,
  MessageCircleHeart,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { WEDDING } from "@/lib/config";

type Guest = { id: string; code: string; name: string; createdAt: string };
type Rsvp = {
  id: string;
  name: string;
  attendance: string;
  count: number;
  message: string | null;
  createdAt: string;
};

/** Palet dusty rose — selaras dengan tema undangan. */
const ROSE = {
  solid: "bg-[#9d5c63] text-white",
  hover: "hover:bg-[#8a4e55]",
  text: "text-[#9d5c63]",
};

const BADGE: Record<string, { label: string; className: string }> = {
  hadir: { label: "Hadir", className: "bg-[#9d5c63] text-white" },
  tidak: { label: "Tidak Hadir", className: "bg-[#8b5e52]/15 text-[#8b5e52]" },
  ragu: { label: "Masih Ragu", className: "bg-[#a9834b]/15 text-[#a9834b]" },
};

/** Parse textarea multi-baris → daftar tamu. Format tiap baris: `Nama` atau `Nama; kode`. */
function parseGuestLines(text: string): { name: string; code?: string }[] {
  const out: { name: string; code?: string }[] = [];
  for (const line of text.split("\n")) {
    const raw = line.trim();
    if (!raw) continue;
    const idx = raw.indexOf(";");
    if (idx === -1) {
      out.push({ name: raw });
      continue;
    }
    const name = raw.slice(0, idx).trim();
    const code = raw.slice(idx + 1).trim();
    if (name) out.push({ name, code: code || undefined });
  }
  return out;
}

/**
 * Susun pesan undangan siap kirim (WhatsApp) untuk satu tamu.
 * Edit teks template langsung di sini bila perlu.
 */
function buildInviteMessage(name: string, url: string) {
  const couple = `${WEDDING.groomFull} & ${WEDDING.brideFull}`;
  return [
    "Assalamualaikum Wr. Wb",
    "",
    `Dengan memohon Rahmat dan Ridho Allah SWT, dan tanpa mengurangi rasa hormat kami, melalui media sosial ini kami *${couple}* mengundang Bapak/Ibu/Saudara/i ${name} untuk berkenan hadir di acara pernikahan kami.`,
    "",
    "Detail Acara:",
    `Link undangan: ${url}`,
    "",
    "Merupakan suatu kehormatan dan kebahagiaan jika Anda bersedia hadir dan turut memberikan doa restu untuk kami.",
    "",
    `Terima kasih kami sampaikan kepada Bapak/Ibu/Saudara/i ${name}.`,
    "",
    "Wassalamualaikum Wr. Wb",
  ].join("\n");
}

/** Format tanggal singkat (id-ID). */
function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function GuestManager() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [rsvps, setRsvps] = useState<Rsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [showCode, setShowCode] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addText, setAddText] = useState("");
  const [editTarget, setEditTarget] = useState<Guest | null>(null);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [g, r] = await Promise.all([
        fetch("/api/guests").then((res) => res.json()),
        fetch("/api/rsvp").then((res) => res.json()),
      ]);
      if (g?.ok) setGuests(g.rows as Guest[]);
      else toast.error(g?.error ?? "Gagal memuat daftar tamu");
      if (r?.ok) setRsvps(r.rows as Rsvp[]);
      else toast.error(r?.error ?? "Gagal memuat RSVP");
    } catch {
      toast.error("Gagal memuat data. Periksa koneksi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Hasil parsing textarea "Tambah Tamu" (dipakai untuk preview jumlah)
  const addGuests = useMemo(() => parseGuestLines(addText), [addText]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || g.code.toLowerCase().includes(q)
    );
  }, [guests, search]);

  const stats = useMemo(() => {
    const hadir = rsvps.filter((r) => r.attendance === "hadir");
    const orangHadir = hadir.reduce((sum, r) => sum + r.count, 0);
    return {
      hadir: hadir.length,
      orangHadir,
      tidak: rsvps.filter((r) => r.attendance === "tidak").length,
      ragu: rsvps.filter((r) => r.attendance === "ragu").length,
    };
  }, [rsvps]);

  const submitAdd = async () => {
    if (addGuests.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guests: addGuests }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error ?? "Gagal menyimpan");
      toast.success(`${data.added} tamu berhasil ditambahkan`, {
        description: data.errors?.length
          ? `Dilewati: ${data.errors.join(", ")}`
          : "Semua link undangan siap dibagikan.",
      });
      setAddOpen(false);
      setAddText("");
      await load();
    } catch (err) {
      toast.error("Gagal menambah tamu", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (g: Guest) => {
    setFormName(g.name);
    setFormCode(g.code);
    setEditTarget(g);
  };

  const submitEdit = async () => {
    if (!editTarget || !formName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/guests?id=${encodeURIComponent(editTarget.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: formName.trim(), code: formCode.trim() }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error ?? "Gagal menyimpan");
      toast.success("Perubahan disimpan");
      setEditTarget(null);
      await load();
    } catch (err) {
      toast.error("Gagal mengedit tamu", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const submitDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/guests?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error ?? "Gagal menghapus");
      toast.success(`Tamu "${deleteTarget.name}" dihapus`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error("Gagal menghapus tamu", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  // Salin link personal tamu: https://domain/?to=kode
  const copyLink = async (guest: Guest) => {
    const url = `${window.location.origin}/?to=${guest.code}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link undangan disalin", { description: url });
    } catch {
      toast.error("Gagal menyalin link", { description: url });
    }
  };

  // Tombol "Salin" — salin pesan undangan lengkap (template + link tamu)
  const copyInvite = async (guest: Guest) => {
    const url = `${window.location.origin}/?to=${guest.code}`;
    try {
      await navigator.clipboard.writeText(buildInviteMessage(guest.name, url));
      toast.success("Pesan undangan disalin", {
        description: `${guest.name} — siap ditempel di WhatsApp.`,
      });
    } catch {
      toast.error("Gagal menyalin pesan", { description: url });
    }
  };

  // Unduh CSV daftar tamu (nama, kode, link) — praktis buat sebar via WA
  const exportCsv = () => {
    const header = "Nama,Kode,Link Undangan";
    const lines = filtered.map(
      (g) =>
        `"${g.name.replace(/"/g, '""')}","${g.code}","${
          typeof window !== "undefined" ? window.location.origin : ""
        }/?to=${g.code}"`
    );
    const blob = new Blob(["\ufeff" + [header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "daftar-tamu.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("CSV diunduh", { description: `${filtered.length} tamu.` });
  };

  return (
    <div className="flex min-h-svh flex-col bg-gradient-to-b from-[#fbf3f4] via-[#f7e7e9] to-[#f3dcdf]">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-6 md:py-12">
        {/* ── Header ── */}
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#a5606a] via-[#8a4e55] to-[#5e2a33] p-6 text-white shadow-xl shadow-[#5e2a33]/25 md:p-10">
          <Heart
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 rotate-12 text-white/10"
          />
          <Heart
            aria-hidden
            className="pointer-events-none absolute -bottom-12 left-1/3 h-32 w-32 text-white/[0.07]"
          />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.32em] text-white/70">
                <CalendarDays className="h-4 w-4" aria-hidden />
                Guest Manager
              </p>
              <h1 className="mt-3 font-script text-5xl leading-tight md:text-6xl">
                {WEDDING.couple}
              </h1>
              <p className="mt-2 text-sm text-white/85">
                {WEDDING.dateLabel} &bull; {WEDDING.timeLabel} &bull;{" "}
                {WEDDING.address}
              </p>
            </div>
            <a
              href="/"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#8a4e55] shadow-lg transition hover:scale-[1.03] hover:bg-rose-50 active:scale-95"
            >
              <Eye className="h-4 w-4" aria-hidden />
              Lihat Undangan
            </a>
          </div>
        </header>

        {/* ── Statistik ── */}
        <section
          aria-label="Statistik RSVP"
          className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5"
        >
          <StatCard
            label="Total Tamu"
            value={guests.length}
            icon={Users}
            tone="rose"
          />
          <StatCard
            label="Konfirmasi Hadir"
            value={stats.hadir}
            sub={`${stats.orangHadir} orang`}
            icon={CheckCircle2}
            tone="plain"
          />
          <StatCard
            label="Tidak Hadir"
            value={stats.tidak}
            icon={XCircle}
            tone="red"
          />
          <StatCard
            label="Masih Ragu"
            value={stats.ragu}
            icon={HelpCircle}
            tone="amber"
          />
        </section>

        {/* ── Tabs ── */}
        <Tabs defaultValue="tamu" className="mt-8">
          <TabsList className="grid h-12 w-full grid-cols-2 rounded-full border border-[#9d5c63]/20 bg-white/70 p-1 backdrop-blur">
            <TabsTrigger
              value="tamu"
              className="rounded-full text-sm font-medium data-[state=active]:bg-[#9d5c63] data-[state=active]:text-white"
            >
              <Users className="mr-1.5 h-4 w-4" aria-hidden />
              Daftar Tamu ({guests.length})
            </TabsTrigger>
            <TabsTrigger
              value="rsvp"
              className="rounded-full text-sm font-medium data-[state=active]:bg-[#9d5c63] data-[state=active]:text-white"
            >
              <MessageCircleHeart className="mr-1.5 h-4 w-4" aria-hidden />
              RSVP &amp; Doa ({rsvps.length})
            </TabsTrigger>
          </TabsList>

          {/* ── Tab Daftar Tamu ── */}
          <TabsContent value="tamu" className="mt-5">
            <div className="rounded-[1.75rem] border border-[#9d5c63]/15 bg-white/80 shadow-sm backdrop-blur">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 border-b border-[#9d5c63]/10 p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
                <div className="relative sm:w-72">
                  <Search
                    className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#c49aa0]"
                    aria-hidden
                  />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau kode..."
                    aria-label="Cari tamu"
                    className="rounded-full border-[#9d5c63]/25 bg-white pl-9 focus-visible:ring-[#9d5c63]/40"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={exportCsv}
                    disabled={guests.length === 0}
                    variant="outline"
                    className="gap-2 rounded-full border-[#9d5c63]/30 text-[#9d5c63] hover:bg-[#9d5c63]/10"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    CSV
                  </Button>
                  <Button
                    onClick={() => {
                      setAddText("");
                      setAddOpen(true);
                    }}
                    className={`gap-2 rounded-full ${ROSE.solid} ${ROSE.hover} shadow-md shadow-[#9d5c63]/30`}
                  >
                    <UserPlus className="h-4 w-4" aria-hidden />
                    Tambah Tamu
                  </Button>
                </div>
              </div>

              {/* Daftar tamu — card list */}
              <div className="guest-scroll max-h-[520px] overflow-y-auto p-3 md:p-4">
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-[72px] rounded-2xl" />
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#9d5c63]/10 text-[#9d5c63]">
                      <Users className="h-6 w-6" aria-hidden />
                    </span>
                    <p className="font-medium text-[#7d4653]">
                      {search ? "Tidak ada hasil pencarian" : "Belum ada tamu"}
                    </p>
                    <p className="max-w-xs text-sm text-[#a5767f]">
                      {search
                        ? "Coba kata kunci lain."
                        : "Klik “Tambah Tamu” untuk membuat link undangan personal."}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {filtered.map((g) => (
                      <li
                        key={g.id}
                        className="group flex items-center gap-3 rounded-2xl border border-[#9d5c63]/12 bg-white px-4 py-3 transition hover:border-[#9d5c63]/35 hover:shadow-md hover:shadow-[#9d5c63]/10"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a5606a] to-[#8a4e55] text-base font-semibold text-white">
                          {g.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#5e2a33]">
                            {g.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#a5767f]">
                            {showCode && (
                              <code className="rounded-md bg-[#9d5c63]/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#9d5c63]">
                                {g.code}
                              </code>
                            )}
                            <span className="inline-flex items-center gap-1 max-sm:hidden">
                              <Link2 className="h-3 w-3" aria-hidden />/?to=
                              {g.code}
                            </span>
                            <span>&bull; {fmtDate(g.createdAt)}</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <IconBtn
                            title="Salin pesan undangan (WhatsApp)"
                            onClick={() => copyInvite(g)}
                          >
                            <Copy className="h-4 w-4" aria-hidden />
                          </IconBtn>
                          <IconBtn
                            title="Salin link personal"
                            onClick={() => copyLink(g)}
                          >
                            <Link2 className="h-4 w-4" aria-hidden />
                          </IconBtn>
                          <IconBtn
                            title="Edit tamu"
                            onClick={() => openEdit(g)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </IconBtn>
                          <IconBtn
                            title="Hapus tamu"
                            danger
                            onClick={() => setDeleteTarget(g)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </IconBtn>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ── Tab RSVP & Doa ── */}
          <TabsContent value="rsvp" className="mt-5">
            <div className="rounded-[1.75rem] border border-[#9d5c63]/15 bg-white/80 shadow-sm backdrop-blur">
              <div className="border-b border-[#9d5c63]/10 p-4 md:p-5">
                <p className="text-sm text-[#7d4653]">
                  Semua ucapan &amp; konfirmasi yang dikirim tamu lewat
                  undangan tampil di sini dan langsung muncul di website.
                </p>
              </div>
              <div className="guest-scroll max-h-[520px] overflow-y-auto p-3 md:p-4">
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 rounded-2xl" />
                    ))}
                  </div>
                ) : rsvps.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#9d5c63]/10 text-[#9d5c63]">
                      <MessageCircleHeart className="h-6 w-6" aria-hidden />
                    </span>
                    <p className="font-medium text-[#7d4653]">
                      Belum ada RSVP
                    </p>
                    <p className="max-w-xs text-sm text-[#a5767f]">
                      Ucapan tamu yang dikirim dari undangan akan otomatis
                      muncul di sini.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {rsvps.map((r) => {
                      const b = BADGE[r.attendance] ?? BADGE.ragu;
                      return (
                        <li
                          key={r.id}
                          className="rounded-2xl border border-[#9d5c63]/12 bg-white px-4 py-3.5 transition hover:shadow-md hover:shadow-[#9d5c63]/10"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#9d5c63]/12 text-sm font-semibold text-[#9d5c63]">
                              {r.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-[#5e2a33]">
                                {r.name}
                                {r.count > 1 && (
                                  <span className="ml-1.5 text-xs font-normal text-[#a5767f]">
                                    ({r.count} orang)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#a5767f]">
                                {fmtDate(r.createdAt)}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${b.className}`}
                            >
                              {b.label}
                            </span>
                          </div>
                          {r.message && (
                            <p className="mt-2.5 rounded-xl bg-[#fbf3f4] px-3.5 py-2.5 text-sm leading-relaxed text-[#7d4653]">
                              “{r.message}”
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer — nempel di bawah saat konten pendek */}
      <footer className="mt-auto pb-6 pt-2 text-center">
        <p className="text-xs text-[#b58f96]">
          Guest Manager &bull; {WEDDING.couple} &bull; {WEDDING.dateLabel}
        </p>
      </footer>

      {/* ── Dialog Tambah Tamu ── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-3xl border-[#9d5c63]/20 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-script text-3xl text-[#5e2a33]">
              Tambah Tamu
            </DialogTitle>
            <DialogDescription className="text-[#a5767f]">
              Satu nama per baris — bisa tambah banyak tamu sekaligus. Untuk
              kode custom, format:{" "}
              <code className="rounded bg-[#9d5c63]/10 px-1 py-0.5 font-mono text-xs text-[#9d5c63]">
                Nama; kode
              </code>
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={addText}
            onChange={(e) => setAddText(e.target.value)}
            placeholder={"Budi Santoso\nSiti Aminah; siti\nKeluarga Pak Dedi"}
            rows={7}
            className="resize-none rounded-2xl border-[#9d5c63]/30 focus-visible:ring-[#9d5c63]/40"
            aria-label="Daftar tamu"
          />
          <p className="text-xs text-[#a5767f]">
            {addGuests.length > 0
              ? `${addGuests.length} tamu akan ditambahkan.`
              : "Link undangan personal dibuat otomatis dari nama."}
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddOpen(false)}
              className="rounded-full border-[#9d5c63]/30 text-[#9d5c63] hover:bg-[#9d5c63]/10"
            >
              Batal
            </Button>
            <Button
              onClick={submitAdd}
              disabled={saving || addGuests.length === 0}
              className={`gap-2 rounded-full ${ROSE.solid} ${ROSE.hover}`}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Simpan Tamu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog Edit Tamu ── */}
      <Dialog
        open={editTarget !== null}
        onOpenChange={(v) => !v && setEditTarget(null)}
      >
        <DialogContent className="rounded-3xl border-[#9d5c63]/20 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-script text-3xl text-[#5e2a33]">
              Edit Tamu
            </DialogTitle>
            <DialogDescription className="text-[#a5767f]">
              Ubah nama dan/atau kode tamu. Link undangan otomatis mengikuti
              kode baru.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name" className="text-[#5e2a33]">
                Nama Tamu
              </Label>
              <Input
                id="edit-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                maxLength={100}
                className="rounded-xl border-[#9d5c63]/30 focus-visible:ring-[#9d5c63]/40"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-code" className="text-[#5e2a33]">
                Kode (untuk link /?to=...)
              </Label>
              <Input
                id="edit-code"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                maxLength={60}
                className="rounded-xl border-[#9d5c63]/30 font-mono focus-visible:ring-[#9d5c63]/40"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditTarget(null)}
              className="rounded-full border-[#9d5c63]/30 text-[#9d5c63] hover:bg-[#9d5c63]/10"
            >
              Batal
            </Button>
            <Button
              onClick={submitEdit}
              disabled={saving || !formName.trim()}
              className={`gap-2 rounded-full ${ROSE.solid} ${ROSE.hover}`}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog Konfirmasi Hapus ── */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent className="rounded-3xl border-[#9d5c63]/20">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#5e2a33]">
              Hapus tamu ini?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#a5767f]">
              {deleteTarget?.name} (kode: {deleteTarget?.code}) akan dihapus
              permanen. Link undangan yang sudah dibagikan tidak akan berfungsi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full border-[#9d5c63]/30 text-[#9d5c63]">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={submitDelete}
              disabled={saving}
              className="rounded-full bg-red-600 hover:bg-red-700"
            >
              {saving && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Kartu statistik. */
function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "rose" | "red" | "amber" | "plain";
}) {
  const tones: Record<string, string> = {
    rose: "bg-gradient-to-br from-[#a5606a] to-[#8a4e55] text-white shadow-lg shadow-[#9d5c63]/30",
    red: "bg-white/85 text-[#8b5e52] border border-red-200/70",
    amber: "bg-white/85 text-[#a9834b] border border-amber-200/70",
    plain: "bg-white/85 text-[#5e2a33] border border-[#9d5c63]/15",
  };
  const iconTones: Record<string, string> = {
    rose: "text-white/80",
    red: "text-red-400",
    amber: "text-amber-400",
    plain: "text-[#9d5c63]/50",
  };
  return (
    <div
      className={`rounded-2xl p-4 transition hover:shadow-md ${tones[tone]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium opacity-80">{label}</p>
        <Icon className={`h-4.5 w-4.5 shrink-0 ${iconTones[tone]}`} aria-hidden />
      </div>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums md:text-3xl">
        {value}
      </p>
      {sub && <p className="text-[11px] opacity-70">{sub}</p>}
    </div>
  );
}

/** Tombol ikon kecil di baris tamu. */
function IconBtn({
  title,
  onClick,
  danger,
  children,
}: {
  title: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
        danger
          ? "text-red-500 hover:bg-red-50 hover:text-red-600"
          : "text-[#9d5c63] hover:bg-[#9d5c63]/10"
      } active:scale-90`}
    >
      {children}
    </button>
  );
}
