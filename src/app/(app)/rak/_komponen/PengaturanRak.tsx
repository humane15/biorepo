"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { kotakError } from "@/components/ui";
import { pesanErrorAksi } from "@/lib/aksi";
import type { Posisi } from "@/lib/penempatan";
import { saranPindah } from "@/lib/rak";
import { GridRak } from "./GridRak";
import { muatRak, type DataRak } from "./muatRak";
import { PerluDipindah } from "./PerluDipindah";

const teksError = (e: unknown) =>
  pesanErrorAksi(typeof e === "object" && e && "message" in e ? String(e.message) : undefined);

export function PengaturanRak() {
  const [keadaan, setKeadaan] = useState<{ data: DataRak; saran: Map<string, Posisi> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [halaman, setHalaman] = useState(1);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let batal = false;
    muatRak(halaman).then(
      (data) => {
        if (batal) return;
        setError(null);
        setHalaman(data.halaman);
        setKeadaan((lama) => ({
          data,
          // Tabung yang sedang dipinjam tidak bisa dipindah, jadi tidak memakai jatah well.
          saran: saranPindah(
            data.pindah.filter((t) => t.status !== "DIPINJAM"),
            data.boxes,
            data.rak,
            data.terisi,
            lama?.saran,
          ),
        }));
      },
      (e) => !batal && setError(teksError(e)),
    );
    return () => {
      batal = true;
    };
  }, [halaman, versi]);

  const muatUlang = () => setVersi((v) => v + 1);

  return (
    <div className="space-y-10">
      {error && (
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Data rak gagal dimuat. {error}
        </p>
      )}
      {keadaan ? (
        <>
          <GridRak isi={keadaan.data.isi} penyakit={keadaan.data.penyakit} saatBerubah={muatUlang} />
          <PerluDipindah
            data={keadaan.data}
            saran={keadaan.saran}
            saatBerubah={muatUlang}
            saatHalaman={setHalaman}
          />
        </>
      ) : (
        !error && <div className="h-96 animate-pulse rounded-xl bg-sorot" aria-busy="true" aria-label="Memuat rak" />
      )}
    </div>
  );
}
