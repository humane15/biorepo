"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, MoveRight } from "lucide-react";
import { kotakError, tombolKedua } from "@/components/ui";
import {
  aksiTersedia,
  catatanWajib,
  HASIL_AKSI,
  LABEL_AKSI,
  pesanErrorAksi,
  PETUNJUK_CATATAN,
  type AksiPetugas,
} from "@/lib/aksi";
import { labelTabung } from "@/lib/idTabung";
import { formatKodeLokasi } from "@/lib/lokasi";
import { petaDariJson, type PetaTerisi } from "@/lib/penempatan";
import {
  bacaPilihan,
  STATUS_DI_FREEZER,
  susunIsiBox,
  urlPeta,
  type PilihanPeta,
  type SelWell,
  type TabungDiWell,
  type WellLamaDiWell,
} from "@/lib/peta";
import { labelRak, rakMilik } from "@/lib/rak";
import { createClient } from "@/lib/supabase/client";
import { DialogKonfirmasi } from "@/components/DialogKonfirmasi";
import { GridBox } from "./GridBox";
import { KartuRingkasan } from "@/components/KartuRingkasan";
import { PanelDetail } from "./PanelDetail";
import { PanelStruktur } from "./PanelStruktur";
import { kunciBox, type PropsPeta, type Ringkasan } from "./tipe";

type Dialog =
  | { jenis: "aksi"; aksi: AksiPetugas; tabung: TabungDiWell }
  | { jenis: "pindah"; tabung: TabungDiWell; boxId: number; well: number; kode: string }
  | { jenis: "kosongkan"; wellLama: WellLamaDiWell; kode: string };

type Pindah = { tabung: TabungDiWell; asal: string };

const KOLOM_TABUNG =
  "id, no_sampel, tahun, penyakit, jenis, urutan, status, beku_cair, hasil, subtipe, bulan_terima, kode_lokasi, well, penyakit_kode, perlu_pindah, sampel_id, sumber, dibuat_oleh, dibuat_pada";

