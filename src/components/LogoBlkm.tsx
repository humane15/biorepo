import Image from "next/image";
import logo from "@/assets/logo-blkm.png";

/**
 * Logo resmi Kemenkes Labkesmas Banda Aceh (sumber: docs/BLKM Aceh Warna.png).
 * Warna asli dipertahankan; latarnya transparan dan terbaca di latar putih dan Navy (di atas Cornflower beri latar putih).
 */
export function LogoBlkm({ className = "h-8 w-auto", prioritas = false }: { className?: string; prioritas?: boolean }) {
  return (
    <Image
      src={logo}
      alt="Kemenkes Labkesmas Banda Aceh"
      // self-start + object-contain: tidak ikut ditarik lebar oleh induk flex, proporsi tetap.
      className={`${className} self-start object-contain object-left`}
      priority={prioritas}
      sizes="320px"
    />
  );
}
