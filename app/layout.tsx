import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "D82 — Ascenseur immersif",
  description: "Maquette 3D de l'ascenseur immersif D82",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
