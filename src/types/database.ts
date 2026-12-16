/**
 * Tipe database SIGAP-BIO, ditulis manual dari docs/schema_biorepo.sql.
 * Format mengikuti keluaran `supabase gen types` supaya klien Supabase ter-type.
 * Kalau skema berubah lewat migrasi baru, perbarui file ini juga.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type JenisTabung = "DNA_RNA" | "RAW" | "ALIQUOT" | "SLIDE";
export type StatusTabung =
  | "MENUNGGU"
  | "TERSIMPAN"
  | "DIPINJAM"
  | "DIDISTRIBUSI"
  | "DIMUSNAHKAN";
export type AksiMutasi =
  | "IMPORT"
  | "SIMPAN"
  | "PINJAM"
  | "KEMBALI"
  | "DISTRIBUSI"
  | "MUSNAH"
  | "PINDAH";
/** Dari file Excel instalasi, atau diketik lewat Input Manual. */
export type SumberSampel = "IMPORT" | "MANUAL";
export type Peran = "admin" | "petugas" | "viewer";

export type Database = {
  public: {
    Tables: {
      penyakit: {
        Row: { id: number; kode: string; nama: string; wajib_shelf_bawah: boolean };
        Insert: { id?: number; kode: string; nama: string; wajib_shelf_bawah?: boolean };
        Update: { id?: number; kode?: string; nama?: string; wajib_shelf_bawah?: boolean };
        Relationships: [];
      };
      rak_penyakit: {
        Row: { freezer: string; shelf: number; rak: number; penyakit_id: number };
        Insert: { freezer?: string; shelf: number; rak: number; penyakit_id: number };
        Update: { freezer?: string; shelf?: number; rak?: number; penyakit_id?: number };
        Relationships: [
          {
            foreignKeyName: "rak_penyakit_penyakit_id_fkey";
            columns: ["penyakit_id"];
            isOneToOne: false;
            referencedRelation: "penyakit";
            referencedColumns: ["id"];
          },
        ];
      };
      box: {
        Row: {
          id: number;
          freezer: string;
          shelf: number;
          rak: number;
          slot: number;
          no_box: number;
          kapasitas: number;
        };
        Insert: {
          id?: number;
          freezer?: string;
          shelf: number;
          rak: number;
          slot: number;
          no_box: number;
          kapasitas?: number;
        };
        Update: {
          id?: number;
          freezer?: string;
          shelf?: number;
          rak?: number;
          slot?: number;
          no_box?: number;
          kapasitas?: number;
        };
        Relationships: [];
      };
      sampel: {
        Row: {
          id: string;
          no_sampel: string;
          penyakit_id: number;
          jenis_pemeriksaan: string | null;
          bulan_terima: string | null;
          tahun: number;
          hasil: string | null;
          subtipe: string | null;
          created_at: string;
          sumber: SumberSampel;
          dibuat_oleh: string | null;
        };
        Insert: {
          id?: string;
          no_sampel: string;
          penyakit_id: number;
          jenis_pemeriksaan?: string | null;
          bulan_terima?: string | null;
          tahun?: number;
          hasil?: string | null;
          subtipe?: string | null;
          created_at?: string;
          sumber?: SumberSampel;
          dibuat_oleh?: string | null;
        };
        Update: {
          id?: string;
          no_sampel?: string;
          penyakit_id?: number;
          jenis_pemeriksaan?: string | null;
          bulan_terima?: string | null;
          tahun?: number;
          hasil?: string | null;
          subtipe?: string | null;
          created_at?: string;
          sumber?: SumberSampel;
          dibuat_oleh?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sampel_penyakit_id_fkey";
            columns: ["penyakit_id"];
            isOneToOne: false;
            referencedRelation: "penyakit";
            referencedColumns: ["id"];
          },
        ];
      };
      tabung: {
        Row: {
          id: string;
          sampel_id: string;
          jenis: JenisTabung;
          urutan: number;
          box_id: number | null;
          well: number | null;
          status: StatusTabung;
          beku_cair: number;
          kode_lama: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          sampel_id: string;
          jenis: JenisTabung;
          urutan?: number;
          box_id?: number | null;
          well?: number | null;
          status?: StatusTabung;
          beku_cair?: number;
          kode_lama?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          sampel_id?: string;
          jenis?: JenisTabung;
          urutan?: number;
          box_id?: number | null;
          well?: number | null;
          status?: StatusTabung;
          beku_cair?: number;
          kode_lama?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tabung_sampel_id_fkey";
            columns: ["sampel_id"];
            isOneToOne: false;
            referencedRelation: "sampel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tabung_box_id_fkey";
            columns: ["box_id"];
            isOneToOne: false;
            referencedRelation: "box";
            referencedColumns: ["id"];
          },
        ];
      };
      profil: {
        Row: { id: string; nama: string; peran: Peran };
        Insert: { id: string; nama: string; peran?: Peran };
        Update: { id?: string; nama?: string; peran?: Peran };
        Relationships: [];
      };
      mutasi: {
        Row: {
          id: number;
          tabung_id: string;
          aksi: AksiMutasi;
          catatan: string | null;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          tabung_id: string;
          aksi: AksiMutasi;
          catatan?: string | null;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          tabung_id?: string;
          aksi?: AksiMutasi;
          catatan?: string | null;
          user_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mutasi_tabung_id_fkey";
            columns: ["tabung_id"];
            isOneToOne: false;
            referencedRelation: "tabung";
            referencedColumns: ["id"];
          },
        ];
      };
      well_lama: {
        Row: {
          id: number;
          box_id: number;
          well: number;
          kode_lama: string | null;
          dikosongkan_at: string | null;
          dikosongkan_oleh: string | null;
          catatan_kosongkan: string | null;
          diganti_tabung_id: string | null;
        };
        Insert: {
          id?: number;
          box_id: number;
          well: number;
          kode_lama?: string | null;
          dikosongkan_at?: string | null;
          dikosongkan_oleh?: string | null;
          catatan_kosongkan?: string | null;
          diganti_tabung_id?: string | null;
        };
        Update: {
          id?: number;
          box_id?: number;
          well?: number;
          kode_lama?: string | null;
          dikosongkan_at?: string | null;
          dikosongkan_oleh?: string | null;
          catatan_kosongkan?: string | null;
          diganti_tabung_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "well_lama_box_id_fkey";
            columns: ["box_id"];
            isOneToOne: false;
            referencedRelation: "box";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      v_audit: {
        Row: {
          id: string;
          waktu: string;
          aksi: string;
          catatan: string | null;
          user_id: string | null;
          nama_pengguna: string | null;
          no_sampel: string | null;
          tahun: number | null;
          jenis: string | null;
          penyakit: string | null;
          kode_lokasi: string | null;
          kode_lama: string | null;
          urutan: number | null;
        };
        Relationships: [];
      };
      v_tabung: {
        Row: {
          id: string;
          no_sampel: string;
          penyakit: string;
          jenis: JenisTabung;
          status: StatusTabung;
          beku_cair: number;
          hasil: string | null;
          subtipe: string | null;
          bulan_terima: string | null;
          tahun: number;
          freezer: string | null;
          shelf: number | null;
          rak: number | null;
          slot: number | null;
          no_box: number | null;
          well: number | null;
          kode_lokasi: string | null;
          sampel_id: string;
          penyakit_kode: string;
          urutan: number;
          sumber: SumberSampel;
          dibuat_oleh: string | null;
          dibuat_pada: string;
          perlu_pindah: boolean;
        };
        Relationships: [];
      };
    };
    Functions: {
      peta_terisi: { Args: never; Returns: Json };
      peta_well_lama: { Args: never; Returns: Json };
      isi_rak: { Args: never; Returns: Json };
      atur_rak: {
        Args: { p_shelf: number; p_rak: number; p_penyakit_kode: string | null };
        Returns: Json;
      };
      cek_duplikat: { Args: { p_tahun: number; p_nomor: string[] }; Returns: string[] };
      import_sampel: {
        Args: { p_tahun: number; p_catatan: string; p_sampel: Json };
        Returns: Json;
      };
      input_sampel_manual: { Args: { p_tahun: number; p_sampel: Json }; Returns: Json };
      ubah_sampel_manual: { Args: { p_id: string; p_tahun: number; p_sampel: Json }; Returns: Json };
      hapus_sampel_manual: { Args: { p_id: string; p_alasan: string }; Returns: Json };
      tabung_batch_import: { Args: { p_waktu: string }; Returns: Json };
      daftar_batch_import: { Args: { p_batas?: number }; Returns: Json };
      aksi_tabung: {
        Args: { p_ids: string[]; p_aksi: AksiMutasi; p_catatan: string | null };
        Returns: Json;
      };
      pindah_tabung: {
        Args: { p_id: string; p_box_id: number; p_well: number; p_catatan: string };
        Returns: Json;
      };
      ringkasan_freezer: { Args: never; Returns: Json };
      kosongkan_well_lama: { Args: { p_id: number; p_catatan: string }; Returns: Json };
      statistik_dashboard: { Args: { p_tahun: number }; Returns: Json };
      daftar_pengguna: { Args: never; Returns: Json };
      ubah_pengguna: { Args: { p_id: string; p_nama: string; p_peran: Peran }; Returns: Json };
      laporan_sampel: { Args: { p_tahun: number; p_penyakit?: string | null }; Returns: Json };
    };
    Enums: {
      jenis_tabung: JenisTabung;
      status_tabung: StatusTabung;
      aksi_mutasi: AksiMutasi;
    };
    CompositeTypes: Record<string, never>;
  };
};

type Public = Database["public"];

export type Penyakit = Public["Tables"]["penyakit"]["Row"];
export type Box = Public["Tables"]["box"]["Row"];
export type Sampel = Public["Tables"]["sampel"]["Row"];
export type Tabung = Public["Tables"]["tabung"]["Row"];
export type Profil = Public["Tables"]["profil"]["Row"];
export type Mutasi = Public["Tables"]["mutasi"]["Row"];
export type VTabung = Public["Views"]["v_tabung"]["Row"];
export type WellLama = Public["Tables"]["well_lama"]["Row"];

/** Satu tabung dari fungsi tabung_batch_import. */
export type TabungBatch = {
  id: string;
  no_sampel: string;
  tahun: number;
  jenis: JenisTabung;
  urutan: number;
  penyakit: string;
  kode_lokasi: string;
  status: StatusTabung;
};

/** Satu baris dari fungsi daftar_batch_import. */
export type BatchImport = {
  waktu: string;
  catatan: string | null;
  jumlah_tabung: number;
  jumlah_sampel: number;
};
