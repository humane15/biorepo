"use client";

import { useRef, useState, type DragEvent } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { tombolKedua } from "@/components/ui";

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
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
        diatas ? "border-merah bg-merah/10" : "border-garis-kuat"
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
        className={`${tombolKedua} mt-6`}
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
