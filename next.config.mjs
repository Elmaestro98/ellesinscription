const dev = process.env.NODE_ENV !== "production";

// Politique de sécurité du contenu (CSP) : le navigateur n'exécute que ce qui vient du site.
// Next.js a besoin de 'unsafe-inline' pour ses petits scripts de démarrage,
// et en développement de 'unsafe-eval' et des websockets (rechargement automatique).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "frame-ancestors 'none'", // personne ne peut afficher le site dans un cadre (anti-clickjacking)
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securite = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // "pg" est une librairie Node : on demande à Next de ne pas l'empaqueter.
  serverExternalPackages: ["pg"],
  // Ne pas annoncer "X-Powered-By: Next.js" (inutile d'aider les curieux)
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securite },
      // Les pages admin et l'export ne doivent jamais être gardés en cache
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/api/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // Application admin (PWA) : le service worker doit toujours être la dernière version
      {
        source: "/admin-sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        source: "/admin-app/manifest.webmanifest",
        headers: [{ key: "Content-Type", value: "application/manifest+json; charset=utf-8" }],
      },
    ];
  },
};

export default nextConfig;
