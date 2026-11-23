import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/i18n";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: ["400", "700", "800", "900"], style: ["normal", "italic"], display: "swap" });

const DESCRIPTION =
  "Site de fans non officiel pour Kuroko's Basketball: Street Rivals : tous les joueurs, tous les événements, tier list par patch, compétences et guides.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} – Street Rivals`, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description: DESCRIPTION, locale: "fr_FR", alternateLocale: ["en_GB"], images: ["/portraits/taiga-kagami.jpg"] },
  twitter: { card: "summary", title: SITE_NAME, description: DESCRIPTION },
};
export const viewport: Viewport = { themeColor: "#12203c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={nunito.variable}>
      <body>
        <LangProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-extrabold">
            Aller au contenu / Skip to content
          </a>
          <div className="flex min-h-screen flex-col lg:flex-row">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <main id="main" className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col gap-6 px-4 pb-12 pt-5 sm:px-8 sm:pt-7">
                {children}
              </main>
              <Footer />
            </div>
          </div>
        </LangProvider>
      </body>
    </html>
  );
}
