"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import JsBarcode from "jsbarcode";
import { Printer } from "lucide-react";
import { tombolKedua, tombolUtama } from "@/components/ui";
import { formatIdTabung, labelTabung } from "@/lib/idTabung";
import { bagiLembar, LABEL_A4, LABEL_PER_LEMBAR } from "@/lib/label";
import type { TabungBatch } from "@/types/database";

function Barcode({ nilai }: { nilai: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    JsBarcode(ref.current, nilai, {
      format: "CODE128",
      displayValue: false,
      margin: 0,
      height: 40,
      width: 1,
      background: "#ffffff",
      lineColor: "#000000",
    });
  }, [nilai]);
  // Lebar dan tinggi diatur CSS (mm); viewBox dari JsBarcode membuat garis terskala rapi.
  return (
    <svg
      ref={ref}
      preserveAspectRatio="none"
      style={{ width: "100%", height: "6.5mm", display: "block" }}
      aria-hidden
    />
  );
}

function Label({ t }: { t: TabungBatch }) {
  const id = formatIdTabung(t);
  return (
    <div style={{ padding: "1.3mm 2mm", height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontFamily: "var(--font-plex-mono), monospace", fontWeight: 600, fontSize: "9.5pt" }}>
          {t.kode_lokasi}
        </span>
        <span style={{ fontSize: "6.5pt" }}>{labelTabung(t)}</span>
      </div>
      <div style={{ fontSize: "7pt", marginTop: "0.3mm", whiteSpace: "nowrap", overflow: "hidden" }}>
        No. {t.no_sampel}/{t.tahun}
      </div>
      <div style={{ marginTop: "auto" }}>
        <Barcode nilai={id} />
        <div
          style={{
            fontFamily: "var(--font-plex-mono), monospace",
            fontSize: "5.5pt",
            textAlign: "center",
            marginTop: "0.3mm",
          }}
        >
          {id}
        </div>
      </div>
    </div>
  );
}

export function LembarLabel({ tabung, kembali }: { tabung: TabungBatch[]; kembali: string }) {
  const [mulai, setMulai] = useState(1);
  const lembar = bagiLembar(tabung, mulai);
  const { kolom, baris, lebarMm, tinggiMm, margin, jarak } = LABEL_A4;

  return (
    <>
      <div className="hanya-layar mx-auto mb-6 flex max-w-[210mm] flex-wrap items-end justify-between gap-4 px-4 pt-6">
        <div>
          <h1 className="text-xl font-semibold text-teks">Label tabung</h1>
          <p className="mt-1 text-sm text-teks-redup">
            {tabung.length} label di {lembar.length} lembar A4 ({kolom} × {baris}, {lebarMm} × {tinggiMm} mm).
            Saat mencetak, pilih ukuran kertas A4, skala 100%, tanpa margin.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-teks-redup">
            Mulai dari label ke-
            <input
              type="number"
              min={1}
              max={LABEL_PER_LEMBAR}
              value={mulai}
              onChange={(e) => setMulai(Math.min(Math.max(Number(e.target.value) || 1, 1), LABEL_PER_LEMBAR))}
              className="mt-1 block w-24 rounded-xl border-2 border-garis-kuat bg-permukaan px-3 py-2 text-teks outline-none focus:border-merah"
            />
          </label>
          <Link href={kembali} className={tombolKedua}>
            Kembali
          </Link>
          <button type="button" onClick={() => window.print()} className={tombolUtama}>
            <Printer className="size-4" aria-hidden />
            Cetak
          </button>
        </div>
      </div>

      {lembar.map((isi, i) => (
        <div key={i} className="lembar-a4">
          <div
            style={{
              position: "absolute",
              top: `${margin.atasMm}mm`,
              left: `${margin.kiriMm}mm`,
              display: "grid",
              gridTemplateColumns: `repeat(${kolom}, ${lebarMm}mm)`,
              gridAutoRows: `${tinggiMm}mm`,
              columnGap: `${jarak.kolomMm}mm`,
              rowGap: `${jarak.barisMm}mm`,
            }}
          >
            {isi.map((t, j) => (
              <div key={t?.id ?? `kosong-${j}`} className="label-stiker">
                {t && <Label t={t} />}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
