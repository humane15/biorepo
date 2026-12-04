import {
  ClipboardList,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Map,
  ScanLine,
  type LucideIcon,
} from "lucide-react";

export type ItemMenu = { href: string; label: string; ikon: LucideIcon };

export const MENU: ItemMenu[] = [
  { href: "/", label: "Dashboard", ikon: LayoutDashboard },
  { href: "/peta", label: "Peta Freezer C2", ikon: Map },
  { href: "/import", label: "Import Sampel", ikon: FileSpreadsheet },
  { href: "/mutasi", label: "Input & Mutasi", ikon: ScanLine },
  { href: "/audit", label: "Audit Trail", ikon: ClipboardList },
  { href: "/laporan", label: "Laporan", ikon: FileText },
];

export function menuAktif(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
