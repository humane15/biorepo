import { Suspense } from "react";
import { ambilPengguna } from "@/lib/auth";
import { DaftarMenu } from "./DaftarMenu";

async function MenuSesuaiPeran() {
  const pengguna = await ambilPengguna();
  return <DaftarMenu peran={pengguna.peran} />;
}

/** Menu sesuai peran. Selama sesi dibaca, tampil menu yang dimiliki semua peran. */
export function MenuPeran() {
  return (
    <Suspense fallback={<DaftarMenu peran="viewer" />}>
      <MenuSesuaiPeran />
    </Suspense>
  );
}
