import type { Metadata } from "next";
import { DM_Sans, IBM_Plex_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const THEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem('ponto-corrido-theme');
  if (saved === 'dark') {
    document.documentElement.classList.add('dark');
  }
} catch (e) {}
`;

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  style: ["normal", "italic"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ponto Corrido · Brasileirão Série A & B (2006–2026)",
  description:
    "Arquivo interativo rodada por rodada do Campeonato Brasileiro Séries A e B desde 2006, com estatísticas cruzadas por clube e temporada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${dmSans.variable} ${newsreader.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#FAF9F6] font-sans text-[#141413] selection:bg-[#146C43]/15 selection:text-[#0F5132]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
