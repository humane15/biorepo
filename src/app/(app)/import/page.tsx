import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Import Sampel" };

export default function HalamanImport() {
  return (
    <HalamanSegera
      judul="Import Sampel"
      tahap={2}
      isi={[
        "Unggah file Excel kiriman instalasi, pilih sheet dan tahun",
        "Pratinjau jumlah sampel, tabung, error, dan duplikat",
        "Penempatan otomatis dan cetak label barcode",
      ]}
    />
  );
}
