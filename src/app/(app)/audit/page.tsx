import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { kotakError, tombolKedua, tombolUtama } from "@/components/ui";
import {
  bacaFilterAudit,
  BARIS_PER_HALAMAN,
  LABEL_AKSI_AUDIT,
  rentangTanggal,
  urlAudit,
  type FilterAudit,
} from "@/lib/audit";
import { ambilPengguna } from "@/lib/auth";
import { LABEL_JENIS } from "@/lib/idTabung";
import { createClient } from "@/lib/supabase/server";
import type { JenisTabung } from "@/types/database";

export const metadata: Metadata = { title: "Audit Trail" };

const formatWaktu = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});
const angka = (n: number) => n.toLocaleString("id-ID");

const gayaKolom =
  "w-full rounded-lg border border-garis-kuat bg-permukaan px-3 py-2 text-sm text-teks outline-none focus:border-accent";

function FormFilter({ f, pengguna }: { f: FilterAudit; pengguna: { id: string; nama: string }[] }) {
  return (
    <Form action="/audit" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
      <label className="text-sm text-teks-redup">
        Dari tanggal
        <input type="date" name="dari" defaultValue={f.dari ?? ""} className={`${gayaKolom} mt-1`} />
      </label>
      <label className="text-sm text-teks-redup">
        Sampai tanggal
        <input type="date" name="sampai" defaultValue={f.sampai ?? ""} className={`${gayaKolom} mt-1`} />
      </label>
      <label className="text-sm text-teks-redup">
        Aksi
        <select name="aksi" defaultValue={f.aksi ?? ""} className={`${gayaKolom} mt-1`}>
          <option value="">Semua aksi</option>
          {Object.entries(LABEL_AKSI_AUDIT).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-teks-redup">
        Pengguna
        <select name="pengguna" defaultValue={f.pengguna ?? ""} className={`${gayaKolom} mt-1`}>
          <option value="">Semua pengguna</option>
          {pengguna.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-teks-redup">
        Nomor sampel
        <input name="nomor" defaultValue={f.nomor ?? ""} placeholder="misal 1116" className={`${gayaKolom} mt-1`} />
      </label>
      <div className="flex items-end gap-2">
        <button type="submit" className={tombolUtama}>
          Terapkan
        </button>
        <Link href="/audit" className={tombolKedua}>
          Atur ulang
        </Link>
      </div>
    </Form>
  );
}

async function IsiAudit({ searchParams }: { searchParams: PageProps<"/audit">["searchParams"] }) {
  const f = bacaFilterAudit(await searchParams);
  await ambilPengguna();
  const supabase = await createClient();

  const { mulai, akhir } = rentangTanggal(f.dari, f.sampai);
  const awal = (f.halaman - 1) * BARIS_PER_HALAMAN;
  let q = supabase
    .from("v_audit")
    .select("*", { count: "exact" })
    .order("waktu", { ascending: false })
    .order("id", { ascending: false })
    .range(awal, awal + BARIS_PER_HALAMAN - 1);
  if (mulai) q = q.gte("waktu", mulai);
  if (akhir) q = q.lt("waktu", akhir);
  if (f.aksi) q = q.eq("aksi", f.aksi);
  if (f.pengguna) q = q.eq("user_id", f.pengguna);
  if (f.nomor) q = q.eq("no_sampel", f.nomor);

  const [riwayat, pengguna] = await Promise.all([q, supabase.from("profil").select("id, nama").order("nama")]);

  if (riwayat.error) {
    return (
      <p role="alert" className={kotakError}>
        Audit trail gagal dimuat: {riwayat.error.message}. Pastikan migrasi Tahap 4 sudah dijalankan.
      </p>
    );
  }

  const baris = riwayat.data ?? [];
  const total = riwayat.count ?? 0;
  const jumlahHalaman = Math.max(1, Math.ceil(total / BARIS_PER_HALAMAN));
  const adaFilter = f.dari || f.sampai || f.aksi || f.pengguna || f.nomor;

  return (
    <div className="space-y-6">
      <FormFilter f={f} pengguna={pengguna.data ?? []} />

      {baris.length === 0 ? (
        <p className="rounded-xl border border-dashed border-garis-kuat px-5 py-10 text-center text-teks-redup">
          {adaFilter
            ? "Tidak ada riwayat yang cocok dengan filter ini. Longgarkan filter atau atur ulang."
            : "Belum ada riwayat. Setiap import dan aksi tabung akan tercatat di sini."}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-garis">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="text-teks-redup">
                <tr className="border-b border-garis">
                  <th className="px-4 py-2.5 font-normal">Waktu (WIB)</th>
                  <th className="px-4 py-2.5 font-normal">Aksi</th>
                  <th className="px-4 py-2.5 font-normal">Sampel</th>
                  <th className="px-4 py-2.5 font-normal">Lokasi sekarang</th>
                  <th className="px-4 py-2.5 font-normal">Pengguna</th>
                  <th className="px-4 py-2.5 font-normal">Catatan</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((r) => (
                  <tr key={r.id} className="border-b border-garis align-top last:border-0">
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-teks-redup">
                      {formatWaktu.format(new Date(r.waktu))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-teks">{LABEL_AKSI_AUDIT[r.aksi] ?? r.aksi}</td>
                    <td className="px-4 py-2.5 text-teks">
                      {r.no_sampel ? (
                        <>
                          {r.no_sampel}/{r.tahun}{" "}
                          <span className="text-teks-redup">{LABEL_JENIS[r.jenis as JenisTabung] ?? r.jenis}</span>
                        </>
                      ) : (
                        <span className="text-teks-redup">Data lama {r.kode_lama ?? ""}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-teks-redup">{r.kode_lokasi ?? "-"}</td>
                    <td className="px-4 py-2.5 text-teks-redup">{r.nama_pengguna ?? "-"}</td>
                    <td className="max-w-xs px-4 py-2.5 text-teks-redup">{r.catatan ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Halaman">
            <p className="text-teks-redup">
              Menampilkan {angka(awal + 1)}–{angka(awal + baris.length)} dari {angka(total)}
            </p>
            <div className="flex gap-2">
              {f.halaman > 1 ? (
                <Link href={urlAudit(f, f.halaman - 1)} className={tombolKedua}>
                  Sebelumnya
                </Link>
              ) : null}
              {f.halaman < jumlahHalaman ? (
                <Link href={urlAudit(f, f.halaman + 1)} className={tombolKedua}>
                  Berikutnya
                </Link>
              ) : null}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

export default function HalamanAudit({ searchParams }: PageProps<"/audit">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Audit trail</h1>
        <p className="mt-2 max-w-2xl text-teks-redup">
          Riwayat setiap import, aksi tabung, dan pengosongan well lama. Riwayat ini tidak bisa diubah
          atau dihapus.
        </p>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-sorot" />}>
        <IsiAudit searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
