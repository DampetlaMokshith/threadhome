import { HugeiconsIcon } from "@hugeicons/react";
import { StarIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { TextMorph } from "@/components/ui/text-morph";

export interface RatingBreakdownRow {
  stars: number;
  count: number;
}

export interface Rating04Props {
  breakdown?: RatingBreakdownRow[];
  averageRating?: number;
  totalReviews?: number;
  showSummary?: boolean;
  layout?: "row" | "stacked";
  className?: string;
}

const DEFAULT_BREAKDOWN: RatingBreakdownRow[] = [
  { stars: 5, count: 812 },
  { stars: 4, count: 264 },
  { stars: 3, count: 71 },
  { stars: 2, count: 22 },
  { stars: 1, count: 18 },
];

export default function Rating04({
  breakdown = DEFAULT_BREAKDOWN,
  averageRating,
  totalReviews,
  showSummary = true,
  layout = "row",
  className,
}: Rating04Props) {
  const computedTotal = breakdown.reduce((sum, row) => sum + row.count, 0);
  const total = totalReviews ?? computedTotal;
  const average =
    averageRating ??
    (computedTotal > 0
      ? breakdown.reduce((sum, row) => sum + row.stars * row.count, 0) / computedTotal
      : 0);
  const isStacked = layout === "stacked";

  return (
    <div
      className={cn(
        "bg-background flex w-full max-w-md flex-col gap-6 rounded-2xl border border-black/[0.08] p-6",
        isStacked ? "flex-row items-end gap-4 sm:flex-col sm:items-center sm:gap-6" : "sm:flex-row sm:items-center",
        className
      )}
    >
      {showSummary && (
        <div
          className={cn(
            "flex flex-col items-center justify-center shrink-0",
            isStacked ? "gap-1 sm:gap-1.5" : "gap-1 sm:w-32 sm:shrink-0"
          )}
        >
          <span className="inline-flex items-baseline gap-0.5 leading-none">
            <span
              className={cn(
                "text-foreground font-semibold leading-none tabular-nums tracking-tight",
                isStacked ? "text-4xl sm:text-[54px]" : "text-4xl"
              )}
            >
              <TextMorph>{average.toFixed(1)}</TextMorph>
            </span>
            {isStacked && (
              <span className="text-muted-foreground text-base sm:text-2xl font-medium leading-none">
                /5
              </span>
            )}
          </span>
          <div
            className={cn("flex", isStacked ? "gap-0.5 sm:gap-1 mt-1" : "gap-0.5 mt-0.5")}
            role="img"
            aria-label={`${average.toFixed(1)} out of 5 stars`}
          >
            {Array.from({ length: 5 }, (_, index) => {
              const fill = Math.min(1, Math.max(0, average - index));
              const starSize = isStacked ? "size-3.5 sm:size-[22px]" : "size-4";
              return (
                <span key={index} className={cn("relative", starSize)}>
                  <HugeiconsIcon icon={StarIcon} className={cn("text-muted-foreground/30 absolute inset-0 fill-current", starSize)} />
                  <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                    <HugeiconsIcon icon={StarIcon} className={cn("fill-[#f5b400] text-[#f5b400]", starSize)} />
                  </span>
                </span>
              );
            })}
          </div>
          <span className={cn("text-muted-foreground tabular-nums", isStacked ? "text-sm mt-0.5" : "text-xs")}>
            <TextMorph>{total.toLocaleString()}</TextMorph> {total === 1 ? "review" : "reviews"}
          </span>
        </div>
      )}

      <ul className={cn("flex flex-1 flex-col w-full", isStacked ? "gap-2.5" : "gap-2")}>
        {breakdown.map((row) => {
          const percent = total > 0 ? Math.round((row.count / total) * 100) : 0;
          return (
            <li
              key={row.stars}
              className={cn("flex items-center gap-3", isStacked ? "text-[13px]" : "text-xs")}
            >
              <span
                className={cn(
                  "text-muted-foreground flex items-center gap-0.5 tabular-nums shrink-0",
                  isStacked ? "w-7" : "w-6"
                )}
              >
                {row.stars}
                <HugeiconsIcon icon={StarIcon} className={cn("fill-current", isStacked ? "size-3.5" : "size-3")} aria-hidden />
              </span>
              <div
                className={cn(
                  "bg-muted flex-1 overflow-hidden rounded-full",
                  isStacked ? "h-2.5" : "h-2"
                )}
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${row.stars} star reviews`}
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-300",
                    row.stars >= 4 ? "bg-[#f5b400]" : "bg-muted-foreground/40"
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span
                className={cn(
                  "text-muted-foreground text-right tabular-nums shrink-0",
                  isStacked ? "w-9" : "w-8"
                )}
              >
                {percent}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
