export { cn } from "cn"

const UPPERCASE_TOKENS = new Set(["lg", "tv", "4k", "8k", "uhd", "qled", "oled", "led", "ac", "bee", "gst"])

/** Format brand/category names in consistent Title Case while preserving acronyms like LG and TV. */
export function formatDisplayLabel(value?: string | null): string {
  if (!value) return ""
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase()
      if (UPPERCASE_TOKENS.has(lower)) return word.toUpperCase()
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join(" ")
}
