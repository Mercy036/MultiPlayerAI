import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Roboto_Mono } from "next/font/google";
import "./globals.css";
import { ChatProvider } from "../contexts/ChatContext";
import { Sidebar } from "../components/Sidebar";

const googleSans = Plus_Jakarta_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const googleMono = Roboto_Mono({
  variable: "--font-google-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "TrustMeBro — Collaborative Multi-Agent AI Workspace",
  description: "Shareable Real-Time Multi-Room Collaborative AI Workspace (People, Team, Tools, AI)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${googleSans.variable} ${googleMono.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&family=Product+Sans:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body 
        className="h-screen overflow-hidden bg-[var(--google-bg)] text-[var(--google-text-primary)] selection:bg-[var(--google-blue)] selection:text-[#131314] font-sans"
        suppressHydrationWarning
      >
        <ChatProvider>
          <Sidebar />
          <main className="pl-64 h-full w-full">
            {children}
          </main>
        </ChatProvider>
      </body>
    </html>
  );
}
