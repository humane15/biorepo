import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  // Sumbu lebar dipakai untuk judul (font-stretch di globals.css).
  axes: ["wdth"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "SIGAP-BIO",
    template: "%s | SIGAP-BIO",
  },
  description: "Sistem biorepositori sampel Freezer C2 (-80°C) Labkesmas Banda Aceh",
};

export const viewport: Viewport = {
  themeColor: "#2c99d6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${archivo.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
