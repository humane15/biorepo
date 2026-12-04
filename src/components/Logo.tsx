import { Dna } from "lucide-react";

export function Logo({ ukuran = "normal" }: { ukuran?: "normal" | "besar" }) {
  const besar = ukuran === "besar";
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex items-center justify-center rounded-lg bg-aksen text-white ${
          besar ? "size-11" : "size-9"
        }`}
      >
        <Dna className={besar ? "size-6" : "size-5"} aria-hidden />
      </span>
      <span className={`font-bold tracking-tight ${besar ? "text-2xl" : "text-xl"}`}>
        SIGAP-BIO
      </span>
    </div>
  );
}
