import type { Metadata } from "next";
import { Toaster } from "sonner";
import { BechedawAssistant } from "@/components/ai/BechedawAssistant";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bechedaw.com — Community Buy & Sell Marketplace",
  description: "Trusted community marketplace for pre-owned goods.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
        <BechedawAssistant />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
