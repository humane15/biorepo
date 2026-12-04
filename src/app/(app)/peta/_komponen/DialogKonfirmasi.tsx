"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { kotakError, tombolKedua, tombolUtama } from "@/components/ui";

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
      onClose={p.saatTutup}
      onCancel={(e) => proses && e.preventDefault()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-garis-kuat bg-grafit p-0 text-es backdrop:bg-black/60"
    >
      <form onSubmit={kirim} className="space-y-5 p-6">
        <h2 className="text-lg font-semibold">{p.judul}</h2>
        <div className="text-sm text-es-redup">{p.isi}</div>

        <div className="space-y-2">
          <label htmlFor="catatan-aksi" className="block text-sm text-es">
            Catatan {p.catatanWajib ? "" : <span className="text-es-samar">(opsional)</span>}
          </label>
          <textarea
            id="catatan-aksi"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            autoFocus
            required={p.catatanWajib}
            className="w-full rounded-lg border border-garis-kuat bg-grafit-turun px-3.5 py-2.5 text-es outline-none placeholder:text-es-samar focus:border-apel"
          />
          <p className="text-xs text-es-samar">{p.petunjukCatatan}</p>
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
            className={p.bahaya ? `${tombolKedua} border-bahaya/50 bg-bahaya/15 text-bahaya hover:bg-bahaya/25` : tombolUtama}
          >
            {proses && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {p.labelTombol}
          </button>
        </div>
      </form>
    </dialog>
  );
}
