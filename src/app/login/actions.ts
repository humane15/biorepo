"use server";

import { redirect } from "next/navigation";
import { supabaseEnv } from "@/env";
import { tujuanAman } from "@/lib/navigasi";
import { createClient } from "@/lib/supabase/server";

export type StatusLogin = { pesan: string; email: string };

function pesanGagal(kode: string | undefined, status: number | undefined): string {
  if (kode === "invalid_credentials") return "Email atau kata sandi salah.";
  if (kode === "email_not_confirmed") {
    return "Email belum dikonfirmasi. Hubungi admin untuk mengaktifkan akun.";
  }
  if (kode === "user_banned") return "Akun ini dinonaktifkan. Hubungi admin.";
  if (kode === "over_request_rate_limit" || status === 429) {
    return "Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.";
  }
  if (!status || status >= 500) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.";
  }
  return "Gagal masuk. Coba lagi atau hubungi admin.";
}

export async function masuk(_sebelum: StatusLogin, formData: FormData): Promise<StatusLogin> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { pesan: "Email dan kata sandi wajib diisi.", email };
  }

  const env = supabaseEnv();
  if (!env.ok) return { pesan: env.pesan, email };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { pesan: pesanGagal(error.code, error.status), email };
  } catch {
    return {
      pesan: "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.",
      email,
    };
  }

  // redirect() harus di luar try/catch karena bekerja dengan melempar error khusus.
  redirect(tujuanAman(formData.get("next")));
}
