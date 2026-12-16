import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { KartuRingkasan } from "@/components/KartuRingkasan";
import { kotakError } from "@/components/ui";
import type { Ringkasan } from "@/app/(app)/peta/_komponen/tipe";
import { LABEL_AKSI_AUDIT } from "@/lib/audit";
import { ambilPengguna } from "@/lib/auth";
import { gabungPerBulan } from "@/lib/dashboard";
import { LABEL_JENIS } from "@/lib/idTabung";
import { createClient } from "@/lib/supabase/server";
import type { JenisTabung } from "@/types/database";
import { GrafikBulan } from "./_dashboard/GrafikBulan";
import { GrafikPenyakit } from "./_dashboard/GrafikPenyakit";
import { KapasitasPenyakit } from "./_dashboard/KapasitasPenyakit";
import type { StatistikDashboard } from "./_dashboard/tipe";

export const metadata: Metadata = { title: "Dashboard" };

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

function Panel({ judul, aksi, children }: { judul: string; aksi?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-garis p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-teks">{judul}</h2>
        {aksi}
      </div>
      {children}
    </section>
  );
}

async function IsiDashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { tahun: tahunParam } = await searchParams;
  await ambilPengguna();
  const t = Number(Array.isArray(tahunParam) ? tahunParam[0] : tahunParam);
  const tahun = Number.isInteger(t) && t >= 2000 && t <= 2100 ? t : tahunBerjalan();

  const supabase = await createClient();
  const [stat, ringkas, aktivitas] = await Promise.all([
    supabase.rpc("statistik_dashboard", { p_tahun: tahun }),
    supabase.rpc("ringkasan_freezer"),
    supabase.from("v_audit").select("*").order("waktu", { ascending: false }).limit(10),
  ]);

  if (stat.error || ringkas.error) {
    return (
      <p role="alert" className={kotakError}>
        Dashboard gagal dimuat: {(stat.error ?? ringkas.error)?.message}. Pastikan semua migrasi sudah dijalankan.
      </p>
    );
  }

  const s = stat.data as unknown as StatistikDashboard;
  const r = ringkas.data as unknown as Ringkasan;
  const pilihanTahun = [...new Set([tahun, tahunBerjalan(), ...s.tahun_tersedia])].sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      <KartuRingkasan data={r} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel judul="Tabung di freezer per penyakit">
          <GrafikPenyakit data={s.per_penyakit} />
        </Panel>

        <Panel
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
                className="rounded-lg border border-garis-kuat bg-permukaan px-2.5 py-1.5 text-sm text-teks outline-none focus:border-accent"
              >
                {pilihanTahun.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-lg border border-garis-kuat px-2.5 py-1.5 text-sm text-teks-redup hover:text-teks"
              >
                Tampilkan
              </button>
            </Form>
          }
        >
          <GrafikBulan data={gabungPerBulan(s.per_bulan)} tahun={tahun} />
        </Panel>

        <Panel judul="Kapasitas rak per penyakit">
          <KapasitasPenyakit penyakit={s.per_penyakit} perluPindah={s.perlu_pindah} />
        </Panel>

        <Panel
          judul="Aktivitas terbaru"
          aksi={
            <Link href="/audit" className="text-sm text-teks-redup underline-offset-2 hover:text-teks hover:underline">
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
                    <span className="text-teks">{LABEL_AKSI_AUDIT[a.aksi] ?? a.aksi}</span>{" "}
                    <span className="text-teks-redup">
                      {a.no_sampel
                        ? `${a.no_sampel}/${a.tahun} ${LABEL_JENIS[a.jenis as JenisTabung] ?? ""}`
                        : `data lama ${a.kode_lama ?? ""}`}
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
        </Panel>
      </div>
    </div>
  );
}

export default function HalamanDashboard({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Dashboard</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiDashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
