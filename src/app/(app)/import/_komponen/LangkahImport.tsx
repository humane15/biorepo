import { Check } from "lucide-react";

const LANGKAH = ["Unggah file", "Periksa pratinjau", "Selesai"];

/** Penunjuk langkah import. Langkah memang berurutan, jadi diberi nomor. */
export function LangkahImport({ aktif }: { aktif: 0 | 1 | 2 }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      {LANGKAH.map((label, i) => {
        const selesai = i < aktif;
        const sekarang = i === aktif;
        return (
          <li
            key={label}
            aria-current={sekarang ? "step" : undefined}
            className={`flex items-center gap-2 ${sekarang ? "font-semibold text-teks" : "text-teks-redup"}`}
          >
            <span
              className={`flex size-6 items-center justify-center rounded-full border text-xs ${
                sekarang
                  ? "border-2 border-merah font-bold text-teks"
                  : selesai
                    ? "border-langit-tua bg-langit-tua text-awan"
                    : "border-garis-kuat"
              }`}
            >
              {selesai ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
