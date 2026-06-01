import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css" 
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { PageTransition } from "@/components/page-transition"
import { StickyBanner } from "@/components/ui/sticky-banner"
import Link from "next/link"


const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ThreadHome - Home Appliances & Furniture",
  description: "Shop the best home appliances, furniture, and electronics at ThreadHome. Quality products with great deals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body
        className="font-sans antialiased bg-white text-black"
      >
        <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            disableTransitionOnChange
          >
            <StickyBanner className="bg-gradient-to-r from-red-600 to-red-700">
              <p className="mx-0 max-w-[90%] text-white drop-shadow-md text-center text-sm sm:text-base">
                ⚡ <strong>FLASH SALE LIVE</strong> - Archive Sale up to 50% OFF! Use code{' '}
                <span className="font-bold">NEWYEAR26</span> for extra 50% OFF{' '}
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
                  fontFamily: 'var(--font-inter)',
                  borderRadius: '0px',
                },
              }}
            />
        </ThemeProvider>
      </body>
    </html>
  );
}
