import { Suspense } from "react";
import { ambilPengguna } from "@/lib/auth";
import { DaftarMenu, MenuTanpaAlamat } from "./DaftarMenu";

async function MenuSesuaiPeran() {
  const pengguna = await ambilPengguna();
  return <DaftarMenu peran={pengguna.peran} />;
}

/**
 * Menu sesuai peran. Selama sesi dibaca, tampil menu yang dimiliki semua peran.
 * Halaman beralamat dinamis (/input/[id]) belum tahu alamatnya saat build, jadi menu
 * sementara itu juga butuh cadangan.
 */
export function MenuPeran() {
  const menuSementara = (
    <Suspense fallback={<MenuTanpaAlamat peran="viewer" />}>
      <DaftarMenu peran="viewer" />
    </Suspense>
  );
  return (
    <Suspense fallback={menuSementara}>
      <MenuSesuaiPeran />
    </Suspense>
  );
}
