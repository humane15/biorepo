export default function Memuat() {
  return (
    <div className="max-w-2xl space-y-4" aria-busy="true" aria-label="Memuat halaman">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-grafit-naik" />
      <div className="h-40 animate-pulse rounded-xl bg-grafit-naik" />
    </div>
  );
}
