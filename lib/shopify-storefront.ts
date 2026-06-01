/**
 * Shopify Storefront API Client
 * Used for fetching product media and other public-facing data
 */

interface ShopifyStorefrontConfig {
  domain: string
  storefrontAccessToken: string
}

function getStorefrontConfig(): ShopifyStorefrontConfig {
  const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || process.env.SHOPIFY_STORE_DOMAIN
  const storefrontAccessToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN

  if (!domain) {
    throw new Error('SHOPIFY_STORE_DOMAIN is not defined')
  }

  if (!storefrontAccessToken) {
    throw new Error('SHOPIFY_STOREFRONT_ACCESS_TOKEN is not defined')
  }

  return { domain, storefrontAccessToken }
}

/**
 * Execute a Shopify Storefront API GraphQL query
 */
export async function shopifyStorefrontFetch<T>({
  query,
  variables = {},
}: {
  query: string
  variables?: Record<string, string | number | boolean | null>
}): Promise<T> {
  const { domain, storefrontAccessToken } = getStorefrontConfig()

  const endpoint = `https://${domain}/api/2024-10/graphql.json`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': storefrontAccessToken,
      },
      body: JSON.stringify({ query, variables }),
      next: { revalidate: 60 }, // Cache for 60 seconds
    })

    if (!response.ok) {
      throw new Error(`Shopify Storefront API error: ${response.statusText}`)
    }

    const json = await response.json()

    if (json.errors) {
      throw new Error(json.errors[0].message)
    }

    if (!json.data) {
      throw new Error('No data returned from Shopify API')
    }

    return json.data
  } catch (error) {
    throw error
  }
}

/**
 * Get product media by handle
 */
export async function getProductMediaByHandle(handle: string) {
  const query = `
    query getProductMedia($handle: String!) {
      productByHandle(handle: $handle) {
        id
        title
        media(first: 20) {
          nodes {
            __typename
            ... on MediaImage {
              id
              image {
                url
                altText
                width
                height
              }
            }
            ... on Video {
              id
              sources {
                url
                mimeType
              }
            }
            ... on Model3d {
              id
              sources {
                url
                mimeType
              }
            }
          }
        }
      }
    }
  `

  const data = await shopifyStorefrontFetch<{
    productByHandle: {
      id: string
      title: string
      media: {
        nodes: Array<{
          __typename: string
          id: string
          image?: {
            url: string
            altText: string | null
            width: number
            height: number
          }
          sources?: Array<{
            url: string
            mimeType: string
          }>
        }>
      }
    } | null
  }>({
    query,
    variables: { handle },
  })

  if (!data.productByHandle) {
    return null
  }

  return data.productByHandle
}

/**
 * Get product variants by handle
 */
export async function getProductVariantsByHandle(handle: string) {
  const query = `
    query getProductVariants($handle: String!) {
      product(handle: $handle) {
        id
        title
        variants(first: 100) {
          edges {
            node {
              id
              title
              price {
                amount
                currencyCode
              }
              compareAtPrice {
                amount
                currencyCode
              }
              availableForSale
              selectedOptions {
                name
                value
              }
            }
          }
        }
      }
    }
  `

  const data = await shopifyStorefrontFetch<{
    product: {
      id: string
      title: string
      variants: {
        edges: Array<{
          node: {
            id: string
            title: string
            price: {
              amount: string
              currencyCode: string
            }
            compareAtPrice: {
              amount: string
              currencyCode: string
            } | null
            availableForSale: boolean
            selectedOptions: Array<{
              name: string
              value: string
            }>
          }
        }>
      }
    }
  }>({
    query,
    variables: { handle },
  })

  return data.product
}
