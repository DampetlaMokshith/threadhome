import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { WishlistProvider } from "@/components/wishlist/wishlist-context";
import { CartProvider } from "@/components/cart/cart-context";
import { WishlistFlightProvider } from "@/components/wishlist/wishlist-flight-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ConsoleBanner } from "@/components/layout/console-banner";
import { CORE_KEYWORDS, DEFAULT_OG_IMAGE, getSiteUrl, SITE_NAME } from "@/lib/seo";

const switzer = localFont({
  src: [
    {
      path: "../public/fonts/Switzer-Variable.woff2",
      style: "normal",
    },
    {
      path: "../public/fonts/Switzer-VariableItalic.woff2",
      style: "italic",
    },
  ],
  variable: "--font-switzer-local",
  display: "swap",
});

const siteUrl = getSiteUrl();
const defaultTitle = "ThreadHome — Flagship Home Appliances & Electronics India";
const defaultDescription =
  "Shop flagship refrigerators, 4K smart TVs, and washing machines with free insured delivery across India, 7-day easy returns, and a 2-year warranty.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: SITE_NAME,
  title: {
    default: defaultTitle,
    template: `%s | ${SITE_NAME}`,
  },
  description: defaultDescription,
  keywords: CORE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: defaultTitle,
    description: defaultDescription,
    type: "website",
    locale: "en_IN",
    siteName: SITE_NAME,
    url: "/",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: defaultTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [DEFAULT_OG_IMAGE],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const speculationRulesJson = JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          {
            or: [
              { href_matches: "/products" },
              { href_matches: "/products/*" },
              { href_matches: "/categories" },
              { href_matches: "/categories/*" },
              { href_matches: "/brands" },
              { href_matches: "/brands/*" },
              { href_matches: "/about" },
              { href_matches: "/directory" },
            ],
          },
          { not: { href_matches: "/api/*" } },
          { not: { href_matches: "/auth/*" } },
          { not: { href_matches: "/cart*" } },
          { not: { href_matches: "/checkout*" } },
          { not: { href_matches: "/orders*" } },
          { not: { href_matches: "/wishlist*" } },
          { not: { href_matches: "/settings*" } },
          { not: { href_matches: "/studio*" } },
        ],
      },
      eagerness: "conservative",
    },
  ],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${switzer.variable} selection:bg-black selection:text-white`}>
      <body
        className="font-switzer font-sans antialiased bg-white text-foreground selection:bg-black selection:text-white"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <WishlistProvider>
            <CartProvider>
              <WishlistFlightProvider>
                <TooltipProvider delayDuration={200} skipDelayDuration={300}>
                  <SmoothScrollProvider />
                  <ConsoleBanner />
                  {children}
                  <Toaster />
                  <SpeedInsights />
                </TooltipProvider>
              </WishlistFlightProvider>
            </CartProvider>
          </WishlistProvider>
        </ThemeProvider>
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{ __html: speculationRulesJson }}
        />
      </body>
    </html>
  );
}
