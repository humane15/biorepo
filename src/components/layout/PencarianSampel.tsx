"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ScanLine, Search } from "lucide-react";
import { LABEL_STATUS } from "@/lib/aksi";
import { labelTabung } from "@/lib/idTabung";
import { parseKodeLokasi } from "@/lib/lokasi";
import { kenaliPencarian } from "@/lib/pencarian";
import { STATUS_DI_FREEZER, urlDariLokasi } from "@/lib/peta";
import { createClient } from "@/lib/supabase/client";
import type { JenisTabung, StatusTabung } from "@/types/database";

type Hasil = {
  id: string;
  no_sampel: string;
  tahun: number;
  jenis: JenisTabung;
  urutan: number;
  status: StatusTabung;
  penyakit: string;
  kode_lokasi: string | null;
};

/**
 * Pencarian di header: nomor sampel, kode lokasi, atau scan barcode label.
 * Barcode scanner bekerja seperti keyboard (mengetik lalu Enter).
 */
export function PencarianSampel() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const kotak = useRef<HTMLDivElement>(null);
  const [teks, setTeks] = useState("");
  const [proses, setProses] = useState(false);
  const [hasil, setHasil] = useState<Hasil[] | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  // Tombol "/" memfokuskan pencarian (kecuali sedang mengetik di kolom lain).
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || el.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    const klikLuar = (e: MouseEvent) => {
      if (!kotak.current?.contains(e.target as Node)) {
        setHasil(null);
        setPesan(null);
      }
    };
    window.addEventListener("keydown", tekan);
    window.addEventListener("mousedown", klikLuar);
    return () => {
      window.removeEventListener("keydown", tekan);
      window.removeEventListener("mousedown", klikLuar);
    };
  }, []);

  const buka = (kodeLokasi: string) => {
    const lokasi = parseKodeLokasi(kodeLokasi);
    if (!lokasi) return;
    router.push(urlDariLokasi(lokasi));
    setTeks("");
    setHasil(null);
    setPesan(null);
    input.current?.focus(); // siap untuk scan berikutnya
  };

  async function cari(e: FormEvent) {
    e.preventDefault();
    const p = kenaliPencarian(teks);
    setHasil(null);
    setPesan(null);
    if (p.jenis === "kosong") return;
    if (p.jenis === "lokasi") {
      buka(teks);
      return;
    }

    setProses(true);
    try {
      const supabase = createClient();
      let q = supabase
        .from("v_tabung")
        .select("id, no_sampel, tahun, jenis, urutan, status, penyakit, kode_lokasi")
        .order("tahun", { ascending: false })
        .order("kode_lokasi")
        .limit(30);
      q =
        p.jenis === "idTabung"
          ? q.eq("tahun", p.id.tahun).eq("no_sampel", p.id.no_sampel).eq("jenis", p.id.jenis).eq("urutan", p.id.urutan)
          : q.eq("no_sampel", p.nomor);
      const { data, error } = await q;
      if (error) throw error;

      const semua = (data ?? []) as Hasil[];
      if (semua.length === 0) {
        setPesan(`Tidak ada tabung dengan ${p.jenis === "idTabung" ? "ID" : "nomor sampel"} "${teks.trim()}".`);
        return;
      }
      const aktif = semua.filter((h) => STATUS_DI_FREEZER.includes(h.status) && h.kode_lokasi);
      const satuBox = new Set(aktif.map((h) => h.kode_lokasi!.slice(0, 6))).size === 1;
      // Langsung buka bila semua tabung yang masih di freezer ada di satu box
      // (tabung satu sampel memang diletakkan berdampingan).
      if (aktif.length > 0 && satuBox && aktif.length === semua.length) {
        buka(aktif[0].kode_lokasi!);
        return;
      }
      setHasil(semua);
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setPesan(/fetch|network/i.test(m) ? "Tidak dapat terhubung ke server." : "Pencarian gagal. Coba lagi.");
    } finally {
      setProses(false);
    }
  }

  return (
    <div ref={kotak} className="relative w-full max-w-md">
      <form onSubmit={cari} role="search">
        <label htmlFor="cari-sampel" className="sr-only">
          Cari nomor sampel, kode lokasi, atau scan barcode
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teks-redup" aria-hidden />
        <input
          ref={input}
          id="cari-sampel"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setHasil(null);
              setPesan(null);
            }
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder="Cari nomor sampel, kode lokasi, atau scan barcode"
          className="w-full rounded-lg border border-garis-kuat bg-permukaan py-2 pl-9 pr-9 text-sm text-teks outline-none placeholder:text-teks-redup focus:border-accent"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-teks-redup" aria-hidden>
          {proses ? <Loader2 className="size-4 animate-spin" /> : <ScanLine className="size-4" />}
        </span>
      </form>

      {(hasil || pesan) && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-xl border border-garis-kuat bg-permukaan p-1.5 shadow-2xl">
          {pesan && <p className="px-3 py-2.5 text-sm text-teks-redup">{pesan}</p>}
          {hasil && (
            <ul>
              {hasil.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    disabled={!h.kode_lokasi}
                    onClick={() => h.kode_lokasi && buka(h.kode_lokasi)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-sorot disabled:opacity-50"
                  >
                    <span>
                      <span className="text-teks">
                        {h.no_sampel}/{h.tahun} {labelTabung(h)}
                      </span>
                      <span className="block text-xs text-teks-redup">
                        {h.penyakit}, {LABEL_STATUS[h.status]}
                      </span>
                    </span>
                    <span className="font-mono text-teks-redup">{h.kode_lokasi ?? "-"}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