export function PetaFreezer({ penyakit, rak, boxes, peran, idSaya }: PropsPeta) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const pilihan = bacaPilihan(params);

  const idBox = useMemo(
    () => new Map(boxes.map((b) => [kunciBox(b.shelf, b.rak, b.slot, b.no_box), b.id])),
    [boxes],
  );
  const freezer = boxes[0]?.freezer ?? "C2";
  const boxId = idBox.get(kunciBox(pilihan.shelf, pilihan.rak, pilihan.slot, pilihan.box)) ?? null;

  const [versi, setVersi] = useState(0);
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null);
  const [terisi, setTerisi] = useState<PetaTerisi>(new Map());
  const [isi, setIsi] = useState<{ boxId: number; sel: SelWell[] } | null>(null);
  const [errorMuat, setErrorMuat] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [pindahState, setPindahState] = useState<Pindah | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  // Ringkasan dan jumlah terisi per box: dimuat saat awal dan setelah setiap aksi.
  useEffect(() => {
    let batal = false;
    (async () => {
      const supabase = createClient();
      const [r, t] = await Promise.all([supabase.rpc("ringkasan_freezer"), supabase.rpc("peta_terisi")]);
      if (batal) return;
      if (r.error || t.error) {
        setErrorMuat(pesanErrorAksi((r.error ?? t.error)?.message));
        return;
      }
      setRingkasan(r.data as unknown as Ringkasan);
      setTerisi(petaDariJson(t.data));
    })();
    return () => {
      batal = true;
    };
  }, [versi]);

  // Isi box yang sedang dibuka.
  useEffect(() => {
    if (boxId === null) return;
    let batal = false;
    (async () => {
      const supabase = createClient();
      const [t, w] = await Promise.all([
        supabase
          .from("v_tabung")
          .select(KOLOM_TABUNG)
          .eq("shelf", pilihan.shelf)
          .eq("rak", pilihan.rak)
          .eq("slot", pilihan.slot)
          .eq("no_box", pilihan.box)
          .in("status", STATUS_DI_FREEZER),
        supabase.from("well_lama").select("id, well, kode_lama").eq("box_id", boxId).is("dikosongkan_at", null),
      ]);
      if (batal) return;
      if (t.error || w.error) {
        setErrorMuat(pesanErrorAksi((t.error ?? w.error)?.message));
        return;
      }
      setErrorMuat(null);
      setIsi({ boxId, sel: susunIsiBox(t.data as TabungDiWell[], w.data ?? []) });
    })();
    return () => {
      batal = true;
    };
  }, [boxId, versi, pilihan.shelf, pilihan.rak, pilihan.slot, pilihan.box]);

  const selBox = isi && isi.boxId === boxId ? isi.sel : null;
  const selDipilih = selBox && pilihan.well ? selBox[pilihan.well - 1] : null;
  const kode = (well: number | null) =>
    well
      ? formatKodeLokasi({ freezer, shelf: pilihan.shelf, rak: pilihan.rak, slot: pilihan.slot, no_box: pilihan.box, well })
      : null;

  // ?pindah=1 (dari halaman Mutasi Tabung): langsung mode pindah untuk tabung di well terpilih.
  const pindahDariUrl: Pindah | null =
    !pindahState &&
    params.get("pindah") === "1" &&
    selDipilih?.tabung &&
    aksiTersedia(selDipilih.tabung.status, peran).includes("PINDAH")
      ? { tabung: selDipilih.tabung, asal: selDipilih.tabung.kode_lokasi ?? "" }
      : null;
  const pindah = pindahState ?? pindahDariUrl;
  const setPindah = setPindahState;
  const rakBoleh = pindah ? rakMilik(rak, pindah.tabung.penyakit_kode) : null;
  const diRakBoleh = (daftar: { shelf: number; rak: number }[]) =>
    daftar.some((r) => r.shelf === pilihan.shelf && r.rak === pilihan.rak);

  const pilih = (ubah: Partial<PilihanPeta>) => {
    // Pertahankan mode pindah dari URL saat berpindah box (URL baru tidak membawa ?pindah).
    if (pindahDariUrl) setPindahState(pindahDariUrl);
    const baru = { ...pilihan, well: null, ...ubah };
    router.replace(urlPeta(baru), { scroll: false });
  };

  const batalPindah = () => {
    setPindahState(null);
    if (params.get("pindah")) router.replace(urlPeta(pilihan), { scroll: false });
  };

  const klikWell = (well: number) => {
    if (pindah && boxId !== null) {
      setDialog({ jenis: "pindah", tabung: pindah.tabung, boxId, well, kode: kode(well)! });
      return;
    }
    setPesan(null);
    pilih({ well });
  };

  const selesai = (teks: string) => {
    setDialog(null);
    setPesan(teks);
    setVersi((v) => v + 1);
  };

  async function jalankan(d: Dialog, catatan: string): Promise<string | null> {
    const supabase = createClient();
    try {
      if (d.jenis === "aksi") {
        const { error } = await supabase.rpc("aksi_tabung", {
          p_ids: [d.tabung.id],
          p_aksi: d.aksi,
          p_catatan: catatan || null,
        });
        if (error) {
          setVersi((v) => v + 1);
          return pesanErrorAksi(error.message);
        }
        selesai(`${HASIL_AKSI[d.aksi]}: ${d.tabung.no_sampel} ${labelTabung(d.tabung)} (${d.tabung.kode_lokasi}).`);
        return null;
      }
      if (d.jenis === "pindah") {
        const { error } = await supabase.rpc("pindah_tabung", {
          p_id: d.tabung.id,
          p_box_id: d.boxId,
          p_well: d.well,
          p_catatan: catatan,
        });
        if (error) return pesanErrorAksi(error.message);
        setPindah(null);
        selesai(`Dipindahkan: ${d.tabung.no_sampel} ${labelTabung(d.tabung)} dari ${d.tabung.kode_lokasi} ke ${d.kode}. Pindahkan juga tabung fisiknya.`);
        pilih({ well: d.well });
        return null;
      }
      const { error } = await supabase.rpc("kosongkan_well_lama", { p_id: d.wellLama.id, p_catatan: catatan });
      if (error) return pesanErrorAksi(error.message);
      selesai(`Well ${d.kode} ditandai kosong.`);
      return null;
    } catch (e) {
      return pesanErrorAksi(e instanceof Error ? e.message : undefined);
    }
  }

  const judulBox = `Shelf ${pilihan.shelf} / Rak ${pilihan.rak} / Slot ${pilihan.slot} / Box ${pilihan.box}`;

  return (
    <div className="space-y-6">
      <KartuRingkasan data={ringkasan} />

      {errorMuat && (
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {errorMuat}
        </p>
      )}

      {pindah && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm">
          <p className="flex items-center gap-2 text-teks">
            <MoveRight className="size-4 text-teks" aria-hidden />
            <span>
              Pindah {pindah.tabung.no_sampel} {labelTabung(pindah.tabung)} dari{" "}
              <span className="font-mono">{pindah.asal}</span>.{" "}
              {rakBoleh?.length ? `Pilih well kosong di ${labelRak(rakBoleh)}.` : "Penyakit ini belum punya rak. Hubungi admin."}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {rakBoleh && rakBoleh.length > 0 && !diRakBoleh(rakBoleh) && (
              <button
                type="button"
                onClick={() => pilih({ shelf: rakBoleh[0].shelf, rak: rakBoleh[0].rak, slot: 1, box: 1 })}
                className={tombolKedua}
              >
                Buka rak tujuan
              </button>
            )}
            <button type="button" onClick={batalPindah} className={tombolKedua}>
              Batal pindah
            </button>
          </div>
        </div>
      )}

      {pesan && !pindah && (
        <p role="status" className="flex items-start gap-2 text-sm text-teks">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
          {pesan}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_19rem]">
        <PanelStruktur
          pilihan={pilihan}
          penyakit={penyakit}
          rak={rak}
          ringkasan={ringkasan}
          terisi={terisi}
          idBox={idBox}
          rakBoleh={rakBoleh}
          saatPilih={pilih}
        />
        <GridBox
          key={`${pathname}-${boxId}`}
          judul={judulBox}
          sel={selBox}
          dipilih={pindah ? null : pilihan.well}
          modePindah={
            pindah
              ? {
                  wellAsal: pindah.asal === kode(pindah.tabung.well) ? pindah.tabung.well : null,
                  rakBoleh: diRakBoleh(rakBoleh ?? []),
                }
              : null
          }
          saatPilih={klikWell}
        />
        <div className="lg:col-span-2 xl:col-span-1">
          <PanelDetail
            kode={kode(pilihan.well)}
            sel={selDipilih}
            peran={peran}
            idSaya={idSaya}
            lokasiSeharusnya={
              selDipilih?.tabung && rakMilik(rak, selDipilih.tabung.penyakit_kode).length > 0
                ? labelRak(rakMilik(rak, selDipilih.tabung.penyakit_kode))
                : null
            }
            saatAksi={(aksi, tabung) => {
              setPesan(null);
              if (aksi === "PINDAH") {
                setPindah({ tabung, asal: tabung.kode_lokasi ?? "" });
                // Tabung salah rak: langsung buka rak yang benar, karena rak ini tidak boleh dipilih.
                const tujuan = rakMilik(rak, tabung.penyakit_kode);
                if (tujuan.length > 0 && !diRakBoleh(tujuan)) {
                  pilih({ shelf: tujuan[0].shelf, rak: tujuan[0].rak, slot: 1, box: 1 });
                }
                return;
              }
              setDialog({ jenis: "aksi", aksi, tabung });
            }}
            saatKosongkan={(w) => setDialog({ jenis: "kosongkan", wellLama: w, kode: kode(w.well)! })}
          />
        </div>
      </div>

      {dialog && (
        <DialogKonfirmasi
          key={dialog.jenis + (dialog.jenis === "kosongkan" ? dialog.wellLama.id : dialog.tabung.id)}
          judul={
            dialog.jenis === "aksi"
              ? `${LABEL_AKSI[dialog.aksi]} tabung?`
              : dialog.jenis === "pindah"
                ? "Pindahkan tabung?"
                : "Kosongkan well lama?"
          }
          isi={
            dialog.jenis === "kosongkan" ? (
              <>
                Well <span className="font-mono text-teks">{dialog.kode}</span> (kode lama{" "}
                {dialog.wellLama.kode_lama ?? "-"}) akan ditandai kosong dan bisa dipakai tabung baru.
              </>
            ) : dialog.jenis === "pindah" ? (
              <>
                {dialog.tabung.no_sampel} {labelTabung(dialog.tabung)} dari{" "}
                <span className="font-mono text-teks">{dialog.tabung.kode_lokasi}</span> ke{" "}
                <span className="font-mono text-teks">{dialog.kode}</span>.
              </>
            ) : (
              <>
                Sampel {dialog.tabung.no_sampel}/{dialog.tabung.tahun} {labelTabung(dialog.tabung)} di{" "}
                <span className="font-mono text-teks">{dialog.tabung.kode_lokasi}</span>.
                {dialog.aksi === "PINJAM" && " Jumlah beku-cair akan bertambah satu."}
                {dialog.aksi === "MUSNAH" && " Tindakan ini tidak bisa dibatalkan."}
              </>
            )
          }
          labelTombol={
            dialog.jenis === "aksi" ? LABEL_AKSI[dialog.aksi] : dialog.jenis === "pindah" ? "Pindah" : "Kosongkan"
          }
          petunjukCatatan={
            dialog.jenis === "aksi"
              ? PETUNJUK_CATATAN[dialog.aksi]
              : dialog.jenis === "pindah"
                ? PETUNJUK_CATATAN.PINDAH
                : "Alasan, misalnya tabung lama sudah dibuang."
          }
          catatanWajib={dialog.jenis === "aksi" ? catatanWajib(dialog.aksi) : true}
          bahaya={(dialog.jenis === "aksi" && dialog.aksi === "MUSNAH") || dialog.jenis === "kosongkan"}
          saatKonfirmasi={(catatan) => jalankan(dialog, catatan)}
          saatTutup={() => setDialog(null)}
        />
      )}
    </div>
  );
}
