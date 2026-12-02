import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maquette 3D — Fenêtre virtuelle au sol",
  description: "Maquette 3D interactive de la structure",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
