import type { Metadata } from "next";
import "./globals.css";
import { QryBoardProvider } from "@/components/QryBoardProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "QR Clipboard | QryBoard",
  description:
    "QryBoard lets you scan a QR code or pick a Direct Target to send typed, pasted, or shared text and files straight to your web clipboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-violet-200 selection:text-violet-900 dark:selection:bg-violet-800 dark:selection:text-white">
        <QryBoardProvider>
          <AppShell>{children}</AppShell>
        </QryBoardProvider>
      </body>
    </html>
  );
}
