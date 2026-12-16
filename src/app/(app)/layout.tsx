import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import {
  AvatarHeader,
  InfoPengguna,
  InfoPenggunaMemuat,
} from "@/components/layout/InfoPengguna";
import { MenuPeran } from "@/components/layout/MenuPeran";
import { Sidebar } from "@/components/layout/Sidebar";

export default function LayoutAplikasi({ children }: LayoutProps<"/">) {
  // Bagian yang membaca sesi dibungkus Suspense supaya kerangka halaman tampil lebih dulu.
  const infoPengguna = (
    <Suspense fallback={<InfoPenggunaMemuat />}>
      <InfoPengguna />
    </Suspense>
  );

  return (
    <div className="flex min-h-screen">
      <Sidebar menu={<MenuPeran />} bawah={infoPengguna} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          menu={<MenuPeran />}
          menuBawah={infoPengguna}
          kanan={
            <Suspense fallback={<span className="size-9 rounded-full bg-sorot" />}>
              <AvatarHeader />
            </Suspense>
          }
        />
        <main className="flex-1 px-4 pt-2 pb-10 sm:px-6 lg:pl-5">{children}</main>
      </div>
    </div>
  );
}
