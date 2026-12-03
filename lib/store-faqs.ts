export interface StoreFaqItem {
  question: string
  answer: string
}

/**
 * Canonical FAQ list shared across the About & Support page UI, FAQPage JSON-LD,
 * Homepage answer-first highlights, and /llms.txt for AEO & GEO parity.
 */
export const ABOUT_FAQS: StoreFaqItem[] = [
  {
    question: 'Where is my order?',
    answer:
      'You can track your order status in real-time by visiting the "Orders" page in your account dashboard. We also send email notifications with tracking information once your order ships.',
  },
  {
    question: 'What is your return and warranty policy?',
    answer:
      'We offer a 7-day easy return policy on unused appliances in their original packaging, along with a complimentary 2-year warranty across our home appliance catalog. Contact our support team anytime to initiate a return or claim.',
  },
  {
    question: 'Do you ship internationally?',
    answer:
      'Currently, we ship across India only with free insured express delivery (2-4 business days). We are working on expanding shipping coverage in the future.',
  },
  {
    question: 'Do you include installation and wall-mounting?',
    answer:
      'Yes. Eligible smart TVs and washing machines include scheduled OEM technician installation and demo support within 24–48 hours of delivery.',
  },
  {
    question: 'Can I request a GST tax invoice for my business?',
    answer:
      'Yes. You can configure your 15-digit GSTIN in Account Settings or share it with our support team prior to dispatch for GST Input Tax Credit invoices.',
  },
  {
    question: 'How can I contact support?',
    answer:
      'You can reach our support team by filling out the contact form on this page, emailing us at support@threadhome.in, or calling +91 80 4123 8900 during business hours (Mon-Sat, 9am-7pm IST).',
  },
]
