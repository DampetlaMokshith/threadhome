import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css" 
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { PageTransition } from "@/components/page-transition"
import { WishlistFlightProvider } from "@/components/wishlist/wishlist-flight-provider"
import { TooltipProvider } from "@/components/ui/tooltip"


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
            <WishlistFlightProvider>
              <TooltipProvider delayDuration={200} skipDelayDuration={300}>
                {/* Top flash sale banner temporarily removed per user request */}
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
              </TooltipProvider>
            </WishlistFlightProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
