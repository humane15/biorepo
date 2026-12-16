"use client";

import { useRef, useState, type DragEvent } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";

export function UnggahFile({
  saatPilih,
  memuat,
}: {
  saatPilih: (file: File) => void;
  memuat: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [diatas, setDiatas] = useState(false);

  const lepas = (e: DragEvent) => {
    e.preventDefault();
    setDiatas(false);
    const file = e.dataTransfer.files?.[0];
    if (file && !memuat) saatPilih(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDiatas(true);
      }}
      onDragLeave={() => setDiatas(false)}
      onDrop={lepas}
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center transition-colors ${
        diatas ? "border-accent bg-accent-soft" : "border-garis-kuat"
      }`}
    >
      {memuat ? (
        <Loader2 className="size-8 animate-spin text-teks-redup" aria-hidden />
      ) : (
        <FileSpreadsheet className="size-8 text-teks-redup" aria-hidden />
      )}
      <p className="mt-4 font-medium text-teks">
        {memuat ? "Membaca file…" : "Tarik file Excel kiriman instalasi ke sini"}
      </p>
      <p className="mt-1 text-sm text-teks-redup">
        Format .xlsx atau .xls. File hanya dibaca di komputer ini sampai Anda menyimpan.
      </p>
      <button
        type="button"
        disabled={memuat}
        onClick={() => input.current?.click()}
        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-garis-kuat px-4 py-2.5 text-sm font-medium text-teks hover:bg-sorot disabled:opacity-50"
      >
        Pilih file
      </button>
      <input
        ref={input}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) saatPilih(file);
        }}
      />
    </div>
  );
}
