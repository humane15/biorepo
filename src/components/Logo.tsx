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
        className={`grid grid-cols-3 rounded-md border border-garis-kuat ${
          besar ? "gap-1 p-1.5" : "gap-[3px] p-1"
        }`}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`${titik} rounded-full ${
              i === 5 ? "bg-accent" : i < 5 ? "bg-teks" : "bg-garis-kuat"
            }`}
          />
        ))}
      </span>
      <span
        className={`font-semibold tracking-tight text-teks ${besar ? "text-2xl" : "text-lg"}`}
      >
        SIGAP-BIO
      </span>
    </span>
  );
}
