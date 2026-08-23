import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toolbar } from "@/components/layout/toolbar";

const fontSans = Inter({
    subsets: ["latin"],
    variable: "--font-sans",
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
        <html lang="en" className={cn("font-sans", fontSans.variable)} suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `try{const t=localStorage.getItem('theme');if(t==='dark')document.documentElement.classList.add('dark');else if(t==='eyecare')document.documentElement.classList.add('eyecare');}catch(e){}`,
                    }}
                />
            </head>
            <body className={`${fontSans.variable} ${fontMono.variable} antialiased min-h-screen flex flex-col`}>
                <TooltipProvider>
                    <Header />
                    <main className="flex-1">{children}</main>
                    <Footer />
                    <Toolbar />
                </TooltipProvider>
            </body>
        </html>
    );
}