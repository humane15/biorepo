import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Peta Freezer C2" };

export default function HalamanPeta() {
  return (
    <HalamanSegera
      judul="Peta Freezer C2"
      tahap={3}
      isi={[
        "Kartu ringkasan: total tersimpan, kapasitas terisi, dipinjam, beku-cair ≥3x",
        "Pilih shelf, rak, slot, box dan grid 9x9 well",
        "Detail well dan aksi sesuai status",
      ]}
    />
  );
}
