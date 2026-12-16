/** Logika murni form Input Manual: memeriksa posisi, menyarankan well, dan menyusun data simpan. */
import { normalisasiNomor } from "@/lib/excel/parser";
import { LABEL_JENIS } from "@/lib/idTabung";
import { formatKodeLokasi, parseKodeLokasi, STRUKTUR } from "@/lib/lokasi";
import { tempatkan, urutkanBox, type BoxPenempatan, type PetaTerisi, type Posisi } from "@/lib/penempatan";
import { labelRak, rakMilik, type RakPenyakit } from "@/lib/rak";
import type { JenisTabung } from "@/types/database";

/** Isian awal untuk kolom jenis pemeriksaan; petugas boleh mengubahnya. */
export const PEMERIKSAAN_BAWAAN: Record<string, string> = {
  ILI: "PCR IS",
  HPV: "PCR HPV",
  MAL: "PCR MALARIA",
  TB: "PCR TB",
  PER: "PCR PERTUSIS",
  DIF: "PCR DIFTERI",
  FIL: "PCR FILARIA",
  KUL: "KULTUR BAKTERI",
};

export type BarisTabung = {
  /** Kunci React; tidak disimpan. */
  kunci: string;
  /** Diisi hanya untuk tabung yang sudah ada (koreksi). */
  id: string | null;
  jenis: JenisTabung;
  posisi: string;
  /** Kode lokasi well data lama asal tabung ini, boleh kosong. */
  dari: string;
  /** Posisi masih saran aplikasi, belum diubah petugas. */
  otomatis: boolean;
};

export type FormInput = {
  tahun: number;
  no_sampel: string;
  penyakit_kode: string;
  bulan_terima: string;
  jenis_pemeriksaan: string;
  hasil: string;
  subtipe: string;
  tabung: BarisTabung[];
};

/** box_id → well → kode lama */
export type PetaWellLama = Map<number, Map<number, string>>;

export type Konteks = {
  boxes: BoxPenempatan[];
  rak: RakPenyakit[];
  /** Semua well terisi, termasuk data lama. */
  terisi: PetaTerisi;
  wellLama: PetaWellLama;
  /** Keadaan sampel sebelum dikoreksi; null untuk input baru. */
  asal: { penyakit_kode: string; posisi: Set<string>; dari: Set<string> } | null;
};

/** Mengubah keluaran fungsi peta_well_lama(). */
export function wellLamaDariJson(json: unknown): PetaWellLama {
  const peta: PetaWellLama = new Map();
  if (!json || typeof json !== "object") return peta;
  for (const [boxId, wells] of Object.entries(json as Record<string, Record<string, string | null>>)) {
    peta.set(Number(boxId), new Map(Object.entries(wells).map(([w, kode]) => [Number(w), kode ?? "-"])));
  }
  return peta;
}

function cariPosisi(kode: string, boxes: BoxPenempatan[]): (Posisi & { box: BoxPenempatan }) | null {
  const l = parseKodeLokasi(kode);
  if (!l) return null;
  const box = boxes.find(
    (b) =>
      b.freezer === l.freezer && b.shelf === l.shelf && b.rak === l.rak && b.slot === l.slot && b.no_box === l.no_box,
  );
  return box ? { box, box_id: box.id, well: l.well, kode_lokasi: formatKodeLokasi(l) } : null;
}

export type StatusPosisi = "belum_diisi" | "kosong" | "lama" | "terisi" | "rak_salah" | "dobel" | "tidak_valid";
export type HasilPosisi = { status: StatusPosisi; teks: string; boleh: boolean; posisi: Posisi | null };

/** @param lain posisi yang dipakai baris lain di form yang sama */
export function periksaPosisi(kode: string, penyakitKode: string, lain: string[], k: Konteks): HasilPosisi {
  const tolak = (status: StatusPosisi, teks: string): HasilPosisi => ({ status, teks, boleh: false, posisi: null });
  if (!kode.trim()) return tolak("belum_diisi", "Isi posisi");
  const p = cariPosisi(kode, k.boxes);
  if (!p) return tolak("tidak_valid", "Kode tidak valid, contoh C23111-05");
  if (lain.some((x) => x.trim().toUpperCase() === p.kode_lokasi)) return tolak("dobel", "Dipakai baris lain");

  const posisi: Posisi = { box_id: p.box_id, well: p.well, kode_lokasi: p.kode_lokasi };
  const posisiAsal = k.asal?.posisi.has(p.kode_lokasi) ?? false;
  if (posisiAsal && k.asal?.penyakit_kode === penyakitKode) {
    return { status: "kosong", teks: "Posisi sekarang", boleh: true, posisi };
  }

  const milik = rakMilik(k.rak, penyakitKode);
  if (!milik.some((r) => r.shelf === p.box.shelf && r.rak === p.box.rak)) {
    return tolak("rak_salah", `Bukan rak ${penyakitKode} (${labelRak(milik)})`);
  }
  const kodeLama = k.wellLama.get(p.box_id)?.get(p.well);
  if (kodeLama) return { status: "lama", teks: `Data lama ${kodeLama}, akan diganti`, boleh: true, posisi };
  if (k.terisi.get(p.box_id)?.has(p.well) && !posisiAsal) return tolak("terisi", "Sudah terisi");
  return { status: "kosong", teks: "Kosong", boleh: true, posisi };
}

