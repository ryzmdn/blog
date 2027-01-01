import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { siteConfig } from "@/lib/site";
import { buildCanonicalUrl } from "@/lib/seo";
import { metadataKeywords } from "./metadata";
import { PublicChrome } from "@/components/public-chrome";
import "@/app/globals.css";

export const viewport: Viewport = {
  themeColor: "black",
};

const GeistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const GeistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,  
  },
  description: siteConfig.description,
  keywords: metadataKeywords,
  alternates: {
    canonical: buildCanonicalUrl(siteConfig.url, "/"),
    types: {
      "application/rss+xml": buildCanonicalUrl(siteConfig.url, "/rss.xml"),
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} antialiased overflow-x-hidden`}
      suppressHydrationWarning
    >
      <body className="w-full overflow-x-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PublicChrome>{children}</PublicChrome>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
