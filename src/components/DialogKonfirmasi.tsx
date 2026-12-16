"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { kotakError, tombolBahaya, tombolKedua, tombolUtama } from "@/components/ui";

type Props = {
  judul: string;
  isi: ReactNode;
  labelTombol: string;
  petunjukCatatan: string;
  catatanWajib: boolean;
  bahaya?: boolean;
  /** Mengembalikan pesan error, atau null bila berhasil. */
  saatKonfirmasi: (catatan: string) => Promise<string | null>;
  saatTutup: () => void;
};

/** Dialog konfirmasi dengan kolom catatan, memakai elemen <dialog> bawaan browser. */
export function DialogKonfirmasi(p: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [catatan, setCatatan] = useState("");
  const [proses, setProses] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Next menyembunyikan halaman lama tanpa melepasnya. Dialog modal yang masih terbuka di sana
  // membuat seluruh aplikasi tidak bisa diklik, jadi tutup saat halamannya disembunyikan.
  useLayoutEffect(() => {
    const d = ref.current;
    return () => d?.close();
  }, []);

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    if (p.catatanWajib && !catatan.trim()) {
      setError("Catatan wajib diisi untuk aksi ini.");
      return;
    }
    setProses(true);
    setError(null);
    const gagal = await p.saatKonfirmasi(catatan.trim());
    setProses(false);
    if (gagal) setError(gagal);
  };

  return (
    <dialog
      ref={ref}
      // Strict Mode menutup lalu langsung membuka lagi; itu bukan penutupan oleh pengguna.
      onClose={() => !ref.current?.open && p.saatTutup()}
      onCancel={(e) => proses && e.preventDefault()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-garis-kuat bg-permukaan p-0 text-teks backdrop:bg-navy/60"
    >
      <form onSubmit={kirim} className="space-y-5 p-6">
        <h2 className="text-lg font-semibold">{p.judul}</h2>
        <div className="text-sm text-teks-redup">{p.isi}</div>

        <div className="space-y-2">
          <label htmlFor="catatan-aksi" className="block text-sm text-teks">
            Catatan {p.catatanWajib ? "" : <span className="text-teks-redup">(opsional)</span>}
          </label>
          <textarea
            id="catatan-aksi"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            autoFocus
            required={p.catatanWajib}
            className="w-full rounded-lg border border-garis-kuat bg-permukaan px-3.5 py-2.5 text-teks outline-none placeholder:text-teks-redup focus:border-accent"
          />
          <p className="text-xs text-teks-redup">{p.petunjukCatatan}</p>
        </div>

        {error && (
          <p role="alert" className={kotakError}>
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => ref.current?.close()} disabled={proses} className={tombolKedua}>
            Batal
          </button>
          <button
            type="submit"
            disabled={proses}
            className={p.bahaya ? tombolBahaya : tombolUtama}
          >
            {proses && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {p.labelTombol}
          </button>
        </div>
      </form>
    </dialog>
  );
}
