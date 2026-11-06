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
import { ScrollArea } from '@/components/ui/scroll-area'
import { getTotalProductCountQuery } from '@/sanity/lib/queries'
import { fetchSanity } from '@/sanity/lib/fetch'
import { submitContactForm } from '@/lib/supabase/contact'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

const helpCategories = [
  'Order Inquiry',
  'Product Support',
  'Returns & Exchange',
  'Partnership',
  'Website Feedback',
  'Other'
] as const

export default function AboutPage() {
  const [totalProducts, setTotalProducts] = useState<number>(0)
  const [userEmail, setUserEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    helpCategory: '' as typeof helpCategories[number] | '',
    message: ''
  })

  useEffect(() => {
    // Fetch total products
    const fetchProductCount = async () => {
      try {
        const count = await fetchSanity<number>(getTotalProductCountQuery)
        setTotalProducts(count)
      } catch (error) {
        console.error('Error fetching product count:', error)
      }
    }

    // Get user email
    const getUserEmail = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        setUserEmail(user.email)
        setFormData(prev => ({ ...prev, email: user.email || '' }))
      }
    }

    fetchProductCount()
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
        message: formData.message
      })

      toast.success('Message sent successfully!', {
        description: 'We\'ll get back to you soon.'
      })

      // Reset form (except email)
      setFormData({
        firstName: '',
        lastName: '',
        email: formData.email,
        helpCategory: '',
        message: ''
      })
    } catch (error) {
      console.error('Error submitting form:', error)
      toast.error('Failed to send message', {
        description: 'Please try again later.'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const faqs = [
    {
      question: 'Where is my order?',
      answer: 'You can track your order status in real-time by visiting the "Orders" page in your account dashboard. We also send email notifications with tracking information once your order ships.'
    },
    {
      question: 'What is your return policy?',
      answer: 'We offer a 30-day return policy for most items. Products must be unused, in original packaging, and in resalable condition. Please contact our support team to initiate a return.'
    },
    {
      question: 'Do you ship internationally?',
      answer: 'Currently, we ship within India only. We\'re working on expanding our shipping coverage to international locations in the near future.'
    },
    {
      question: 'How can I contact support?',
      answer: 'You can reach our support team by filling out the contact form on this page, emailing us at hi@threadstore.com, or calling us at +1(555) 000-0000 during business hours (Mon-Fri, 8am-5pm).'
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-8 sm:pt-10 pb-12"
      >
        {/* About ThreadHome Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center"
          >
            {/* Left Side - Info */}
            <div>
              <div className="flex items-start gap-4 mb-6">
            
                <div>
                  <h1 className="type-h2 text-foreground mb-4 sm:mb-6">
                    ThreadHome
                  </h1>
                  <p className="type-large-body text-gray-700">
                    ThreadHome is your premier destination for quality home appliances and electronics. 
                    We curate the best products from top brands to bring comfort and innovation 
                    to your home.
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 sm:gap-6 mb-6">
                <div className="bg-gray-50 p-4 sm:p-6 border border-gray-200 rounded-xl">
                  <div className="type-h2 text-foreground mb-2">{totalProducts}+</div>
                  <div className="text-sm sm:text-base text-gray-600">Products Available</div>
                </div>
                <div className="bg-gray-50 p-4 sm:p-6 border border-gray-200 rounded-xl">
                  <div className="type-h2 text-foreground mb-2">100%</div>
                  <div className="text-sm sm:text-base text-gray-600">Authentic Products</div>
                </div>
              </div>

              {/* Ratings */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-16 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/amazon.svg" alt="Amazon" className="h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <HugeiconsIcon key={i} icon={StarIcon} className="h-4 w-4 fill-black text-black-400" />
                    ))}
                    <span className="ml-2 text-sm font-medium text-gray-700">4.8/5</span>
                  </div>
                </div>
                <div className="flex items-center gap-0">
                  <div className="h-6 w-10 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/flip.svg" alt="Flipkart" className="h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <HugeiconsIcon key={i} icon={StarIcon} className="h-4 w-4 fill-black text-black-400" />
                    ))}
                    <span className="ml-2 text-sm font-medium text-gray-700">4.7/5</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Image/Visual */}
            <div className="relative order-first lg:order-last">
              <div className="aspect-square relative  overflow-hidden bg-white flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src="/threadhome.svg" 
                  alt="ThreadHome Logo" 
                  className="w-48 h-48 sm:w-128 sm:h-72 "
                />
              </div>
            </div>
          </motion.div>
        </div>

        <Separator className="mb-12" />

        {/* Contact Us Section */}
        <div id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="type-h2 text-foreground mb-4 text-left"
          >
            Contact our team
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="type-body text-gray-600 mb-12 text-left max-w-10xl mx-auto"
          >
            Got any questions about the product or scaling on our platform? We&apos;re here to help. 
            Chat to our friendly team 24/7.
          </motion.p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Left Side - Address and FAQs */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="h-full"
            >
              <ScrollArea className="lg:h-[800px] pr-4">
                <div className="space-y-8">
                  {/* Chat to us */}
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                        <HugeiconsIcon icon={Mail01Icon} className="h-5 w-5 text-black" />
                      </div>
                      <h3 className="type-large-body text-foreground">Chat to us</h3>
                    </div>
                    <p className="text-gray-600 text-sm mb-2">Our friendly team is here to help.</p>
                    <a href="mailto:hi@threadstore.com" className="text-black font-medium hover:underline">
                      hi@threadstore.com
                    </a>
                  </div>

              {/* Visit us */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <HugeiconsIcon icon={Location01Icon} className="h-5 w-5 text-black" />
                  </div>
                  <h3 className="type-large-body text-foreground">Visit us</h3>
                </div>
                <p className="text-gray-600 text-sm mb-2">Come say hello at our office HQ.</p>
                <p className="text-black font-medium">
                  100 Smith Street<br />
                  Collingwood VIC 3066 AU
                </p>
              </div>

              {/* Call us */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <HugeiconsIcon icon={Call02Icon} className="h-5 w-5 text-black" />
                  </div>
                  <h3 className="type-large-body text-foreground">Call us</h3>
                </div>
                <p className="text-gray-600 text-sm mb-2">Mon-Fri from 8am to 5pm.</p>
                <a href="tel:+15550000000" className="text-black font-medium hover:underline">
                  +1(555) 000-0000
                </a>
              </div>

              {/* FAQs */}
              <div>
                <h3 className="type-title text-foreground mb-4">Frequently asked questions</h3>
                <div className="space-y-3">
                  {faqs.map((faq, index) => (
                    <div key={index} className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs transition-all">
                      <button
                        onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
                      >
                        <span className="font-medium text-black">{faq.question}</span>
                        <HugeiconsIcon icon={ChevronDownIcon}
                          className={`h-5 w-5 text-gray-400 transition-transform ${
                            expandedFaq === index ? 'rotate-180' : ''
                          }`}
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
            </motion.div>

            {/* Right Side - Contact Form - Sticky */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="bg-gray-50 p-8 border border-gray-200 rounded-2xl lg:sticky lg:top-24 lg:self-start shadow-xs"
            >
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {/* Name Fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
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
                      wrapperClassName="w-full h-10 bg-white border border-gray-300 focus-within:border-black rounded-lg px-3 flex items-center transition-colors shadow-2xs"
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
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
                      wrapperClassName="w-full h-10 bg-white border border-gray-300 focus-within:border-black rounded-lg px-3 flex items-center transition-colors shadow-2xs"
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-black mb-2">
                    Email
                  </label>
                  <SmoothInput
                    type="email"
                    placeholder="you@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!!userEmail}
                    required
                    fontSize={14}
                    caretClassName="bg-black"
                    wrapperClassName={`w-full h-10 border rounded-lg px-3 flex items-center transition-colors shadow-2xs ${
                      userEmail ? 'bg-gray-100 border-gray-200 cursor-not-allowed' : 'bg-white border-gray-300 focus-within:border-black'
                    }`}
                    className={`w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none ${
                      userEmail ? 'cursor-not-allowed text-neutral-500' : ''
                    }`}
                  />
                </div>

                {/* Help Category */}
                <div>
                  <label className="block text-sm font-medium text-black mb-2">
                    I need help with...
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {helpCategories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setFormData({ ...formData, helpCategory: category })}
                        className={`px-4 py-2.5 border rounded-lg text-sm shadow-xs font-medium transition-colors ${
                          formData.helpCategory === category
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-black'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-black mb-2">
                    Message
                  </label>
                  <textarea
                    placeholder="Tell us more about your inquiry..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={5}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent resize-none"
                    required
                  />
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-black text-white hover:bg-gray-800 rounded-lg"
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
