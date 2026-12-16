import {
  ClipboardList,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Map,
  ScanLine,
  SquarePen,
  Users,
  type LucideIcon,
} from "lucide-react";
import { bolehImport, bolehKelolaPengguna, bolehMutasi } from "@/lib/peran";
import type { Peran } from "@/types/database";

export type ItemMenu = {
  href: string;
  label: string;
  ikon: LucideIcon;
  /** Kosong = semua peran. */
  boleh?: (p: Peran) => boolean;
};

export const MENU: ItemMenu[] = [
  { href: "/", label: "Dashboard", ikon: LayoutDashboard },
  { href: "/peta", label: "Peta Freezer C2", ikon: Map },
  { href: "/import", label: "Import Sampel", ikon: FileSpreadsheet, boleh: bolehImport },
  { href: "/input", label: "Input Manual", ikon: SquarePen, boleh: bolehImport },
  { href: "/mutasi", label: "Mutasi Tabung", ikon: ScanLine, boleh: bolehMutasi },
  { href: "/audit", label: "Audit Trail", ikon: ClipboardList },
  { href: "/laporan", label: "Laporan", ikon: FileText },
  { href: "/pengguna", label: "Pengguna", ikon: Users, boleh: bolehKelolaPengguna },
];

export function menuUntuk(peran: Peran): ItemMenu[] {
  return MENU.filter((m) => !m.boleh || m.boleh(peran));
}

export function menuAktif(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
