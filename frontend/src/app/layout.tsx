import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Providers } from "@/app/providers";

import "./globals.css";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

export const metadata: Metadata = {
    title: {
        default: "ServiceBook",
        template: "%s · ServiceBook",
    },
    description: "Book trusted home services in a few clicks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={inter.variable}>
            <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
