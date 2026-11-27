import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/archivo.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const metadata: Metadata = {
  title: { default: "Aesteros · Estudios de neuromarketing", template: "%s · Aesteros" },
  description:
    "Diseña, aplica y analiza estudios de seguimiento ocular, asociación implícita, percepción y diagnóstico digital.",
  openGraph: {
    title: "Aesteros · Estudios de neuromarketing",
    description:
      "Percepción, comparada. Diseña, aplica y analiza estudios con el margen de error a la vista.",
    siteName: "Aesteros",
    locale: "es_MX",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/brand/aesteros/aesteros-favicon-claro.svg", type: "image/svg+xml" },
      {
        url: "/brand/aesteros/aesteros-favicon-oscuro.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
      { url: "/brand/aesteros/aesteros-favicon-claro-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/aesteros/aesteros-favicon-claro-16.png", sizes: "16x16", type: "image/png" },
      {
        url: "/brand/aesteros/aesteros-favicon-oscuro-32.png",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: [
      { url: "/brand/aesteros/aesteros-icono-claro-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0907" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
