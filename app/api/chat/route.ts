import { NextRequest, NextResponse } from "next/server";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ProductContext {
  title?: string;
  brand?: string;
  category?: string;
  price?: number;
  compareAtPrice?: number | null;
  url?: string;
  productSlug?: string;
  deliveryInfo?: string;
  supportInfo?: string;
  specifications?: Array<{ category?: string; specs: Array<{ label: string; value: string }> }>;
  features?: Array<{ title: string; description: string }>;
}

const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
});

// Simple sliding-window per-IP rate limiter (20 requests per 60 seconds)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestTimestampsByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (requestTimestampsByIp.get(ip) ?? []).filter(
    (t) => t > windowStart
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestTimestampsByIp.set(ip, timestamps);
    return true;
  }

  timestamps.push(now);
  requestTimestampsByIp.set(ip, timestamps);

  // Prune old IPs periodically
  if (requestTimestampsByIp.size > 1000) {
    for (const [key, list] of requestTimestampsByIp.entries()) {
      if (list.every((t) => t <= windowStart)) {
        requestTimestampsByIp.delete(key);
      }
    }
  }

  return false;
}

function extractProductSlug(ctx?: ProductContext): string | null {
  if (!ctx) return null;
  if (typeof ctx.productSlug === "string" && ctx.productSlug.trim()) {
    return ctx.productSlug.trim();
  }
  if (typeof ctx.url === "string") {
    const match = ctx.url.match(/\/products\/([^/?#]+)/);
    if (match?.[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    }
  }
  return null;
}

const sanitizeText = (value: unknown, maxLen: number) =>
  typeof value === "string"
    ? value.replace(/[\r\n]+/g, " ").trim().slice(0, maxLen)
    : "";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const forwardedFor = req.headers.get("x-forwarded-for");
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "anonymous";

    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        {
          error:
            "You're sending messages too quickly. Please wait a minute before asking Hob again.",
        },
        { status: 429 }
      );
    }

    let apiKey = (process.env.OPENROUTER_API_KEY || "").trim();
    if (
      (apiKey.startsWith('"') && apiKey.endsWith('"')) ||
      (apiKey.startsWith("'") && apiKey.endsWith("'"))
    ) {
      apiKey = apiKey.slice(1, -1);
    }

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "OpenRouter API key is not configured. Please add OPENROUTER_API_KEY to your .env.local file to enable Hob.",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.messages)) {
      return NextResponse.json(
        { error: "Invalid request payload. 'messages' array is required." },
        { status: 400 }
      );
    }

    const rawMessages: ChatMessage[] = body.messages;
    const rawContext: ProductContext | undefined =
      body.productContext && typeof body.productContext === "object"
        ? body.productContext
        : undefined;

    // Fetch authoritative product details from Sanity instead of trusting client prices/specs
    let verifiedProduct: ProductContext | undefined;
    const productSlug = extractProductSlug(rawContext);
    if (productSlug) {
      try {
        const doc = await sanityClient.fetch<{
          title?: string;
          brand?: string;
          category?: string;
          price?: number;
          compareAtPrice?: number | null;
          specifications?: ProductContext["specifications"];
          features?: ProductContext["features"];
        } | null>(
          `*[_type == "productContent" && slug.current == $slug && isActive == true][0]{
            "title": coalesce(customTitle, shopifyProduct->store.title),
            "brand": brand->name,
            "category": category->name,
            "price": shopifyProduct->store.variants[0]->store.price,
            "compareAtPrice": shopifyProduct->store.variants[0]->store.compareAtPrice,
            specifications[]{ category, specs[]{ label, value } },
            features[]{ title, description }
          }`,
          { slug: productSlug }
        );
        if (doc?.title) {
          verifiedProduct = doc;
        }
      } catch {
        verifiedProduct = undefined;
      }
    }

    const productContext: ProductContext | undefined = verifiedProduct ?? (rawContext?.title
      ? {
          title: sanitizeText(rawContext.title, 120),
          brand: sanitizeText(rawContext.brand, 60) || undefined,
          category: sanitizeText(rawContext.category, 60) || undefined,
        }
      : undefined);

    // Sanitize and limit to the last 6 messages to keep context lean and fast for LFM 1.7B
    const sanitizedMessages = rawMessages
      .slice(-6)
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 600),
      }));

    if (sanitizedMessages.length === 0) {
      return NextResponse.json(
        { error: "No valid messages found in conversation." },
        { status: 400 }
      );
    }

    // Curate top 8 key specifications to avoid overwhelming the 1.7B model
    let formattedSpecs = "";
    if (productContext?.specifications && productContext.specifications.length > 0) {
      const topSpecs: string[] = [];
      for (const group of productContext.specifications) {
        for (const spec of group.specs || []) {
          if (spec.label && spec.value && topSpecs.length < 8) {
            topSpecs.push(`${spec.label}: ${spec.value}`);
          }
        }
      }
      formattedSpecs = topSpecs.join(", ");
    }

    // Curate top 3 features
    let formattedFeatures = "";
    if (productContext?.features && productContext.features.length > 0) {
      formattedFeatures = productContext.features
        .slice(0, 3)
        .map((f) => `• ${f.title}: ${f.description.slice(0, 100)}`)
        .join("\n");
    }

    const saveAmount =
      productContext?.compareAtPrice &&
      productContext.price &&
      productContext.compareAtPrice > productContext.price
        ? productContext.compareAtPrice - productContext.price
        : 0;

    // High-density, optimized system prompt for sub-2s responses on liquid/lfm-3-1.7b
    const systemPromptParts = [
      `You are "Hob", ThreadHome's elite Home Appliances & Consumer Electronics Specialist.`,
      ``,
      `RULES:`,
      `1. DOMAIN RESTRICTION: ONLY discuss home appliances, consumer electronics, and ThreadHome shopping. For anything else, reply: "I'm Hob! 🏠 I strictly assist with home appliances and ThreadHome shopping. How can I help you with an appliance today?"`,
      `2. OUTPUT STYLE: Concise & punchy. 2 to 4 crisp bullet points or short sentences. Never write long essays ("precise not so paras"). Format key specs, model names, and prices in **bold**.`,
      `3. GREETINGS: If user says "hi", "hello", "hey", warmly greet them in 1 sentence and ask how you can help with their appliance shopping.`,
      `4. STORE SECTIONS: Guide customers to the **Specifications** tab below for complete spec tables, the **Features** tab for visual highlights, and the **Reviews** tab for customer feedback.`,
      `5. SALES ADVISORY: Helpful showroom expert. Highlight ThreadHome benefits: **Free Insured Express Delivery (2-4 days)**, **Complimentary 2-Year Warranty**, and **7-Day Easy Returns**.`
    ];

    if (productContext && productContext.title) {
      systemPromptParts.push(
        ``,
        `ACTIVE PRODUCT:`,
        `- Product: ${productContext.title}`,
        productContext.brand ? `- Brand: ${productContext.brand}` : "",
        productContext.category ? `- Category: ${productContext.category}` : "",
        productContext.price
          ? `- Price: ₹${Number(productContext.price).toLocaleString("en-IN")}`
          : "",
        saveAmount > 0
          ? `- Discount: Save ₹${saveAmount.toLocaleString("en-IN")} off MRP today!`
          : "",
        formattedSpecs ? `- Key Specs: ${formattedSpecs}` : "",
        formattedFeatures ? `- Highlights:\n${formattedFeatures}` : ""
      );
    }

    const systemPrompt = systemPromptParts.filter(Boolean).join("\n");

    // Call OpenRouter with liquid/lfm-3-1.7b
    // max_tokens: 850 ensures the model has ample room for internal reasoning + full response
    const requestOrigin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      new URL(req.url).origin ||
      "https://threadhome.vercel.app";

    const openRouterResponse = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": requestOrigin,
          "X-Title": "ThreadHome Appliance Expert (Hob)",
        },
        body: JSON.stringify({
          model: "liquid/lfm-3-1.7b",
          messages: [
            { role: "system", content: systemPrompt },
            ...sanitizedMessages,
          ],
          stream: true,
          temperature: 0.2,
          max_tokens: 850,
        }),
      }
    );

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text().catch(() => "");
      console.error(
        `OpenRouter API error (${openRouterResponse.status}):`,
        errorText
      );

      let message = "Failed to communicate with Hob. Please try again shortly.";
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson?.error?.message) {
          message = errorJson.error.message;
        }
      } catch {
        // Fallback to default message
      }

      return NextResponse.json(
        { error: message },
        {
          status:
            openRouterResponse.status >= 400 && openRouterResponse.status < 500
              ? openRouterResponse.status
              : 502,
        }
      );
    }

    if (!openRouterResponse.body) {
      return NextResponse.json(
        { error: "No response body received from AI provider." },
        { status: 502 }
      );
    }

    // Transform OpenRouter's SSE stream into UTF-8 text chunks
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const upstreamReader = openRouterResponse.body.getReader();

    const stream = new ReadableStream({
      async start(controller) {
        let buffer = "";
        let hasEmittedContent = false;

        try {
          while (true) {
            const { done, value } = await upstreamReader.read();
            if (done) {
              // If stream finished without emitting content (e.g. reasoning token exhaustion)
              if (!hasEmittedContent) {
                const fallbackMessage = productContext?.title
                  ? `The **${productContext.title}** is a standout choice at ThreadHome, protected by our **2-Year Warranty** and **Free Insured Express Delivery**. Check the **Specifications** and **Features** tabs below for deep technical details. How else can I assist?`
                  : `I'm **Hob**, your ThreadHome home appliance expert! How can I assist you with product specifications, savings, or recommendations today?`;
                controller.enqueue(encoder.encode(fallbackMessage));
              }
              controller.close();
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith(":")) continue;

              if (trimmed === "data: [DONE]") {
                if (!hasEmittedContent) {
                  const fallbackMessage = productContext?.title
                    ? `The **${productContext.title}** is a standout choice at ThreadHome, protected by our **2-Year Warranty** and **Free Insured Express Delivery**. Check the **Specifications** and **Features** tabs below for deep technical details. How else can I assist?`
                    : `I'm **Hob**, your ThreadHome home appliance expert! How can I assist you with product specifications, savings, or recommendations today?`;
                  controller.enqueue(encoder.encode(fallbackMessage));
                }
                controller.close();
                return;
              }

              if (trimmed.startsWith("data: ")) {
                try {
                  const json = JSON.parse(trimmed.slice(6));
                  const deltaContent = json.choices?.[0]?.delta?.content;
                  if (deltaContent) {
                    hasEmittedContent = true;
                    controller.enqueue(encoder.encode(deltaContent));
                  }
                } catch {
                  // Ignore partial SSE JSON parse attempts
                }
              }
            }
          }
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Content-Type-Options": "nosniff",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Error in Hob chat route:", error);
    return NextResponse.json(
      { error: "Internal server error while processing chat." },
      { status: 500 }
    );
  }
}
