// Shopify Webhook Types

export interface ShopifyAddress {
  first_name: string
  last_name: string
  address1: string
  address2?: string
  city: string
  province: string
  country: string
  zip: string
  phone?: string
  company?: string
}

export interface ShopifyLineItem {
  id: number
  variant_id: number
  product_id: number
  title: string
  quantity: number
  price: string
  sku?: string
  variant_title?: string
  vendor?: string
  fulfillment_status?: string
  name: string
  properties?: Array<{
    name: string
    value: string
  }>
}

export interface ShopifyCustomer {
  id: number
  email: string
  first_name: string
  last_name: string
  phone?: string
  created_at: string
  updated_at: string
  orders_count: number
  total_spent: string
  tags?: string
}

export interface ShopifyOrder {
  id: number
  email: string
  created_at: string
  updated_at: string
  number: number
  order_number: number
  name: string
  total_price: string
  subtotal_price: string
  total_tax: string
  currency: string
  financial_status: string
  fulfillment_status?: string
  customer: ShopifyCustomer
  billing_address: ShopifyAddress
  shipping_address: ShopifyAddress
  line_items: ShopifyLineItem[]
  payment_gateway_names?: string[]
  note?: string
  tags?: string
  confirmed: boolean
  test: boolean
  cancelled_at?: string
  cancel_reason?: string
}

export interface ShopifyOrderCreateWebhook {
  id: number
  admin_graphql_api_id: string
  email: string
  created_at: string
  updated_at: string
  total_price: string
  subtotal_price: string
  total_tax: string
  currency: string
  financial_status: string
  fulfillment_status?: string
  customer: ShopifyCustomer
  billing_address: ShopifyAddress
  shipping_address: ShopifyAddress
  line_items: ShopifyLineItem[]
  order_number: number
  name: string
}

export type ShopifyOrderUpdateWebhook = ShopifyOrderCreateWebhook

export type ShopifyOrderPaidWebhook = ShopifyOrderCreateWebhook

export interface ShopifyOrderFulfilledWebhook extends ShopifyOrderCreateWebhook {
  fulfillment_status: string
}

export interface ShopifyOrderCancelledWebhook extends ShopifyOrderCreateWebhook {
  cancelled_at: string
  cancel_reason?: string
}

export interface ShopifyCheckoutCreateWebhook {
  id: number
  token: string
  created_at: string
  updated_at: string
  completed_at?: string
  email: string
  customer?: ShopifyCustomer
  line_items: ShopifyLineItem[]
  total_price: string
  subtotal_price: string
  currency: string
}

// Webhook Topic Types
export type ShopifyWebhookTopic =
  | 'orders/create'
  | 'orders/updated'
  | 'orders/paid'
  | 'orders/fulfilled'
  | 'orders/cancelled'
  | 'checkouts/create'
  | 'checkouts/update'
  | 'customers/create'
  | 'customers/update'

// Response types for webhook handlers
export interface WebhookResponse {
  success: boolean
  message: string
  data?: Record<string, unknown>
  error?: string
}
