import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/env";
import { apakahRutePublik } from "@/lib/navigasi";
import type { Database } from "@/types/database";

function alihkanKeLogin(request: NextRequest) {
  const url = request.nextUrl.clone();
  const asal = request.nextUrl.pathname + request.nextUrl.search;
  url.pathname = "/login";
  url.search = asal === "/" ? "" : `?next=${encodeURIComponent(asal)}`;
  return NextResponse.redirect(url);
}

/**
 * Menyegarkan sesi Supabase di setiap request dan melindungi rute.
 * Pemeriksaan izin yang sebenarnya tetap dilakukan dekat data (DAL + RLS).
 */
export async function updateSession(request: NextRequest) {
  const publik = apakahRutePublik(request.nextUrl.pathname);
  const env = supabaseEnv();

  // Konfigurasi belum diisi: arahkan ke halaman login yang menampilkan pesannya.
  if (!env.ok) {
    return publik ? NextResponse.next({ request }) : alihkanKeLogin(request);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Jangan menaruh kode lain di antara createServerClient dan getClaims().
  let masuk = false;
  try {
    const { data } = await supabase.auth.getClaims();
    masuk = Boolean(data?.claims?.sub);
  } catch {
    // Supabase tidak bisa dihubungi: perlakukan sebagai belum login.
    masuk = false;
  }

  if (!masuk && !publik) return alihkanKeLogin(request);

  if (masuk && publik) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
