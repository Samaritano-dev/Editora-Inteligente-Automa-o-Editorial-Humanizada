import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { publisher } from "@/config/publisher";

export const metadata: Metadata = { title: publisher.name, description: publisher.tagline };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <strong><Link href="/">{publisher.name}</Link></strong>
          <nav aria-label="Principal">
            <Link href="/catalogo">Catálogo</Link>
            <Link href="/publicar">Publique conosco</Link>
            <Link href="/acompanhar">Acompanhar envio</Link>
            <Link href="/portal">Área do autor</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>{publisher.name} · plataforma open source (MIT)</footer>
      </body>
    </html>
  );
}
