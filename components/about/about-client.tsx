'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { VibrantBrandLogo } from '@/components/layout/vibrant-brand-logo'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  StarIcon,
  Location01Icon,
  Call02Icon,
  Mail01Icon,
  ChevronDownIcon,
  Loading03Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea, type ScrollEdgeState } from '@/components/ui/scroll-area'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'
import { submitContactForm } from '@/lib/supabase/contact'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

const helpCategories = [
  'Order Inquiry',
  'Product Support',
  'Returns & Exchange',
  'Partnership',
  'Website Feedback',
  'Other',
] as const

export function AboutClient({ initialProductCount }: { initialProductCount: number }) {
  const [userEmail, setUserEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)
  const [faqScrollEdges, setFaqScrollEdges] = useState<ScrollEdgeState>({
    canScrollUp: false,
    canScrollDown: false,
  })
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    helpCategory: '' as typeof helpCategories[number] | '',
    message: '',
  })

  useEffect(() => {
    const getUserEmail = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        setUserEmail(user.email)
        setFormData((prev) => ({ ...prev, email: user.email || '' }))
      }
    }

    getUserEmail()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.firstName || !formData.lastName || !formData.email || !formData.helpCategory || !formData.message) {
      toast.error('Please fill in all fields')
      return
    }

    setIsSubmitting(true)

    try {
      await submitContactForm({
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        help_category: formData.helpCategory,
        message: formData.message,
      })

      toast.success('Message sent successfully!', {
        description: "We'll get back to you soon.",
      })

      setFormData({
        firstName: '',
        lastName: '',
        email: formData.email,
        helpCategory: '',
        message: '',
      })
    } catch (error) {
      console.error('Error submitting form:', error)
      toast.error('Failed to send message', {
        description: 'Please try again later.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const faqs = [
    {
      question: 'Where is my order?',
      answer: 'You can track your order status in real-time by visiting the "Orders" page in your account dashboard. We also send email notifications with tracking information once your order ships.',
    },
    {
      question: 'What is your return and warranty policy?',
      answer: 'We offer a 7-day easy return policy on unused appliances in their original packaging, along with a complimentary 2-year warranty across our home appliance catalog. Contact our support team anytime to initiate a return or claim.',
    },
    {
      question: 'Do you ship internationally?',
      answer: 'Currently, we ship across India only with free insured express delivery (2-4 business days). We are working on expanding shipping coverage in the future.',
    },
    {
      question: 'Do you include installation and wall-mounting?',
      answer: 'Yes. Eligible smart TVs and washing machines include scheduled OEM technician installation and demo support within 24–48 hours of delivery.',
    },
    {
      question: 'Can I request a GST tax invoice for my business?',
      answer: 'Yes. You can configure your 15-digit GSTIN in Account Settings or share it with our support team prior to dispatch for GST Input Tax Credit invoices.',
    },
    {
      question: 'How can I contact support?',
      answer: 'You can reach our support team by filling out the contact form on this page, emailing us at support@threadhome.in, or calling +91 80 4123 8900 during business hours (Mon-Sat, 9am-7pm IST).',
    },
  ]

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-8 sm:pt-10 pb-16 font-switzer"
      >
        {/* About ThreadHome Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center"
          >
            {/* Left Side - Brand Intro */}
            <div className="lg:col-span-7">
              <h1 className="type-h2 text-foreground font-medium tracking-tight mb-2.5 sm:mb-3">
                ThreadHome
              </h1>
              <p className="type-body sm:type-large-body text-muted-foreground max-w-2xl leading-relaxed">
                ThreadHome is your premier destination for quality home appliances and electronics.
                We curate the best products from top brands to bring comfort and innovation
                to your home.
              </p>
            </div>

            {/* Right Side - Interactive ThreadHome Logo Emblem */}
            <div className="lg:col-span-5 order-first lg:order-last">
              <div className="bg-white px-6 py-2 sm:px-8 sm:py-4 flex items-center justify-center">
                <VibrantBrandLogo
                  variant="standalone"
                  showLabel={false}
                  iconSize={112}
                  className="text-neutral-950"
                />
              </div>
            </div>
          </motion.div>

          {/* Stats01-inspired 4-Column Metrics & Marketplace Ratings Grid */}
          <div className="mt-7 sm:mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-gray-200/80 bg-gray-200/80 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
            <Card className="rounded-none border-0 bg-white py-0 shadow-none">
              <CardContent className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 p-5 sm:p-6">
                <span className="font-medium text-muted-foreground text-sm">
                  Products Available
                </span>
                <span className="font-medium text-xs text-emerald-700 tabular-nums">
                  In Stock
                </span>
                <div className="w-full flex-none font-medium text-3xl text-foreground tabular-nums tracking-tight">
                  {initialProductCount}+
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-none border-0 bg-white py-0 shadow-none">
              <CardContent className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 p-5 sm:p-6">
                <span className="font-medium text-muted-foreground text-sm">
                  Authentic Products
                </span>
                <span className="font-medium text-xs text-emerald-700 tabular-nums">
                  2-Yr Warranty
                </span>
                <div className="w-full flex-none font-medium text-3xl text-foreground tabular-nums tracking-tight">
                  100%
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-none border-0 bg-white py-0 shadow-none">
              <CardContent className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-5 sm:p-6">
                <div className="h-5 flex items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/amazon.svg" alt="Amazon" className="h-5 w-auto object-contain" />
                </div>
                <div className="flex items-center gap-0.5" aria-label="4.8 out of 5 stars on Amazon">
                  {[...Array(5)].map((_, i) => (
                    <HugeiconsIcon key={i} icon={StarIcon} className="size-3.5 fill-[#f5b400] text-[#f5b400]" />
                  ))}
                </div>
                <div className="w-full flex-none font-medium text-3xl text-foreground tabular-nums tracking-tight">
                  4.8 <span className="text-base font-normal text-muted-foreground">/ 5</span>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-none border-0 bg-white py-0 shadow-none">
              <CardContent className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-5 sm:p-6">
                <div className="h-5 flex items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/flip.svg" alt="Flipkart" className="h-5 w-auto object-contain" />
                </div>
                <div className="flex items-center gap-0.5" aria-label="4.7 out of 5 stars on Flipkart">
                  {[...Array(5)].map((_, i) => (
                    <HugeiconsIcon key={i} icon={StarIcon} className="size-3.5 fill-[#f5b400] text-[#f5b400]" />
                  ))}
                </div>
                <div className="w-full flex-none font-medium text-3xl text-foreground tabular-nums tracking-tight">
                  4.7 <span className="text-base font-normal text-muted-foreground">/ 5</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Contact Us Section */}
        <div id="contact" className="scroll-mt-24 mt-12 sm:mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="type-h2 text-foreground mb-2 text-left"
          >
            Contact our team
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="type-body text-gray-600 mb-6 sm:mb-7 text-left max-w-2xl"
          >
            Have questions about an appliance, delivery across India, or warranty support?
            Our specialist team is here to help.
          </motion.p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start">
            {/* Left Side - Address and FAQs */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="min-w-0 relative"
            >
              {/* Top Progressive Blur */}
              <div
                aria-hidden="true"
                className={`hidden lg:block progressive-blur-scroll-top transition-opacity duration-200 ${
                  faqScrollEdges.canScrollUp ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>

              <ScrollArea
                type="always"
                showVerticalButtons
                onScrollEdgeChange={setFaqScrollEdges}
                className="lg:h-[min(500px,calc(100dvh-11rem))] lg:max-h-[min(500px,calc(100dvh-11rem))]"
              >
                <div className="space-y-6 pt-1 pb-6 lg:pr-5">
                  {/* Chat to us */}
                  <div>
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <HugeiconsIcon icon={Mail01Icon} className="h-5 w-5 text-black" />
                      </div>
                      <h3 className="type-large-body text-foreground">Chat to us</h3>
                    </div>
                    <p className="text-gray-600 text-sm mb-1.5">Our friendly team is here to help.</p>
                    <a href="mailto:support@threadhome.in" className="text-black font-medium hover:underline">
                      support@threadhome.in
                    </a>
                  </div>

                  {/* Visit us */}
                  <div>
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <HugeiconsIcon icon={Location01Icon} className="h-5 w-5 text-black" />
                      </div>
                      <h3 className="type-large-body text-foreground">Visit us</h3>
                    </div>
                    <p className="text-gray-600 text-sm mb-1.5">Visit our India showroom &amp; support studio.</p>
                    <p className="text-black font-medium">
                      100 Feet Road, Indiranagar<br />
                      Bengaluru, Karnataka 560038
                    </p>
                  </div>

                  {/* Call us */}
                  <div>
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-10 h-10  flex items-center justify-center">
                        <HugeiconsIcon icon={Call02Icon} className="h-5 w-5 text-black" />
                      </div>
                      <h3 className="type-large-body text-foreground">Call us</h3>
                    </div>
                    <p className="text-gray-600 text-sm mb-1.5">Mon-Sat from 9am to 7pm IST.</p>
                    <a href="tel:+918041238900" className="text-black font-medium hover:underline">
                      +91 80 4123 8900
                    </a>
                  </div>

                  {/* FAQs */}
                  <div>
                    <h3 className="type-title text-foreground mb-3.5">Frequently asked questions</h3>
                    <div className="space-y-3">
                      {faqs.map((faq, index) => (
                        <div key={index} className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs transition-all">
                          <button
                            type="button"
                            onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                            aria-expanded={expandedFaq === index}
                            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors cursor-pointer"
                          >
                            <span className="font-medium text-black">{faq.question}</span>
                            <HugeiconsIcon
                              icon={ChevronDownIcon}
                              className={`h-5 w-5 text-gray-400 transition-transform shrink-0 ${expandedFaq === index ? 'rotate-180' : ''}`}
                            />
                          </button>
                          {expandedFaq === index && (
                            <div className="px-4 pb-4">
                              <p className="text-gray-600 text-sm">{faq.answer}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Bottom Progressive Blur */}
              <div
                aria-hidden="true"
                className={`hidden lg:block progressive-blur-scroll-bottom transition-opacity duration-200 ${
                  faqScrollEdges.canScrollDown ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>
            </motion.div>

            {/* Right Side - White Compact Contact Form - Sticky */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="bg-white p-5 sm:p-6 border border-gray-200/80 rounded-2xl shadow-xs lg:sticky lg:top-20 xl:top-24 lg:self-start"
            >
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                {/* Name Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      First name
                    </label>
                    <SmoothInput
                      type="text"
                      placeholder="First name"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      required
                      fontSize={14}
                      caretClassName="bg-black"
                      wrapperClassName="w-full h-10 bg-white border border-neutral-200 focus-within:border-neutral-900 focus-within:ring-[3px] focus-within:ring-neutral-900/10 rounded-xl px-3.5 flex items-center transition-all shadow-2xs"
                      className="w-full bg-transparent text-sm font-normal text-foreground placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Last name
                    </label>
                    <SmoothInput
                      type="text"
                      placeholder="Last name"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      required
                      fontSize={14}
                      caretClassName="bg-black"
                      wrapperClassName="w-full h-10 bg-white border border-neutral-200 focus-within:border-neutral-900 focus-within:ring-[3px] focus-within:ring-neutral-900/10 rounded-xl px-3.5 flex items-center transition-all shadow-2xs"
                      className="w-full bg-transparent text-sm font-normal text-foreground placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Email
                  </label>
                  <SmoothInput
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!!userEmail}
                    required
                    fontSize={14}
                    caretClassName="bg-black"
                    wrapperClassName={`w-full h-10 border rounded-xl px-3.5 flex items-center transition-all shadow-2xs ${
                      userEmail
                        ? 'bg-neutral-50 border-neutral-200 cursor-not-allowed'
                        : 'bg-white border-neutral-200 focus-within:border-neutral-900 focus-within:ring-[3px] focus-within:ring-neutral-900/10'
                    }`}
                    className={`w-full bg-transparent text-sm font-normal text-foreground placeholder:text-neutral-400 outline-none ${
                      userEmail ? 'cursor-not-allowed text-neutral-500' : ''
                    }`}
                  />
                </div>

                {/* Help Category */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    I need help with...
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {helpCategories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setFormData({ ...formData, helpCategory: category })}
                        className={`px-3 py-2 border rounded-xl text-xs sm:text-[13px] font-medium transition-colors duration-150 cursor-pointer active:scale-[0.97] ${
                          formData.helpCategory === category
                            ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                            : 'bg-white text-neutral-700 border-gray-200/80 hover:border-neutral-400 hover:bg-neutral-50'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Message
                  </label>
                  <textarea
                    placeholder="Tell us more about your inquiry..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={3}
                    className="w-full h-24 px-3.5 py-2.5 bg-white border border-neutral-200 focus:border-neutral-900 focus:ring-[3px] focus:ring-neutral-900/10 focus:outline-none rounded-xl shadow-2xs text-sm text-foreground placeholder:text-neutral-400 resize-none transition-[border-color,box-shadow]"
                    required
                  />
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-neutral-950 text-white hover:bg-neutral-800 rounded-xl h-10 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <HugeiconsIcon icon={Loading03Icon} className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Send Message'
                  )}
                </Button>
              </form>
            </motion.div>
          </div>
        </div>
      </motion.main>
      <Footer />
    </div>
  )
}
