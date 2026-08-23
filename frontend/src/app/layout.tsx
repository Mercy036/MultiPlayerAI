import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "../components/Sidebar";
import { Header } from "../components/Header";
import { ChatProvider } from "../contexts/ChatContext";
import { GlobalChatOverlay } from "../components/GlobalChatOverlay";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RAIL-SEC COMMAND Dashboard",
  description: "Incident Response Unit Command Center",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body 
        className="flex h-screen overflow-hidden font-body-md text-body-md bg-background text-on-background selection:bg-primary selection:text-on-primary"
        suppressHydrationWarning
      >
        <ChatProvider>
          <Sidebar />
          <div className="flex-1 ml-64 flex flex-col h-screen relative bg-[#0e0e10]">
            {/* Subtle Grid Background */}
            <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(#45464d 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
            
            <Header />
            <main className="flex-1 overflow-y-auto p-container-padding lg:p-6 z-10">
              {children}
            </main>
          </div>
          <GlobalChatOverlay />
        </ChatProvider>
      </body>
    </html>
  );
}
