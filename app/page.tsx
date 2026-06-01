'use client'

import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { HeroCarousel } from '@/components/home/hero-carousel'
import { ScratchToReveal } from '@/components/ui/scratch-to-reveal'
import { motion } from 'framer-motion'
import MarqueeReviews from '@/components/ui/marquee-reviews'

export default function Home() {
  return (
    <>
      {/* Hero Section - Full Screen */}
      <HeroCarousel />
      
      <Navbar />

      <main className="min-h-screen bg-white">
        {/* Scratch Card Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div 
            className="relative py-12 sm:py-14 overflow-hidden rounded-2xl"
            style={{
              background: '#dc2626',
            }}
          >
            {/* Decorative Background Pattern */}
            <div 
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: `radial-gradient(circle, black 1px, transparent 1px)`,
                backgroundSize: '24px 24px',
              }}
            />
            
            <div className="relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center px-4 sm:px-6 md:px-8">
                {/* Left side - Text content */}
                <div>
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                  >
                    {/* Countdown Timer */}
                    <div className="flex items-center gap-3 mb-6">
                      <div className="text-center">
                        <div className="text-4xl sm:text-5xl font-black text-white">03</div>
                        <div className="text-xs text-white/80 font-semibold tracking-wider mt-1">HOURS</div>
                      </div>
                      <div className="text-3xl text-white font-bold">:</div>
                      <div className="text-center">
                        <div className="text-4xl sm:text-5xl font-black text-white">06</div>
                        <div className="text-xs text-white/80 font-semibold tracking-wider mt-1">MINS</div>
                      </div>
                      <div className="text-3xl text-white font-bold">:</div>
                      <div className="text-center">
                        <div className="text-4xl sm:text-5xl font-black text-white">16</div>
                        <div className="text-xs text-white/80 font-semibold tracking-wider mt-1">SECS</div>
                      </div>
                    </div>

                    <p className="text-lg sm:text-xl text-white mb-6 leading-relaxed">
                      Exclusive access to past season favorites at up to 60% off. Quantities are extremely limited.
                    </p>
                    
                    {/* Category Buttons */}
                    <div className="flex flex-wrap gap-3">
                      <button className="px-5 py-2.5 bg-transparent border-2 border-white text-white rounded-full text-sm font-bold hover:bg-white hover:text-red-600 transition-all">
                        OUTERWEAR
                      </button>
                      <button className="px-5 py-2.5 bg-transparent border-2 border-white text-white rounded-full text-sm font-bold hover:bg-white hover:text-red-600 transition-all">
                        LEATHER GOODS
                      </button>
                      <button className="px-5 py-2.5 bg-transparent border-2 border-white text-white rounded-full text-sm font-bold hover:bg-white hover:text-red-600 transition-all">
                        DENIM
                      </button>
                      <button className="px-5 py-2.5 bg-transparent border-2 border-white text-white rounded-full text-sm font-bold hover:bg-white hover:text-red-600 transition-all">
                        BOOTS
                      </button>
                    </div>
                  </motion.div>
                </div>

                {/* Right side - Scratch card */}
                <motion.div
                  className="flex justify-center lg:justify-end"
                  initial={{ opacity: 0, x: 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6 }}
                  viewport={{ once: true }}
                >
                  <ScratchToReveal
                    width={300}
                    height={300}
                    minScratchPercentage={70}
                    className="flex items-center justify-center overflow-hidden rounded-2xl border-4 border-white shadow-2xl"
                    gradientColors={["#667eea", "#764ba2", "#f093fb"]}
                  >
                    
                    <div className="flex flex-col items-center justify-center p-8 text-center bg-white">
                      <div className="bg-white rounded-xl px-8 py-6 shadow-lg">
                        <div className="text-5xl font-black text-gray-900 tracking-wider">
                          NEWYEAR26
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-gray-900 mb-2">
                        Get Extra 50% OFF
                      </div>
                      <div className="text-sm text-gray-600 font-light">
                        Applicable on sale items only.
                      </div>
                    </div>
                  </ScratchToReveal>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* Reviews Section */}
        <section className="py-12 sm:py-16 md:py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 md:mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-black text-center mb-3 sm:mb-4">
              What Our Customers Say
            </h2>
            <p className="text-base sm:text-lg text-gray-600 text-center max-w-2xl mx-auto">
              Join thousands of happy customers who love shopping with ThreadHome
            </p>
          </div>
          <MarqueeReviews />
        </section>

        {/* CTA Section */}
        
      </main>
      <Footer showProductCatalog={true} />
    </>
  )
}
