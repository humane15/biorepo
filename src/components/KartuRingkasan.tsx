import type { Ringkasan } from "@/app/(app)/peta/_komponen/tipe";

const angka = (n: number) => n.toLocaleString("id-ID");

function Kartu({
  label,
  nilai,
  keterangan,
  peringatan = false,
}: {
  label: string;
  nilai: string;
  keterangan?: string;
  peringatan?: boolean;
}) {
  return (
    // Kartu biasa berlatar Cornflower (teks Navy penuh). Kartu peringatan berlatar putih,
    // karena merah bahaya di atas Cornflower kontrasnya kurang dari 4,5:1.
    <div className={`px-5 py-4 ${peringatan ? "bg-permukaan" : "permukaan-main"}`}>
      <p className={`text-sm ${peringatan ? "text-teks-redup" : "text-teks"}`}>{label}</p>
      <p
        className={`mt-1 text-3xl font-semibold tabular-nums tracking-tight ${
          peringatan ? "text-bahaya" : "text-teks"
        }`}
      >
        {nilai}
      </p>
      {keterangan && (
        <p className={`mt-1 text-xs ${peringatan ? "text-teks-redup" : "text-teks"}`}>{keterangan}</p>
      )}
    </div>
  );
}

export function KartuRingkasan({ data }: { data: Ringkasan | null }) {
  if (!data) {
    return <div className="h-[118px] animate-pulse rounded-xl bg-sorot" aria-label="Memuat ringkasan" />;
  }
  const persen = data.kapasitas > 0 ? (data.terisi / data.kapasitas) * 100 : 0;

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-garis bg-garis lg:grid-cols-4">
      <Kartu
        label="Total tersimpan"
        nilai={angka(data.tersimpan + data.well_lama)}
        keterangan={`termasuk ${angka(data.well_lama)} data lama; ${angka(data.menunggu)} menunggu konfirmasi`}
      />
      <Kartu
        label="Kapasitas terisi"
        nilai={`${persen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}
        keterangan={`${angka(data.terisi)} dari ${angka(data.kapasitas)} well`}
      />
      <Kartu label="Dipinjam" nilai={angka(data.dipinjam)} />
      <Kartu
        label="Beku-cair 3× atau lebih"
        nilai={angka(data.beku_cair_3)}
        keterangan="tabung yang masih di freezer"
        peringatan={data.beku_cair_3 > 0}
      />
    </div>
  );
}
