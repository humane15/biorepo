/**
 * Logo SIGAP-BIO: box mini 3x3 well dengan satu well menyala,
 * motif yang sama dengan grid 9x9 di peta freezer.
 */
export function Logo({ ukuran = "normal" }: { ukuran?: "normal" | "besar" }) {
  const besar = ukuran === "besar";
  const titik = besar ? "size-2" : "size-1.5";

  return (
    <span className="inline-flex items-center gap-3">
      <span
        aria-hidden
        className={`grid grid-cols-3 ${
          besar ? "gap-1" : "gap-[3px]"
        }`}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`${titik} rounded-full ${
              i === 5 ? "bg-merah" : i < 5 ? "bg-awan" : "bg-awan/40"
            }`}
          />
        ))}
      </span>
      <span
        className={`font-bold tracking-tight text-awan [font-stretch:118%] ${besar ? "text-2xl" : "text-xl"}`}
      >
        SIGAP-BIO
      </span>
    </span>
  );
}
