"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { kotakError, tombolKedua, tombolUtama } from "@/components/ui";
import { pesanErrorAksi } from "@/lib/aksi";
import { LABEL_PERAN } from "@/lib/profil";
import { PENJELASAN_PERAN } from "@/lib/peran";
import { createClient } from "@/lib/supabase/client";
import type { Peran } from "@/types/database";

export type BarisPengguna = {
  id: string;
  email: string | null;
  nama: string | null;
  peran: Peran | null;
  login_terakhir: string | null;
};

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const PERAN: Peran[] = ["admin", "petugas", "viewer"];

function DialogUbah({ p, idSaya, saatTutup }: { p: BarisPengguna; idSaya: string; saatTutup: (pesan?: string) => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [nama, setNama] = useState(p.nama ?? p.email?.split("@")[0] ?? "");
  const [peran, setPeran] = useState<Peran>(p.peran ?? "petugas");
  const [proses, setProses] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setError(null);
    const { error: err } = await createClient().rpc("ubah_pengguna", { p_id: p.id, p_nama: nama, p_peran: peran });
    setProses(false);
    if (err) {
      setError(pesanErrorAksi(err.message));
      return;
    }
    router.refresh();
    ref.current?.close();
    saatTutup(`${nama} sekarang berperan ${LABEL_PERAN[peran].toLowerCase()}.`);
  }

  return (
    <dialog
      ref={ref}
      onClose={() => saatTutup()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-garis-kuat bg-permukaan p-0 text-teks backdrop:bg-navy/60"
    >
      <form onSubmit={kirim} className="space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold">Ubah pengguna</h2>
          <p className="mt-1 text-sm text-teks-redup">{p.email}</p>
        </div>
        <label className="block text-sm text-teks">
          Nama
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
            maxLength={100}
            className="mt-1.5 w-full rounded-lg border border-garis-kuat bg-permukaan px-3.5 py-2.5 text-teks outline-none focus:border-accent"
          />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm text-teks">Peran</legend>
          {PERAN.map((r) => (
            <label key={r} className="flex cursor-pointer items-start gap-3 rounded-lg border border-garis px-3.5 py-2.5 has-[:checked]:border-accent">
              <input
                type="radio"
                name="peran"
                value={r}
                checked={peran === r}
                onChange={() => setPeran(r)}
                className="mt-1 accent-accent"
              />
              <span>
                <span className="block text-sm text-teks">{LABEL_PERAN[r]}</span>
                <span className="block text-xs text-teks-redup">{PENJELASAN_PERAN[r]}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {p.id === idSaya && peran !== "admin" && (
          <p className="text-sm text-teks-redup">
            Anda akan kehilangan akses admin, termasuk halaman ini, setelah menyimpan.
          </p>
        )}
        {error && (
          <p role="alert" className={kotakError}>
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => ref.current?.close()} disabled={proses} className={tombolKedua}>
            Batal
          </button>
          <button type="submit" disabled={proses} className={tombolUtama}>
            {proses && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Simpan
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function TabelPengguna({ pengguna, idSaya }: { pengguna: BarisPengguna[]; idSaya: string }) {
  const [diubah, setDiubah] = useState<BarisPengguna | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {pesan && (
        <p role="status" className="flex items-start gap-2 text-sm text-teks">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
          {pesan}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-garis">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-teks-redup">
            <tr className="border-b border-garis">
              <th className="px-4 py-2.5 font-normal">Nama</th>
              <th className="px-4 py-2.5 font-normal">Email</th>
              <th className="px-4 py-2.5 font-normal">Peran</th>
              <th className="px-4 py-2.5 font-normal">Login terakhir</th>
              <th className="px-4 py-2.5 font-normal">
                <span className="sr-only">Tindakan</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pengguna.map((p) => (
              <tr key={p.id} className="border-b border-garis last:border-0">
                <td className="px-4 py-2.5 text-teks">
                  {p.nama ?? <span className="text-teks-redup">Belum pernah login</span>}
                  {p.id === idSaya && <span className="ml-2 text-xs text-teks-redup">(Anda)</span>}
                </td>
                <td className="px-4 py-2.5 text-teks-redup">{p.email ?? "-"}</td>
                <td className="px-4 py-2.5 text-teks">{p.peran ? LABEL_PERAN[p.peran] : <span className="text-teks-redup">Petugas saat login pertama</span>}</td>
                <td className="px-4 py-2.5 tabular-nums text-teks-redup">
                  {p.login_terakhir ? formatWaktu.format(new Date(p.login_terakhir)) : "-"}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setPesan(null);
                      setDiubah(p);
                    }}
                    className="text-sm text-teks-redup underline-offset-2 hover:text-teks hover:underline"
                  >
                    Ubah
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {diubah && (
        <DialogUbah
          key={diubah.id}
          p={diubah}
          idSaya={idSaya}
          saatTutup={(teks) => {
            setDiubah(null);
            if (teks) setPesan(teks);
          }}
        />
      )}
    </div>
  );
}
