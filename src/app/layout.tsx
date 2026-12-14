import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Toaster } from "sonner";
import { SessionProvider } from "@/components/session-provider";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "PravaraHack | College Hackathon & Innovation Platform",
  description: "Discover, organize, and participate in premier collegiate hackathons at Pravara Rural Engineering College, Loni.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en" className="h-full">
      <body className="min-h-screen flex flex-col bg-background text-foreground antialiased font-sans">
        <SessionProvider session={session}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <Toaster richColors position="top-right" />
        </SessionProvider>
      </body>
    </html>
  );
}