/** Kolom "Dari well lama": opsional, tetapi bila diisi harus well yang masih berisi data lama. */
export function periksaDari(kode: string, k: Konteks): { boleh: boolean; teks: string; posisi: Posisi | null } {
  if (!kode.trim()) return { boleh: true, teks: "", posisi: null };
  const p = cariPosisi(kode, k.boxes);
  if (!p) return { boleh: false, teks: "Kode tidak valid, contoh C21111-05", posisi: null };
  const posisi: Posisi = { box_id: p.box_id, well: p.well, kode_lokasi: p.kode_lokasi };
  if (k.asal?.dari.has(p.kode_lokasi)) return { boleh: true, teks: "Sudah dikosongkan", posisi };
  const kodeLama = k.wellLama.get(p.box_id)?.get(p.well);
  if (!kodeLama) return { boleh: false, teks: "Tidak ada data lama di well ini", posisi: null };
  return { boleh: true, teks: `Data lama ${kodeLama}, akan dikosongkan`, posisi };
}

/**
 * Well kosong berdampingan di rak penyakit, atau null bila tidak ada.
 * Dengan `setelah`, pencarian dimulai sesudah posisi itu: petugas yang mencatat isi satu box
 * berurutan tidak terlempar ke celah di box lain.
 */
export function sarankanPosisi(
  jumlah: number,
  penyakitKode: string,
  k: Konteks,
  setelah: string | null,
  hindari: string[] = [],
): string[] | null {
  const terisi: PetaTerisi = new Map([...k.terisi].map(([id, w]) => [id, new Set(w)]));
  const tandai = (boxId: number, well: number) => {
    if (!terisi.has(boxId)) terisi.set(boxId, new Set());
    terisi.get(boxId)!.add(well);
  };
  for (const kode of hindari) {
    const p = cariPosisi(kode, k.boxes);
    if (p) tandai(p.box_id, p.well);
  }
  const cari = (peta: PetaTerisi) =>
    tempatkan([{ kunci: "x", penyakit_kode: penyakitKode, jumlahTabung: jumlah }], k.boxes, k.rak, peta)
      .posisi.get("x")
      ?.map((p) => p.kode_lokasi) ?? null;

  const akhir = setelah ? cariPosisi(setelah, k.boxes) : null;
  if (akhir) {
    const lewat: PetaTerisi = new Map([...terisi].map(([id, w]) => [id, new Set(w)]));
    for (const b of urutkanBox(k.boxes)) {
      const sampai = b.id === akhir.box_id ? akhir.well : STRUKTUR.well;
      const isi = lewat.get(b.id) ?? new Set<number>();
      for (let w = 1; w <= sampai; w++) isi.add(w);
      lewat.set(b.id, isi);
      if (b.id === akhir.box_id) break;
    }
    const hasil = cari(lewat);
    if (hasil) return hasil;
  }
  return cari(terisi);
}

type WellPayload = { box_id: number; well: number };
/** Bentuk p_sampel untuk input_sampel_manual dan ubah_sampel_manual. */
export type PayloadInput = {
  no_sampel: string;
  penyakit_kode: string;
  jenis_pemeriksaan: string | null;
  bulan_terima: string | null;
  hasil: string | null;
  subtipe: string | null;
  tabung: (WellPayload & { id: string | null; jenis: JenisTabung; dari: WellPayload | null })[];
};

const teks = (v: string) => v.trim() || null;

