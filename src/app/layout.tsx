import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Come Come",
  description:
    "Registro de refeições, planejamento e dispensa para a casa. Uso pessoal.",
  applicationName: "Come Come",
  // O Safari ignora boa parte do manifest. Sem apple-touch-icon, o ícone na tela
  // de início vira uma miniatura borrada da página.
  appleWebApp: {
    capable: true,
    title: "Come Come",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // App privado de duas pessoas. Não tem por que aparecer em busca.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#121714" },
  ],
  // viewportFit cover é o que liga o env(safe-area-inset-*). Sem ele o padding
  // da barra de abas resolve para zero e o indicador de home do iPhone come a
  // barra inteira.
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
  // Sem zoom por gesto: numa lista de refeições com checkbox, o duplo toque para
  // marcar vira zoom acidental o tempo todo.
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
