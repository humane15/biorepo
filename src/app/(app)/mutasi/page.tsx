import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Input & Mutasi" };

export default function HalamanMutasi() {
  return (
    <HalamanSegera
      judul="Input & Mutasi"
      tahap={4}
      isi={[
        "Scan atau ketik beberapa kode sekaligus",
        "Aksi massal: konfirmasi simpan, pinjam, kembalikan, distribusi",
        "Pindah ke well kosong",
      ]}
    />
  );
}
