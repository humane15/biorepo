"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function keluar() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Tetap arahkan ke login walau server tidak bisa dihubungi;
    // cookie sesi lokal sudah dihapus oleh signOut bila memungkinkan.
  }
  redirect("/login");
}
