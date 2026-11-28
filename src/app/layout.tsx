import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getTown } from "@/lib/town";
import "./globals.css";

// Every page reads live data, so nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const town = await getTown();
  const name = town?.name ?? "Town";
  return {
    title: { default: `${name} Front Door`, template: `%s · ${name}` },
    description: town?.summary ?? undefined,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e5a5c",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const town = await getTown();
  const name = town?.name ?? "Town";
  return (
    <html lang="en-CA">
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:rounded focus:bg-white focus:p-2">
          Skip to content
        </a>
        <Header townName={name} />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
          {children}
        </main>
        <Footer townName={name} />
      </body>
    </html>
  );
}
