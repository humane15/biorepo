"use client";

import { useState } from "react";
import { Loader2, PackageOpen } from "lucide-react";
import { tombolKedua } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { BatchImport } from "@/types/database";

const formatWaktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

/** Memilih satu batch import untuk dimasukkan ke daftar. */
export function PilihBatch({ saatPilih, sibuk }: { saatPilih: (waktu: string) => void; sibuk: boolean }) {
  const [batch, setBatch] = useState<BatchImport[] | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buka() {
    if (batch) {
      setBatch(null);
      return;
    }
    setMemuat(true);
    setError(null);
    const { data, error: err } = await createClient().rpc("daftar_batch_import", { p_batas: 10 });
    setMemuat(false);
    if (err) {
      setError("Daftar batch gagal dimuat.");
      return;
    }
    setBatch((data as BatchImport[] | null) ?? []);
  }

  return (
    <div className="relative">
      <button type="button" onClick={buka} disabled={sibuk} className={tombolKedua} aria-expanded={!!batch}>
        {memuat ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PackageOpen className="size-4" aria-hidden />}
        Ambil dari batch import
      </button>
      {error && <p className="mt-2 text-sm text-bahaya">{error}</p>}
      {batch && (
        <div className="absolute left-0 top-full z-20 mt-2 w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-garis-kuat bg-permukaan p-1.5 shadow-2xl">
          {batch.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-teks-redup">Belum ada import.</p>
          ) : (
            <ul>
              {batch.map((b) => (
                <li key={b.waktu}>
                  <button
                    type="button"
                    onClick={() => {
                      setBatch(null);
                      saatPilih(b.waktu);
                    }}
                    className="w-full rounded-lg px-3 py-2.5 text-left hover:bg-sorot"
                  >
                    <span className="block truncate text-sm text-teks">{b.catatan ?? "Import"}</span>
                    <span className="block text-xs text-teks-redup">
                      {formatWaktu.format(new Date(b.waktu))}, {b.jumlah_tabung} tabung
                    </span>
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
