import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Audit Trail" };

export default function HalamanAudit() {
  return (
    <HalamanSegera
      judul="Audit Trail"
      tahap={4}
      isi={[
        "Riwayat semua mutasi (hanya baca)",
        "Filter tanggal, aksi, pengguna, dan nomor sampel",
      ]}
    />
  );
}
