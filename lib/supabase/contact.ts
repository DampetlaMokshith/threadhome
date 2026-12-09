import { createClient } from '@/lib/supabase/client'

export interface ContactSubmission {
  id?: string
  first_name: string
  last_name: string
  email: string
  help_category: 'Order Inquiry' | 'Product Support' | 'Returns & Exchange' | 'Partnership' | 'Website Feedback' | 'Other'
  message: string
  status?: string
  created_at?: string
}

/**
 * Submit a contact form
 */
export async function submitContactForm(data: Omit<ContactSubmission, 'id' | 'status' | 'created_at'>) {
  const firstName = data.first_name?.trim().slice(0, 100) || ''
  const lastName = data.last_name?.trim().slice(0, 100) || ''
  const email = data.email?.trim().toLowerCase().slice(0, 255) || ''
  const message = data.message?.trim().slice(0, 2000) || ''

  if (!firstName || !lastName || !email || !message) {
    throw new Error('All required fields must be filled in')
  }

  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      first_name: firstName,
      last_name: lastName,
      email,
      help_category: data.help_category,
      message,
    }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : 'Failed to submit inquiry')
  }

  return payload.submission as ContactSubmission
}

/**
 * Get user's contact submissions
 */
export async function getUserSubmissions(): Promise<ContactSubmission[]> {
  const supabase = createClient()
  
  const { data: { session }, error: userError } = await supabase.auth.getSession()
  const user = session?.user
  
  if (userError || !user?.email) {
    return []
  }

  const { data, error } = await supabase
    .from('contact_submissions')
    .select('*')
    .eq('email', user.email)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}
