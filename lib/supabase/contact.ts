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
  const supabase = createClient()

  const { data: submission, error } = await supabase
    .from('contact_submissions')
    .insert({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      help_category: data.help_category,
      message: data.message,
      status: 'new'
    })
    .select()
    .single()

  if (error) throw error
  return submission
}

/**
 * Get user's contact submissions
 */
export async function getUserSubmissions(): Promise<ContactSubmission[]> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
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
