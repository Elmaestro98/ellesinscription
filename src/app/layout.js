import { Poppins, Dancing_Script } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const dancing = Dancing_Script({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-dancing",
  display: "swap",
});

export const metadata = {
  title: "Elles · Rejoins le club",
  description: "Formulaire d'adhésion du club féminin Elles. Ensemble, plus fortes.",
};

export const viewport = {
  themeColor: "#4A0063",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${poppins.variable} ${dancing.variable}`}>
      <body>{children}</body>
    </html>
  );
}