export function susunPayload(
  form: FormInput,
  k: Konteks,
): { ok: true; data: PayloadInput } | { ok: false; pesan: string } {
  const tolak = (pesan: string) => ({ ok: false as const, pesan });
  if (!Number.isInteger(form.tahun) || form.tahun < 2000 || form.tahun > 2100) {
    return tolak("Tahun harus antara 2000 dan 2100.");
  }
  if (!form.penyakit_kode) return tolak("Pilih penyakit.");
  const { nomor } = normalisasiNomor(form.no_sampel.replace(/\s+/g, " "));
  if (!nomor) return tolak("Nomor sampel wajib diisi.");
  if (form.tabung.length === 0) return tolak("Tambahkan minimal satu tabung.");

  const tabung: PayloadInput["tabung"] = [];
  const asalDipakai = new Set<string>();
  for (const [i, b] of form.tabung.entries()) {
    const sebutan = `tabung ${i + 1} (${LABEL_JENIS[b.jenis]})`;
    const lain = form.tabung.filter((x) => x !== b).map((x) => x.posisi);
    const p = periksaPosisi(b.posisi, form.penyakit_kode, lain, k);
    if (!p.boleh || !p.posisi) return tolak(`Posisi ${sebutan}: ${p.teks}.`);
    const d = periksaDari(b.dari, k);
    if (!d.boleh) return tolak(`Dari well lama ${sebutan}: ${d.teks}.`);
    if (d.posisi) {
      if (asalDipakai.has(d.posisi.kode_lokasi)) return tolak("Dua tabung memakai well lama yang sama.");
      asalDipakai.add(d.posisi.kode_lokasi);
    }
    tabung.push({
      id: b.id,
      jenis: b.jenis,
      box_id: p.posisi.box_id,
      well: p.posisi.well,
      dari: d.posisi && { box_id: d.posisi.box_id, well: d.posisi.well },
    });
  }

  return {
    ok: true,
    data: {
      no_sampel: nomor,
      penyakit_kode: form.penyakit_kode,
      jenis_pemeriksaan: teks(form.jenis_pemeriksaan),
      bulan_terima: teks(form.bulan_terima),
      hasil: teks(form.hasil),
      subtipe: teks(form.subtipe),
      tabung,
    },
  };
}

/** Mengisi posisi semua baris `otomatis` dengan well berdampingan; baris yang diketik petugas tetap. */
export function isiOtomatis(
  tabung: BarisTabung[],
  penyakitKode: string,
  k: Konteks,
  setelah: string | null,
): BarisTabung[] {
  const jumlah = tabung.filter((b) => b.otomatis).length;
  if (jumlah === 0) return tabung;
  const ketikan = tabung.filter((b) => !b.otomatis).map((b) => b.posisi);
  const saran = penyakitKode ? sarankanPosisi(jumlah, penyakitKode, k, setelah, ketikan) : null;
  let i = 0;
  return tabung.map((b) => (b.otomatis ? { ...b, posisi: saran?.[i++] ?? "" } : b));
}

type SampelTersimpan = {
  no_sampel: string;
  tahun: number;
  penyakit_kode: string;
  bulan_terima: string | null;
  jenis_pemeriksaan: string | null;
  hasil: string | null;
  subtipe: string | null;
};

/**
 * Menyusun isian form dari sampel yang sudah tersimpan.
 * @param tautan well data lama yang pernah dikosongkan oleh tabung sampel ini. Yang di posisi
 * tabung sekarang berarti diganti di tempat; yang di posisi lain berarti tabung berasal dari sana.
 */
export function formKoreksi(
  sampel: SampelTersimpan,
  tabung: { id: string; jenis: JenisTabung; kode_lokasi: string | null }[],
  tautan: { tabung_id: string; kode_lokasi: string }[],
): { awal: FormInput; asal: NonNullable<Konteks["asal"]> } {
  return {
    awal: {
      tahun: sampel.tahun,
      no_sampel: sampel.no_sampel,
      penyakit_kode: sampel.penyakit_kode,
      bulan_terima: sampel.bulan_terima ?? "",
      jenis_pemeriksaan: sampel.jenis_pemeriksaan ?? "",
      hasil: sampel.hasil ?? "",
      subtipe: sampel.subtipe ?? "",
      tabung: tabung.map((t) => ({
        kunci: t.id,
        id: t.id,
        jenis: t.jenis,
        posisi: t.kode_lokasi ?? "",
        dari: tautan.find((w) => w.tabung_id === t.id && w.kode_lokasi !== t.kode_lokasi)?.kode_lokasi ?? "",
        otomatis: false,
      })),
    },
    asal: {
      penyakit_kode: sampel.penyakit_kode,
      posisi: new Set(tabung.flatMap((t) => t.kode_lokasi ?? [])),
      dari: new Set(tautan.map((w) => w.kode_lokasi)),
    },
  };
}
