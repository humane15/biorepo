import type { ReactNode } from "react";
import { lembar } from "@/components/ui";

/** Kerangka halaman: judul di atas Sky Blue, isinya di satu lembar putih. */
export function Halaman({
  judul,
  keterangan,
  lebar = "",
  children,
}: {
  judul: string;
  keterangan?: ReactNode;
  /** Kelas lebar maksimum, misalnya "max-w-4xl". */
  lebar?: string;
  children: ReactNode;
}) {
  return (
    <div className={lebar}>
      <h1 className="judul-halaman">{judul}</h1>
      {keterangan && <p className="mt-3 max-w-2xl font-medium text-teks">{keterangan}</p>}
      <div className={`${lembar} mt-7 space-y-10`}>{children}</div>
    </div>
  );
}
