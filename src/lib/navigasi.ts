/** Rute yang boleh dibuka tanpa login. */
export const RUTE_PUBLIK = ["/login"];

export function apakahRutePublik(pathname: string): boolean {
  return RUTE_PUBLIK.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

/**
 * Memastikan tujuan redirect setelah login adalah path internal,
 * supaya parameter ?next= tidak bisa dipakai untuk mengalihkan ke situs lain.
 */
export function tujuanAman(next: unknown): string {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  if (apakahRutePublik(next.split("?")[0])) return "/";
  return next;
}
