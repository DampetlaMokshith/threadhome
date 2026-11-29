'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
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
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'
import { Separator } from '@/components/ui/separator'
import { submitContactForm } from '@/lib/supabase/contact'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

const RULED_PAPER_TEXTAREA_STYLE: React.CSSProperties = {
  lineHeight: '30px',
  backgroundAttachment: 'local',
  backgroundImage: [
    'repeating-linear-gradient(to bottom, #faf8f2 0px, #faf8f2 29px, transparent 29px, transparent 30px)',
    'repeating-linear-gradient(to right, rgba(23, 23, 23, 0.2) 0px, rgba(23, 23, 23, 0.2) 5px, transparent 5px, transparent 9px)',
  ].join(', '),
}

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
        className="pt-3 sm:pt-4 pb-12"
      >
        {/* About ThreadHome Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center"
          >
            {/* Left Side - Info */}
            <div>
              <div className="mb-4 sm:mb-5">
                <h1 className="type-h2 text-foreground mb-2 sm:mb-3">
                  ThreadHome
                </h1>
                <p className="type-body sm:type-large-body text-gray-700">
                  ThreadHome is your premier destination for quality home appliances and electronics.
                  We curate the best products from top brands to bring comfort and innovation
                  to your home.
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-5">
                <div className="bg-gray-50 p-3.5 sm:p-4 border border-gray-200 rounded-xl">
                  <div className="type-title sm:type-h2 text-foreground mb-1 tabular-nums">{initialProductCount}+</div>
                  <div className="text-xs sm:text-sm text-gray-600">Products Available</div>
                </div>
                <div className="bg-gray-50 p-3.5 sm:p-4 border border-gray-200 rounded-xl">
                  <div className="type-title sm:type-h2 text-foreground mb-1">100%</div>
                  <div className="text-xs sm:text-sm text-gray-600">Authentic Products</div>
                </div>
              </div>

              {/* Ratings */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-16 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/amazon.svg" alt="Amazon" className="h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <HugeiconsIcon key={i} icon={StarIcon} className="h-4 w-4 fill-black text-black" />
                    ))}
                    <span className="ml-2 text-sm font-medium text-gray-700 tabular-nums">4.8/5</span>
                  </div>
                </div>
                <div className="flex items-center gap-0">
                  <div className="h-6 w-10 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/flip.svg" alt="Flipkart" className="h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <HugeiconsIcon key={i} icon={StarIcon} className="h-4 w-4 fill-black text-black" />
                    ))}
                    <span className="ml-2 text-sm font-medium text-gray-700 tabular-nums">4.7/5</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Image/Visual */}
            <div className="relative order-first lg:order-last">
              <div className="h-36 sm:h-48 lg:h-52 relative overflow-hidden bg-white flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/threadhome.svg"
                  alt="ThreadHome Logo"
                  className="h-32 sm:h-44 lg:h-48 w-auto object-contain"
                />
              </div>
            </div>
          </motion.div>
        </div>

        <Separator className="my-6 sm:my-8" />

        {/* Contact Us Section */}
        <div id="contact" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
              className="min-w-0"
            >
              <div className="lg:max-h-[min(540px,calc(100dvh-11rem))] lg:overflow-y-auto lg:pr-4">
                <div className="space-y-7 pb-2">
                  {/* Chat to us */}
                  <div>
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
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
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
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
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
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
              </div>
            </motion.div>

            {/* Right Side - 3D Paper Contact Form - Sticky */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="bg-[#fcfbf7] p-5 sm:p-7 border border-[#e3dfd5] rounded-2xl lg:sticky lg:top-20 xl:top-24 lg:self-start shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_0_-2px_#f6f4ee,0_4px_0_-1px_#dfdacf,0_8px_0_-4px_#efece3,0_8px_0_-3px_#d8d3c7,0_18px_34px_-12px_rgba(24,24,27,0.14)]"
            >
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Name Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-black mb-1.5">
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
                      wrapperClassName="w-full h-10 bg-[#f7f5ef]/85 focus-within:bg-white border-0 border-b-2 border-dashed border-b-neutral-300/95 focus-within:border-solid focus-within:border-b-neutral-900 rounded-t-lg px-3 flex items-center transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.05),0_1px_0_rgba(255,255,255,0.9)]"
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-black mb-1.5">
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
                      wrapperClassName="w-full h-10 bg-[#f7f5ef]/85 focus-within:bg-white border-0 border-b-2 border-dashed border-b-neutral-300/95 focus-within:border-solid focus-within:border-b-neutral-900 rounded-t-lg px-3 flex items-center transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.05),0_1px_0_rgba(255,255,255,0.9)]"
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-black mb-1.5">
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
                    wrapperClassName={`w-full h-10 border-0 border-b-2 border-dashed rounded-t-lg px-3 flex items-center transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.04),0_1px_0_rgba(255,255,255,0.9)] ${
                      userEmail
                        ? 'bg-[#f2efe6]/70 border-b-neutral-300/80 cursor-not-allowed'
                        : 'bg-[#f7f5ef]/85 focus-within:bg-white border-b-neutral-300/95 focus-within:border-solid focus-within:border-b-neutral-900'
                    }`}
                    className={`w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none ${
                      userEmail ? 'cursor-not-allowed text-neutral-600' : ''
                    }`}
                  />
                </div>

                {/* Help Category */}
                <div>
                  <label className="block text-sm font-medium text-black mb-2">
                    I need help with...
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {helpCategories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setFormData({ ...formData, helpCategory: category })}
                        className={`px-4 py-2.5 border rounded-xl text-sm font-medium transition-all cursor-pointer ${
                          formData.helpCategory === category
                            ? 'bg-neutral-900 text-white border-neutral-950 border-b-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_6px_rgba(0,0,0,0.16)]'
                            : 'bg-white text-neutral-700 border-[#dfdacf] border-b-[3px] shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] hover:-translate-y-[1px] hover:border-neutral-400 active:translate-y-[1px]'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message - Ruled Dashed Paper Lines */}
                <div>
                  <label className="block text-sm font-medium text-black mb-1.5">
                    Message
                  </label>
                  <textarea
                    placeholder="Tell us more about your inquiry..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={5}
                    style={RULED_PAPER_TEXTAREA_STYLE}
                    className="w-full h-[154px] px-3.5 pt-[1px] pb-2 bg-[#faf8f2] border border-[#dfdacf] border-b-2 border-b-neutral-300 focus:border-neutral-900 focus:border-b-neutral-900 focus:outline-none rounded-xl shadow-[inset_0_2px_5px_rgba(0,0,0,0.05),0_1px_0_rgba(255,255,255,0.9)] text-sm text-neutral-900 placeholder:text-neutral-400 resize-none transition-colors"
                    required
                  />
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-neutral-950 text-white hover:bg-neutral-800 rounded-xl border border-black shadow-[0_3px_0_#000000,0_8px_16px_-6px_rgba(0,0,0,0.25)] active:translate-y-[2px] active:shadow-[0_1px_0_#000000] transition-all cursor-pointer"
                  size="lg"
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
