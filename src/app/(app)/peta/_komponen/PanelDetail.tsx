"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { tombolBahaya, tombolKedua, tombolUtama } from "@/components/ui";
import { aksiTersedia, LABEL_AKSI, LABEL_STATUS, type AksiPetugas } from "@/lib/aksi";
import { formatIdTabung, labelTabung } from "@/lib/idTabung";
import { bolehKoreksi } from "@/lib/koreksi";
import { perluPeringatan, type SelWell, type TabungDiWell, type WellLamaDiWell } from "@/lib/peta";
import type { Peran } from "@/types/database";

type Props = {
  kode: string | null;
  sel: SelWell | null;
  peran: Peran;
  idSaya: string;
  /** Rak milik penyakit tabung ini, untuk petunjuk bila tabung salah rak. */
  lokasiSeharusnya: string | null;
  saatAksi: (aksi: AksiPetugas, tabung: TabungDiWell) => void;
  saatKosongkan: (w: WellLamaDiWell) => void;
};

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-teks-redup">{label}</dt>
      <dd className="text-right text-teks">{children}</dd>
    </div>
  );
}

const AKSI_UTAMA: AksiPetugas[] = ["SIMPAN", "PINJAM", "KEMBALI"];

export function PanelDetail({ kode, sel, peran, idSaya, lokasiSeharusnya, saatAksi, saatKosongkan }: Props) {
  if (!sel || !kode) {
    return (
      <div className="rounded-xl border border-dashed border-garis-kuat p-5 text-sm text-teks-redup">
        Pilih well untuk melihat isinya. Anda juga bisa mencari nomor sampel atau scan barcode label di
        kotak pencarian atas.
      </div>
    );
  }

  const judul = (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-mono text-lg font-medium text-teks">{kode}</h2>
      <span className="text-sm text-teks-redup">Well {String(sel.well).padStart(2, "0")}</span>
    </div>
  );

  if (sel.tabung) {
    const t = sel.tabung;
    const aksi = aksiTersedia(t.status, peran);
    const peringatan = perluPeringatan(t.beku_cair);
    return (
      <div className="space-y-4 rounded-xl border border-garis p-5">
        {judul}
        <dl className="divide-y divide-garis text-sm">
          <Baris label="Nomor sampel">
            {t.no_sampel}/{t.tahun}
          </Baris>
          <Baris label="ID tabung">
            <span className="font-mono">{formatIdTabung(t)}</span>
          </Baris>
          <Baris label="Penyakit">{t.penyakit}</Baris>
          <Baris label="Jenis">{labelTabung(t)}</Baris>
          <Baris label="Hasil">
            {t.hasil ?? "-"}
            {t.subtipe && <span className="block text-teks-redup">{t.subtipe}</span>}
          </Baris>
          {t.bulan_terima && <Baris label="Diterima">{`${t.bulan_terima} ${t.tahun}`}</Baris>}
          <Baris label="Status">{LABEL_STATUS[t.status]}</Baris>
          <Baris label="Beku-cair">
            <span className={peringatan ? "font-semibold text-bahaya" : ""}>{t.beku_cair}×</span>
          </Baris>
        </dl>

        {t.perlu_pindah && (
          <p className="flex items-start gap-2 rounded-lg bg-bahaya/10 px-3 py-2.5 text-sm text-bahaya">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Rak ini bukan untuk {t.penyakit}.{" "}
              {lokasiSeharusnya ? `Pindahkan ke ${lokasiSeharusnya}.` : "Penyakit ini belum punya rak. Hubungi admin."}
            </span>
          </p>
        )}

        {peringatan && (
          <p className="flex items-start gap-2 rounded-lg bg-bahaya/10 px-3 py-2.5 text-sm text-bahaya">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Sudah {t.beku_cair} kali beku-cair. Pertimbangkan kualitas sampel sebelum dipinjam lagi.
          </p>
        )}

        {aksi.length > 0 ? (
          <div className="grid gap-2">
            {aksi.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => saatAksi(a, t)}
                className={
                  AKSI_UTAMA.includes(a)
                    ? tombolUtama
                    : a === "MUSNAH"
                      ? tombolBahaya
                      : tombolKedua
                }
              >
                {LABEL_AKSI[a]}
              </button>
            ))}
          </div>
        ) : (
          peran === "viewer" && <p className="text-sm text-teks-redup">Akun Anda hanya bisa melihat data.</p>
        )}

        {bolehKoreksi(t, { id: idSaya, peran }, new Date()) && (
          <Link
            href={`/input/${t.sampel_id}`}
            className="inline-block text-sm text-teks underline underline-offset-2"
          >
            Koreksi data
          </Link>
        )}
      </div>
    );
  }

  if (sel.wellLama) {
    const w = sel.wellLama;
    return (
      <div className="space-y-4 rounded-xl border border-garis p-5">
        {judul}
        <dl className="divide-y divide-garis text-sm">
          <Baris label="Status">Tersimpan (data lama)</Baris>
          <Baris label="Kode lama">
            <span className="font-mono">{w.kode_lama ?? "-"}</span>
          </Baris>
        </dl>
        <p className="text-sm text-teks-redup">
          Tabung ini dicatat sebelum SIGAP-BIO dipakai. Detail sampelnya ada di catatan manual.
        </p>
        {peran === "admin" && (
          <button type="button" onClick={() => saatKosongkan(w)} className={tombolKedua}>
            Kosongkan well
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-garis p-5">
      {judul}
      <p className="text-sm text-teks-redup">Well ini kosong.</p>
    </div>
  );
}
