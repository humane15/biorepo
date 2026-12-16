import { formatKodeLokasi } from "@/lib/lokasi";

type Props = {
  /** Jumlah well yang sudah terisi, diisi berurutan dari well 1. */
  terisi: number;
  className?: string;
};

/**
 * Ilustrasi satu box 9x9. Well yang terisi berwarna navy,
 * well berikutnya (yang akan diisi penempatan otomatis) menyala.
 */
export function GridWell({ terisi, className = "" }: Props) {
  const berikutnya = terisi + 1;
  const kode = formatKodeLokasi({
    freezer: "C2",
    shelf: 1,
    rak: 1,
    slot: 1,
    no_box: 3,
    well: berikutnya,
  });

  return (
    <figure className={className}>
      <div
        aria-hidden
        className="grid aspect-square grid-cols-9 gap-[6%] rounded-2xl border border-garis-kuat p-[6%]"
      >
        {Array.from({ length: 81 }, (_, i) => {
          const well = i + 1;
          const gaya =
            well === berikutnya
              ? "well-menyala bg-accent"
              : well <= terisi
                ? "bg-teks"
                : "border border-garis-kuat";
          return <span key={well} className={`aspect-square rounded-full ${gaya}`} />;
        })}
      </div>
      <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm text-teks">
        <span>Well berikutnya</span>
        <span className="font-mono text-base font-semibold text-teks">{kode}</span>
      </figcaption>
    </figure>
  );
}
