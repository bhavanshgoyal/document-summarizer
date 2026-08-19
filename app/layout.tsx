import type { Metadata } from "next";
import { Inter, Georgia, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { TooltipProvider } from "@/components/ui/tooltip";

const fontSans = Inter({
    subsets: ["latin"],
    variable: "--font-sans",
});

const fontSerif = Georgia({
    subsets: ["latin"],
    variable: "--font-serif",
});

const fontMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
});

export const metadata: Metadata = {
    title: "Document Summary Assistant",
    description: "Multi-length smart summaries for documents and scanned PDFs",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={cn("font-sans", fontSans.variable)}>
            <head>
              <script
                dangerouslySetInnerHTML={{
                  __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`,
                }}
              />
            </head>
            <body className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable} antialiased min-h-screen flex flex-col`}>
                <TooltipProvider>
                  <Header />
                  <main className="flex-1">{children}</main>
                  <Footer />
                </TooltipProvider>
            </body>
        </html>
    );
}