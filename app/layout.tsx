import type { Metadata, Viewport } from "next";
import { Geist, Russo_One } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const display = Russo_One({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: "400",
  variable: "--font-russo",
});
export const metadata: Metadata = {
  title: "CA SERWIS | Blacharstwo i lakiernictwo Lubin",
  description:
    "Profesjonalne naprawy powypadkowe, blacharstwo i lakierowanie samochodów w Lubinie. CA SERWIS, ul. Rzeźnicza 8/3.",
  icons: {
    icon: "/favicon.svg",
    // shortcut: "/favicon.ico",
    // apple: "/apple-icon.png",
  },
  openGraph: {
    title: "CA SERWIS | Blacharstwo i lakiernictwo Lubin",
    description: "Profesjonalne naprawy blacharskie i lakiernicze w Lubinie.",
    images: ["/workshop-hero.png"],
  },
};
export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl" className="bg-background">
      <body
        className={`${geist.variable} ${display.variable} font-sans antialiased`}
      >
        <Toaster position="top-center" richColors closeButton duration={4000} />
        {children}
      </body>
    </html>
  );
}
