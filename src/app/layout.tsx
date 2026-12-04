import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "The Wedding of Maestro & Farida",
  description:
    "Undangan pernikahan Maestro Ade Pratama & Farida Septiani — Selasa, 27 Juli 2027, Watukebo, Wongsorejo, Banyuwangi.",
  keywords: ["undangan pernikahan", "wedding invitation", "Maestro & Farida"],
  openGraph: {
    title: "The Wedding of Maestro & Farida",
    description:
      "Undangan pernikahan Maestro Ade Pratama & Farida Septiani — Selasa, 27 Juli 2027.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#9d5c63",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
