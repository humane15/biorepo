/** Awan di bagian bawah halaman Login: uap dingin freezer. Digambar SVG, tanpa file gambar. */
export function Awan() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] w-full [mask-image:linear-gradient(transparent,black_90%)]"
    >
      <filter id="awan" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".0034 .0075" numOctaves="4" seed="4" />
        {/* Warna Cloud White, kerapatannya dari pola acak. */}
        <feColorMatrix values="0 0 0 0 .973  0 0 0 0 .98  0 0 0 0 .988  2.6 0 0 0 -.72" />
      </filter>
      <rect width="100%" height="100%" filter="url(#awan)" />
    </svg>
  );
}
