import type { Metadata } from "next";
import { HalamanSegera } from "@/components/HalamanSegera";

export const metadata: Metadata = { title: "Dashboard" };

export default function HalamanDashboard() {
  return (
    <HalamanSegera
      judul="Dashboard"
      tahap={5}
      isi={[
        "Jumlah tabung per penyakit dan per bulan",
        "Kapasitas tiap shelf",
        "Aktivitas terbaru",
      ]}
    />
  );
}
