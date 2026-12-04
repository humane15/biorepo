import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Laporan" };

export default function HalamanLaporan() {
  return (
    <HalamanSegera
      judul="Laporan"
      tahap={5}
      isi={[
        "Filter tahun, triwulan, dan penyakit",
        "Ekspor Excel dengan format file kiriman instalasi + kode lokasi dan status",
      ]}
    />
  );
}
