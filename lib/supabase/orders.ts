import { createClient } from '@/lib/supabase/client'

export interface Address {
  name?: string
  address1: string
  address2?: string
  city: string
  province?: string
  province_code?: string
  zip: string
  country: string
  phone?: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  variant_id: string
  product_title: string
  variant_title: string | null
  quantity: number
  price: number
  total: number
  sku: string | null
  image_url: string | null
  vendor: string | null
  product_type: string | null
  fulfillment_status: string | null
}

export interface Order {
  id: string
  user_id: string
  shopify_order_id: string
  order_number: string
  customer_email: string
  customer_name: string
  customer_phone: string | null
  total_amount: number
  subtotal_amount: number
  tax_amount: number
  shipping_amount: number
  discount_amount: number
  currency: string
  financial_status: string
  fulfillment_status: string
  status: string
  payment_status: string
  shipping_address: Address | null
  billing_address: Address | null
  note: string | null
  tags: string | null
  order_date: string
  processed_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  updated_at: string
  items?: OrderItem[]
}

/**
 * Get all orders for the current user
 */
export async function getUserOrders(): Promise<Order[]> {
  try {
    const supabase = createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    const user = session?.user
    if (authError || !user) {
      return []
    }
    
    // Fetch orders with items
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('user_id', user.id)
      .order('order_date', { ascending: false })
    
    if (error) {
      throw error
    }
    
    // Transform the data to match our interface
    type OrderWithItems = Omit<Order, 'items'> & { order_items: OrderItem[] }
    const transformedOrders: Order[] = (orders || []).map((order: OrderWithItems) => {
      const { order_items, ...rest } = order
      return {
        ...rest,
        items: Array.isArray(order_items) ? order_items : []
      }
    })
    
    return transformedOrders
  } catch {
    return []
  }
}

/**
 * Get a single order by ID
 */
export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const supabase = createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    const user = session?.user
    if (authError || !user) {
      return null
    }
    
    // Fetch order with items
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('id', orderId)
      .eq('user_id', user.id)
      .single()
    
    if (error) {
      return null
    }
    
    if (!order) {
      return null
    }
    
    // Transform the data
    type OrderWithItems = Omit<Order, 'items'> & { order_items: OrderItem[] }
    const { order_items, ...rest } = order as OrderWithItems
    const transformedOrder: Order = {
      ...rest,
      items: Array.isArray(order_items) ? order_items : []
    }
    
    return transformedOrder
  } catch {
    return null
  }
}

/**
 * Get order by Shopify order ID
 */
export async function getOrderByShopifyId(shopifyOrderId: string): Promise<Order | null> {
  try {
    const supabase = createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    const user = session?.user
    if (authError || !user) {
      return null
    }
    
    // Fetch order with items
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('shopify_order_id', shopifyOrderId)
      .eq('user_id', user.id)
      .single()
    
    if (error) {
      return null
    }
    
    if (!order) return null
    
    // Transform the data
    type OrderWithItems = Omit<Order, 'items'> & { order_items: OrderItem[] }
    const { order_items, ...rest } = order as OrderWithItems
    const transformedOrder: Order = {
      ...rest,
      items: Array.isArray(order_items) ? order_items : []
    }
    
    return transformedOrder
  } catch {
    return null
  }
}

/**
 * Get order count for user
 */
export async function getOrderCount(): Promise<number> {
  try {
    const supabase = createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    const user = session?.user
    if (authError || !user) {
      return 0
    }
    
    const { count, error } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
    
    if (error) {
      return 0
    }
    
    return count || 0
  } catch {
    return 0
  }
}

/**
 * Get recent orders (last 5)
 */
export async function getRecentOrders(limit: number = 5): Promise<Order[]> {
  try {
    const supabase = createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    const user = session?.user
    if (authError || !user) {
      return []
    }
    
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('user_id', user.id)
      .order('order_date', { ascending: false })
      .limit(limit)
    
    if (error) {
      return []
    }
    
    // Transform the data
    const transformedOrders: Order[] = (orders || []).map(order => ({
      ...order,
      items: order.order_items || []
    }))
    
    return transformedOrders
  } catch {
    return []
  }
}

/**
 * Format order status for display
 */
export function formatOrderStatus(status: string): {
  label: string
  color: string
} {
  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: 'Pending', color: 'yellow' },
    paid: { label: 'Paid', color: 'green' },
    authorized: { label: 'Authorized', color: 'blue' },
    partially_paid: { label: 'Partially Paid', color: 'orange' },
    refunded: { label: 'Refunded', color: 'gray' },
    voided: { label: 'Voided', color: 'red' },
    partially_refunded: { label: 'Partially Refunded', color: 'orange' },
  }
  
  return statusMap[status] || { label: status, color: 'gray' }
}

/**
 * Format fulfillment status for display
 */
export function formatFulfillmentStatus(status: string): {
  label: string
  color: string
} {
  const statusMap: Record<string, { label: string; color: string }> = {
    fulfilled: { label: 'Fulfilled', color: 'green' },
    unfulfilled: { label: 'Unfulfilled', color: 'yellow' },
    partial: { label: 'Partial', color: 'orange' },
    restocked: { label: 'Restocked', color: 'gray' },
  }
  
  return statusMap[status] || { label: status, color: 'gray' }
}

/**
 * Format currency
 */
export function formatCurrency(amount: number, currency: string = 'INR'): string {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount)
}

/**
 * Format date
 */
export function formatOrderDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

/**
 * Calculate estimated delivery date (example: 7 days from order date)
 */
export function getEstimatedDeliveryDate(orderDate: string): string {
  const date = new Date(orderDate)
  date.setDate(date.getDate() + 7) // Add 7 days
  
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}
