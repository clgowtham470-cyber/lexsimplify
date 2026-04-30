import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import SettingsPanel from "@/components/SettingsPanel";
import FloatingSettingsButton from "@/components/FloatingSettingsButton";

export const metadata: Metadata = {
  title: "LexSimplify — Legal Document Plain Language Translator",
  description: "Upload your legal documents and get them translated to plain, simple language. Identify risks, missing clauses, and understand what you're signing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {children}
          <SettingsPanel />
          <FloatingSettingsButton />
        </Providers>
      </body>
    </html>
  );
}
