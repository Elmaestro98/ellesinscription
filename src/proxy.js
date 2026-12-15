// Protège /admin et /api/admin/* : sans badge de connexion valide,
// on est renvoyé vers la page de connexion /admin/login.
// Dans Next 16, ce fichier remplace l'ancien "middleware.js".
import { NextResponse } from "next/server";
import { COOKIE, adminConfig, verifierSession } from "@/lib/session";

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;

  // La page de connexion reste toujours accessible.
  if (pathname === "/admin/login") return NextResponse.next();

  const cfg = adminConfig();
  const estApi = pathname.startsWith("/api/");

  // Jamais ouvert par défaut : sans configuration, on refuse.
  if (!cfg) {
    if (estApi) return new NextResponse("Espace admin non configuré.", { status: 503 });
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const badge = request.cookies.get(COOKIE)?.value;
  if (await verifierSession(badge, cfg.secret)) return NextResponse.next();

  if (estApi) return new NextResponse("Connexion requise.", { status: 401 });

  const url = new URL("/admin/login", request.url);
  url.searchParams.set("suite", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
