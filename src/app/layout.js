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
  title: "Elles · Rejoignez le club",
  description: "Formulaire d'adhésion du club féminin Elles. Ensemble, plus fortes.",
};

export const viewport = {
  themeColor: "#4A0063",
  width: "device-width",
  initialScale: 1,
};

// Avant l'affichage : active l'animation au défilement.
// - "scrub" : le navigateur sait animer au défilement, ou notre secours JavaScript prendra le relais
// - "scrub-js" : navigateur sans "animation-timeline" (ex. Safari iPhone) → secours JavaScript
// (?scrub=js force le secours, pour les tests)
const DETECTION_SCRUB = `(function(){try{var d=document.documentElement;
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var natif=window.CSS&&CSS.supports&&CSS.supports('animation-timeline: view()')&&location.search.indexOf('scrub=js')<0;
if(natif){d.classList.add('scrub');return;}
if(document.getAnimations&&window.Animation&&'updateTiming' in (window.AnimationEffect||Object).prototype){d.classList.add('scrub','scrub-js');}
}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${poppins.variable} ${dancing.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DETECTION_SCRUB }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
