-- =====================================================
-- Tahap 6 / Migrasi 8: peran admin / petugas / viewer di database
--
-- Sebelumnya setiap pengguna login boleh menulis apa saja ke sampel, tabung,
-- dan mutasi lewat API. Migrasi ini membuat aturan peran berlaku di database:
--
--   viewer  : hanya membaca
--   petugas : import dan mutasi (kecuali musnahkan)
--   admin   : semua, termasuk musnahkan, kosongkan well lama, kelola pengguna
--
-- Selain itu:
--   - status tabung HANYA bisa berubah lewat baris mutasi (trigger), dan posisi
--     hanya lewat pindah_tabung: hak UPDATE/DELETE langsung ke tabung dicabut;
--   - mutasi tidak bisa dicatat atas nama orang lain (user_id = auth.uid()).
-- =====================================================

-- Peran pengguna yang sedang login. SECURITY DEFINER supaya bisa dipakai di
-- policy tanpa terkena RLS profil (menghindari rekursi).
create or replace function peran_saya()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select peran from profil where id = auth.uid();
$$;

revoke execute on function peran_saya() from public, anon;
grant execute on function peran_saya() to authenticated;

-- ---------- hak dasar: hanya baca untuk anon tidak ada sama sekali ----------
-- (Supabase memberi hak bawaan ke anon/authenticated; TRUNCATE melewati RLS.)
revoke all on penyakit, box, sampel, tabung, profil, mutasi, well_lama from anon;
revoke truncate, references, trigger on penyakit, box, sampel, tabung, profil, mutasi, well_lama
  from authenticated;

-- ---------- sampel ----------
drop policy if exists "login full akses" on sampel;
create policy "login boleh baca" on sampel for select to authenticated using (true);
create policy "petugas boleh tambah" on sampel for insert to authenticated
  with check (peran_saya() in ('admin', 'petugas'));
revoke update, delete on sampel from authenticated;

-- ---------- tabung ----------
drop policy if exists "login full akses" on tabung;
create policy "login boleh baca" on tabung for select to authenticated using (true);
create policy "petugas boleh tambah" on tabung for insert to authenticated
  with check (peran_saya() in ('admin', 'petugas') and status = 'MENUNGGU' and beku_cair = 0);
revoke update, delete on tabung from authenticated;

-- ---------- mutasi ----------
drop policy if exists "login boleh tambah" on mutasi;
create policy "petugas boleh tambah" on mutasi for insert to authenticated
  with check (
    peran_saya() in ('admin', 'petugas')
    and user_id = auth.uid()
    and (aksi <> 'MUSNAH' or peran_saya() = 'admin')
  );
revoke update, delete on mutasi from authenticated;

-- ---------- profil: ubah hanya lewat ubah_pengguna ----------
revoke update, delete on profil from authenticated;

-- ---------- fungsi yang kini perlu hak pemilik ----------
-- Trigger: mengubah status & beku_cair setelah baris mutasi ditambahkan
-- (pengguna tidak lagi punya hak UPDATE langsung ke tabung).
alter function proses_mutasi() security definer;
alter function proses_mutasi() set search_path = public;
-- aksi_tabung mengunci baris dengan FOR UPDATE (butuh hak UPDATE) dan
-- pindah_tabung mengubah posisi. Keduanya sudah memeriksa peran di dalam.
alter function aksi_tabung(uuid[], aksi_mutasi, text) security definer;
alter function pindah_tabung(uuid, int, int, text) security definer;

-- ---------- kelola pengguna (khusus admin) ----------
create or replace function daftar_pengguna()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if peran_saya() is distinct from 'admin' then
    raise exception 'HANYA_ADMIN';
  end if;
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', u.id,
          'email', u.email,
          'nama', p.nama,
          'peran', p.peran,
          'login_terakhir', u.last_sign_in_at
        )
        order by p.nama nulls last, u.email
      ),
      '[]'::jsonb
    )
    from auth.users u
    left join profil p on p.id = u.id
  );
end;
$$;

-- Mengubah nama dan peran. Pengguna yang belum pernah login (belum punya
-- profil) dibuatkan profilnya, jadi peran bisa diatur sebelum login pertama.
-- Menolak bila tindakan ini membuat tidak ada admin yang tersisa.
create or replace function ubah_pengguna(p_id uuid, p_nama text, p_peran text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nama text := left(nullif(btrim(coalesce(p_nama, '')), ''), 100);
  v_peran_lama text;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  if peran_saya() is distinct from 'admin' then
    raise exception 'HANYA_ADMIN';
  end if;
  if p_peran is null or p_peran not in ('admin', 'petugas', 'viewer') then
    raise exception 'PERAN_TIDAK_VALID';
  end if;
  if v_nama is null then
    raise exception 'NAMA_WAJIB';
  end if;
  if not exists (select 1 from auth.users where id = p_id) then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  -- Kunci baris admin supaya dua admin tidak saling menurunkan bersamaan.
  perform 1 from profil where peran = 'admin' for update;
  select peran into v_peran_lama from profil where id = p_id;

  if v_peran_lama = 'admin' and p_peran <> 'admin'
     and not exists (select 1 from profil where peran = 'admin' and id <> p_id) then
    raise exception 'ADMIN_TERAKHIR';
  end if;

  insert into profil (id, nama, peran) values (p_id, v_nama, p_peran)
  on conflict (id) do update set nama = excluded.nama, peran = excluded.peran;

  return jsonb_build_object('id', p_id, 'nama', v_nama, 'peran', p_peran);
end;
$$;

revoke execute on function daftar_pengguna() from public, anon;
revoke execute on function ubah_pengguna(uuid, text, text) from public, anon;
grant execute on function daftar_pengguna() to authenticated;
grant execute on function ubah_pengguna(uuid, text, text) to authenticated;
