import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Providers } from "@/app/providers";
import { Navbar } from "@/components/layout/navbar";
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
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-indigo-600 focus:shadow"
                >
                    Skip to content
                </a>
                <Providers>
                    <Navbar />
                    <main id="main">{children}</main>
                </Providers>
            </body>
        </html>
    );
}
