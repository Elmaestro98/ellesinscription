// Réglages communs à l'espace admin : il s'installe comme une application (PWA).
import InstallationApp from "./InstallationApp";
import "./admin.css";

export const metadata = {
  manifest: "/admin-app/manifest.webmanifest",
  applicationName: "Elles Admin",
  appleWebApp: { capable: true, title: "Elles Admin", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/admin-app/icone-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/admin-app/apple-icon-180.png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
};

export const viewport = {
  themeColor: "#4a0063",
  viewportFit: "cover", // utilise tout l'écran (encoche des iPhone)
};

export default function AdminLayout({ children }) {
  return (
    <>
      <InstallationApp />
      {children}
    </>
  );
}
