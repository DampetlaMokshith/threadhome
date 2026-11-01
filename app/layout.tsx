import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css" 
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { PageTransition } from "@/components/page-transition"
import { StickyBanner } from "@/components/ui/sticky-banner"
import Link from "next/link"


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
  variable: "--font-switzer",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ThreadHome - Home Appliances & Furniture",
  description: "Shop the best home appliances, furniture, and electronics at ThreadHome. Quality products with great deals.",
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={switzer.variable}>
      <body
        className="font-switzer font-sans antialiased bg-white text-foreground"
      >
        <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            disableTransitionOnChange
          >
            <StickyBanner className="bg-gradient-to-r from-red-600 to-red-700">
              <p className="type-small-body mx-0 max-w-[90%] text-white drop-shadow-md text-center">
                ⚡ <strong>FLASH SALE LIVE</strong> - Archive Sale up to 50% OFF! Use code{' '}
                <span className="font-semibold">NEWYEAR26</span> for extra 50% OFF{' '}
                <Link href="/products" className="transition hover:underline font-semibold">
                  Shop Now →
                </Link>
              </p>
            </StickyBanner>
            <PageTransition>
              {children}
            </PageTransition>
            <Toaster 
              position="bottom-right"
              toastOptions={{
                style: {
                  background: 'white',
                  color: 'black',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'var(--font-switzer)',
                  borderRadius: '0px',
                },
              }}
            />
        </ThemeProvider>
      </body>
    </html>
  );
}
