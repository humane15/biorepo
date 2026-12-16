import Link from "next/link";
import { Printer } from "lucide-react";
import { ambilPengguna } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { BatchImport } from "@/types/database";
import { tautanLabel } from "./HasilImport";

const formatWaktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

/** Import sebelumnya, untuk mencetak ulang label. */
export async function BatchTerakhir() {
  await ambilPengguna();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("daftar_batch_import", { p_batas: 8 });

  if (error) {
    return (
      <p className="text-sm text-teks-redup">
        Riwayat import belum bisa dimuat. Pastikan migrasi Tahap 2 sudah dijalankan.
      </p>
    );
  }

  const batch = (data as BatchImport[] | null) ?? [];
  if (batch.length === 0) {
    return <p className="text-sm text-teks-redup">Belum ada import. Unggah file pertama di atas.</p>;
  }

  return (
    <ul className="divide-y divide-garis border-y border-garis">
      {batch.map((b) => (
        <li key={b.waktu} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-teks">{b.catatan ?? "Import"}</p>
            <p className="text-xs text-teks-redup">
              {formatWaktu.format(new Date(b.waktu))}, {b.jumlah_sampel} sampel, {b.jumlah_tabung} tabung
            </p>
          </div>
          <Link
            href={tautanLabel(b.waktu)}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-teks-redup hover:bg-sorot hover:text-teks"
          >
            <Printer className="size-4" aria-hidden />
            Cetak ulang label
          </Link>
        </li>
      ))}
    </ul>
  );
}
