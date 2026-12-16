import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Freezer } from "@/components/Freezer";
import { kolom, kotakError, lembar, tombolKedua, tombolUtama } from "@/components/ui";
import type { Ringkasan } from "@/app/(app)/peta/_komponen/tipe";
import { LABEL_AKSI_AUDIT, subjekAudit } from "@/lib/audit";
import { ambilPengguna } from "@/lib/auth";
import { gabungPerBulan } from "@/lib/dashboard";
import { isiPerBox } from "@/lib/freezer";
import { petaDariJson } from "@/lib/penempatan";
import { bolehAturRak, bolehImport } from "@/lib/peran";
import { ambilRak } from "@/lib/rak";
import { createClient } from "@/lib/supabase/server";
import { GrafikBulan } from "./_dashboard/GrafikBulan";
import { KapasitasPenyakit } from "./_dashboard/KapasitasPenyakit";
import type { StatistikDashboard } from "./_dashboard/tipe";

export const metadata: Metadata = { title: "Dashboard" };

const angka = (n: number) => n.toLocaleString("id-ID");

const formatWaktu = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

function tahunBerjalan() {
  return Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()));
}

function Bagian({ judul, aksi, children }: { judul: string; aksi?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-1 flex min-h-12 flex-wrap items-center justify-between gap-3 border-b-2 border-langit pb-2">
        <h2>{judul}</h2>
        {aksi}
      </div>
      {children}
    </section>
  );
}

async function IsiDashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { tahun: tahunParam } = await searchParams;
  const pengguna = await ambilPengguna();
  const t = Number(Array.isArray(tahunParam) ? tahunParam[0] : tahunParam);
  const tahun = Number.isInteger(t) && t >= 2000 && t <= 2100 ? t : tahunBerjalan();

  const supabase = await createClient();
  const [stat, ringkas, aktivitas, box, terisi, rak] = await Promise.all([
    supabase.rpc("statistik_dashboard", { p_tahun: tahun }),
    supabase.rpc("ringkasan_freezer"),
    supabase.from("v_audit").select("*").order("waktu", { ascending: false }).limit(8),
    supabase.from("box").select("id, shelf, rak, slot, no_box"),
    supabase.rpc("peta_terisi"),
    ambilRak(supabase),
  ]);
  const gagal = stat.error ?? ringkas.error ?? box.error ?? terisi.error;

  if (gagal) {
    return (
      <p role="alert" className={kotakError}>
        Dashboard gagal dimuat: {gagal.message}. Pastikan semua migrasi sudah dijalankan.
      </p>
    );
  }

  const s = stat.data as unknown as StatistikDashboard;
  const r = ringkas.data as unknown as Ringkasan;
  const perluPindah = s.perlu_pindah;
  const fakta: [string, number][] = [
    ["Menunggu konfirmasi", r.menunggu],
    ["Sedang dipinjam", r.dipinjam],
    ["Beku-cair 3× atau lebih", r.beku_cair_3],
    ["Data lama", r.well_lama],
  ];
  const pilihanTahun = [...new Set([tahun, tahunBerjalan(), ...s.tahun_tersedia])].sort((a, b) => b - a);

  return (
    <div className="space-y-10">
      <div className="grid items-center gap-9 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h1 className="judul-halaman">
            {angka(r.tersimpan + r.well_lama)} tabung tersimpan, {angka(r.kapasitas - r.terisi)} well masih kosong
          </h1>
          <p className="mt-4 max-w-md font-medium text-teks">
            {perluPindah > 0
              ? `Ada ${angka(perluPindah)} tabung di rak penyakit lain yang perlu dipindah.`
              : "Semua tabung sudah berada di rak penyakitnya."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {perluPindah > 0 && bolehAturRak(pengguna.peran) ? (
              <Link href="/rak#perlu-dipindah" className={tombolUtama}>
                Lihat tabung yang perlu dipindah
              </Link>
            ) : bolehImport(pengguna.peran) ? (
              <Link href="/input" className={tombolUtama}>
                Input sampel
              </Link>
            ) : (
              <Link href="/peta" className={tombolUtama}>
                Buka peta freezer
              </Link>
            )}
          </div>
          <dl className="mt-8 max-w-md font-medium">
            {fakta.map(([label, n]) => (
              <div key={label} className="flex justify-between gap-4 border-t border-garis-kuat py-2.5">
                <dt>{label}</dt>
                <dd className="font-bold">{angka(n)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Freezer
          rak={rak}
          nama={Object.fromEntries(s.per_penyakit.map((p) => [p.kode, p.nama]))}
          isi={isiPerBox(petaDariJson(terisi.data), box.data ?? [])}
          menyala
        />
      </div>

      <div className={`${lembar} grid gap-x-12 gap-y-10 grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]`}>
        <Bagian judul="Isi rak per penyakit">
          <KapasitasPenyakit penyakit={s.per_penyakit} />
        </Bagian>

        <Bagian
          judul="Aktivitas terbaru"
          aksi={
            <Link href="/audit" className="text-sm text-teks underline underline-offset-4">
              Lihat semua
            </Link>
          }
        >
          {(aktivitas.data ?? []).length === 0 ? (
            <p className="text-sm text-teks-redup">
              Belum ada aktivitas. Mulai dengan{" "}
              <Link href="/import" className="text-teks underline underline-offset-2">
                mengimpor file instalasi
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-garis text-sm">
              {aktivitas.data!.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="min-w-0">
                    <span className="font-semibold text-teks">{LABEL_AKSI_AUDIT[a.aksi] ?? a.aksi}</span>{" "}
                    <span className="text-teks-redup">
                      {subjekAudit(a)}
                    </span>
                    <span className="block truncate text-xs text-teks-redup">{a.nama_pengguna ?? "-"}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-teks-redup">
                    {formatWaktu.format(new Date(a.waktu))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Bagian>

        <div className="xl:col-span-2">
          <Bagian
            judul={`Tabung diterima per bulan, ${tahun}`}
            aksi={
              <Form action="/" className="flex items-center gap-2">
                <label htmlFor="tahun-dashboard" className="sr-only">
                  Tahun
                </label>
                <select
                  id="tahun-dashboard"
                  name="tahun"
                  defaultValue={tahun}
                  className={`${kolom} px-2.5 py-1.5 text-sm`}
                >
                  {pilihanTahun.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button type="submit" className={tombolKedua}>
                  Tampilkan
                </button>
              </Form>
            }
          >
            <div className="pt-5">
              <GrafikBulan data={gabungPerBulan(s.per_bulan)} tahun={tahun} />
            </div>
          </Bagian>
        </div>
      </div>
    </div>
  );
}

export default function HalamanDashboard({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={<div className="h-[640px] animate-pulse rounded-3xl bg-sorot" aria-busy="true" aria-label="Memuat dashboard" />}
    >
      <IsiDashboard searchParams={searchParams} />
    </Suspense>
  );
}
