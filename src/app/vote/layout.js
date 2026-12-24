// Mise en page commune des pages de vote (/vote et /vote/<commission>).
// Elle charge le thème Tailwind / shadcn/ui, qui ne s'applique qu'ici.
import Reseaux from "../Reseaux";
import "./ui.css";

export const metadata = {
  title: "Elles · Élections des commissions",
};

export default function VoteLayout({ children }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-white/10 bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-3">
          <a href="/vote" className="flex items-center gap-3 rounded-md focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none">
            <img src="/logo-blanc.png" alt="" className="h-9 w-auto" />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">Elles</span>
              <span className="block font-script text-[15px] text-[#f0c7f8]">Club féminin</span>
            </span>
          </a>
          <span className="ml-auto text-xs font-medium tracking-wide text-white/70 uppercase">Élections</span>
        </div>
      </header>

      {children}

      <footer className="mx-auto max-w-3xl px-5 pt-6 pb-16 text-center text-sm text-muted-foreground">
        <Reseaux variante="pied" />
        <p className="mt-3">
          Une question ? Le bureau :{" "}
          <a className="font-medium text-primary underline-offset-4 hover:underline" href="tel:+221772445144">
            77 244 51 44
          </a>{" "}
          ·{" "}
          <a className="font-medium text-primary underline-offset-4 hover:underline" href="tel:+221774169785">
            77 416 97 85
          </a>
        </p>
      </footer>
    </div>
  );
}
