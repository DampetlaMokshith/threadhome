'use client'

import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Add01Icon,
  Remove01Icon,
  RefreshIcon,
  ChartLineData02Icon,
} from '@hugeicons/core-free-icons'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { TextMorph } from '@/components/ui/text-morph'
import { cn } from '@/lib/utils'

type Timeframe = 'Week' | 'Month' | 'Year'

const TIMEFRAMES: readonly Timeframe[] = ['Week', 'Month', 'Year']

interface PricePoint {
  index: number
  label: string
  price: number
}

interface PriceRangeChartProps {
  productId: string
  productTitle: string
  price: number
  compareAtPrice?: number | null
  brandName?: string
  className?: string
}

/** Deterministic FNV-1a 32-bit hash so every product keeps a stable unique curve. */
function hashString(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** Mulberry32 deterministic PRNG seeded per product + timeframe. */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function formatInrCompact(value: number): string {
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2).replace(/\.00$/, '')}L`
  }
  if (value >= 1000) {
    const k = value / 1000
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}K`
  }
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

function formatDeltaPct(target: number, current: number): string {
  const pct = ((target - current) / Math.max(1, current)) * 100
  return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`
}

const DAY_MS = 24 * 60 * 60 * 1000
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatClockTime(date: Date): string {
  const hours24 = date.getHours()
  const mins = String(date.getMinutes()).padStart(2, '0')
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${mins} ${period}`
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function generateProductPriceHistory(
  seedKey: string,
  currentPrice: number,
  compareAtPrice: number | null | undefined,
  timeframe: Timeframe,
  referenceMs: number | null
): { points: PricePoint[]; xTicks: Array<{ index: number; label: string }> } {
  const safeCurrent = Math.max(100, Math.round(currentPrice || 1000))
  const hasCompare = Boolean(compareAtPrice && compareAtPrice > safeCurrent)
  const mrpCeiling = hasCompare
    ? Math.round(compareAtPrice!)
    : Math.round(safeCurrent * 1.14)

  const config = {
    Week: {
      count: 43,
      windowMs: 6 * DAY_MS,
      volatility: 0.018,
      tickCount: 7,
      startMultiplier: hasCompare ? 1.04 : 1.03,
    },
    Month: {
      count: 46,
      windowMs: 30 * DAY_MS,
      volatility: 0.024,
      tickCount: 6,
      startMultiplier: hasCompare ? 1.09 : 1.06,
    },
    Year: {
      count: 53,
      windowMs: 364 * DAY_MS,
      volatility: 0.03,
      tickCount: 7,
      startMultiplier: hasCompare ? Math.min(1.22, mrpCeiling / safeCurrent) : 1.12,
    },
  }[timeframe]

  const seed = hashString(`${seedKey}:${timeframe}:${safeCurrent}`)
  const rng = createSeededRng(seed)

  // Generate smooth mean-reverting random walk ending exactly at today's real price
  const rawSeries: number[] = []
  let priceCursor = safeCurrent * (config.startMultiplier + (rng() - 0.5) * 0.05)
  const waveFreq = 1.6 + rng() * 2.2
  const wavePhase = rng() * Math.PI * 2
  const minFloor = Math.round(safeCurrent * (timeframe === 'Week' ? 0.91 : timeframe === 'Month' ? 0.86 : 0.82))
  const maxCeiling = Math.round(
    Math.max(mrpCeiling * 1.04, safeCurrent * (timeframe === 'Year' ? 1.24 : 1.15))
  )

  for (let i = 0; i < config.count; i++) {
    const progress = i / (config.count - 1)
    if (i === config.count - 1) {
      rawSeries.push(safeCurrent)
      break
    }

    const seasonalPull = Math.sin(progress * Math.PI * waveFreq + wavePhase) * safeCurrent * 0.014
    const stepNoise = (rng() - 0.49) * safeCurrent * config.volatility * 2.1
    // Gently gravitate back toward safeCurrent near the end of the timeline
    const targetAnchor = safeCurrent * (1 + (1 - progress) * (config.startMultiplier - 1) * 0.6)
    const meanPull = (targetAnchor - priceCursor) * (0.08 + progress * 0.22)

    priceCursor = Math.min(maxCeiling, Math.max(minFloor, priceCursor + stepNoise + seasonalPull + meanPull))
    // Blend final 4 points smoothly into actual current price
    if (i >= config.count - 5) {
      const endBlend = (i - (config.count - 6)) / 5
      priceCursor = priceCursor * (1 - endBlend * 0.65) + safeCurrent * (endBlend * 0.65)
    }
    rawSeries.push(Math.round(priceCursor / 10) * 10)
  }

  // Compute monotonically non-future calendar timestamps anchored to current local clock
  const endDate = referenceMs !== null ? new Date(referenceMs) : null
  const getPointDate = (idx: number): Date | null => {
    if (referenceMs === null) return null
    const fracFromEnd = (config.count - 1 - idx) / Math.max(1, config.count - 1)
    return new Date(referenceMs - fracFromEnd * config.windowMs)
  }

  const labelStep = (config.count - 1) / (config.tickCount - 1)
  const xTicks = Array.from({ length: config.tickCount }, (_, tIdx) => {
    const pointIdx = Math.round(tIdx * labelStep)
    if (tIdx === config.tickCount - 1) {
      return { index: pointIdx, label: 'Today' }
    }
    const tickDate = getPointDate(pointIdx)
    if (!tickDate || !endDate) {
      return { index: pointIdx, label: '' }
    }
    if (timeframe === 'Week') {
      return { index: pointIdx, label: SHORT_DAYS[tickDate.getDay()] }
    }
    if (timeframe === 'Month') {
      return { index: pointIdx, label: `${SHORT_MONTHS[tickDate.getMonth()]} ${tickDate.getDate()}` }
    }
    const monthLabel = SHORT_MONTHS[tickDate.getMonth()]
    const yearSuffix = tickDate.getFullYear() !== endDate.getFullYear()
      ? ` '${String(tickDate.getFullYear()).slice(-2)}`
      : ''
    return { index: pointIdx, label: `${monthLabel}${yearSuffix}` }
  })

  const points: PricePoint[] = rawSeries.map((val, idx) => {
    const pointDate = getPointDate(idx)
    if (!pointDate || !endDate) {
      return { index: idx, label: idx === config.count - 1 ? 'Current' : '', price: val }
    }
    const monthDay = `${SHORT_MONTHS[pointDate.getMonth()]} ${pointDate.getDate()}`
    const timeStr = formatClockTime(pointDate)
    const isToday = isSameCalendarDay(pointDate, endDate)

    let label: string
    if (timeframe === 'Week') {
      label = isToday
        ? `Today · ${timeStr}`
        : `${SHORT_DAYS[pointDate.getDay()]}, ${monthDay} · ${timeStr}`
    } else if (timeframe === 'Month') {
      label = isToday ? `Today · ${timeStr}` : `${monthDay} · ${timeStr}`
    } else {
      label = isToday
        ? `Today · ${timeStr}`
        : `${monthDay}, ${pointDate.getFullYear()}`
    }

    return { index: idx, label, price: val }
  })

  return { points, xTicks }
}

export function PriceRangeChart({
  productId,
  productTitle,
  price,
  compareAtPrice,
  brandName,
  className,
}: PriceRangeChartProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('Month')
  const [zoomPadPct, setZoomPadPct] = useState<number>(0.18)
  const [rangeOffsets, setRangeOffsets] = useState<{ low: number; high: number }>({
    low: 0,
    high: 0,
  })
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const [chartWidth, setChartWidth] = useState<number>(960)
  const [nowMs, setNowMs] = useState<number | null>(null)
  const chartWrapRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)

  // Anchor chart dates to the visitor's real local clock after mount to stay hydration-safe
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => setNowMs(Date.now()))
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  // Keep SVG coordinate space 1:1 with rendered DOM width so mobile & desktop text stay razor-sharp
  useEffect(() => {
    const el = chartWrapRef.current
    if (!el) return

    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width)
      if (next > 0) setChartWidth(next)
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { points, xTicks } = useMemo(
    () => generateProductPriceHistory(productId || productTitle, price, compareAtPrice, timeframe, nowMs),
    [productId, productTitle, price, compareAtPrice, timeframe, nowMs]
  )

  const stats = useMemo(() => {
    const prices = points.map((p) => p.price)
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const avg = Math.round(prices.reduce((acc, v) => acc + v, 0) / prices.length)
    return { min, max, avg }
  }, [points])

  // Target low/high bounds (user-adjustable via +/- buttons, reset when timeframe changes)
  const targetStep = useMemo(() => Math.max(50, Math.round((stats.max - stats.min) * 0.08 / 50) * 50 || 250), [stats.max, stats.min])

  const selectedLow = useMemo(() => {
    const raw = stats.min + rangeOffsets.low
    return Math.max(100, Math.min(raw, stats.max + rangeOffsets.high - targetStep))
  }, [stats.min, stats.max, rangeOffsets.low, rangeOffsets.high, targetStep])

  const selectedHigh = useMemo(() => {
    const raw = stats.max + rangeOffsets.high
    return Math.max(selectedLow + targetStep, raw)
  }, [stats.max, rangeOffsets.high, selectedLow, targetStep])

  // Chart Y domain incorporating selected bounds + zoom padding
  const domain = useMemo(() => {
    const dataMin = Math.min(stats.min, selectedLow)
    const dataMax = Math.max(stats.max, selectedHigh)
    const span = Math.max(100, dataMax - dataMin)
    const pad = span * zoomPadPct
    const yMin = Math.max(0, Math.floor((dataMin - pad) / 50) * 50)
    const yMax = Math.ceil((dataMax + pad) / 50) * 50
    return { yMin, yMax: Math.max(yMin + 100, yMax) }
  }, [stats.min, stats.max, selectedLow, selectedHigh, zoomPadPct])

  // Dynamic 1:1 SVG coordinate system matched to actual container width for true mobile responsiveness
  const isCompact = chartWidth < 640
  const SVG_W = Math.max(300, chartWidth)
  const SVG_H = isCompact ? 185 : 220
  const PAD_L = isCompact ? 6 : 10
  const PAD_R = isCompact ? 76 : 112
  const PAD_T = 16
  const PAD_B = 26
  const PLOT_W = Math.max(160, SVG_W - PAD_L - PAD_R)
  const PLOT_H = SVG_H - PAD_T - PAD_B
  const HIST_X = SVG_W - PAD_R + (isCompact ? 8 : 12)
  const HIST_W = isCompact ? 22 : 42

  const getX = useCallback(
    (idx: number) => PAD_L + (idx / Math.max(1, points.length - 1)) * PLOT_W,
    [PAD_L, points.length, PLOT_W]
  )

  const getY = useCallback(
    (val: number) => {
      const ratio = (val - domain.yMin) / Math.max(1, domain.yMax - domain.yMin)
      return PAD_T + PLOT_H - ratio * PLOT_H
    },
    [domain.yMin, domain.yMax, PLOT_H]
  )

  const linePath = useMemo(() => {
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(pt.index).toFixed(1)} ${getY(pt.price).toFixed(1)}`)
      .join(' ')
  }, [points, getX, getY])

  // Right-edge price distribution histogram buckets (18 horizontal bands)
  const histogramBins = useMemo(() => {
    const binCount = 18
    const counts = new Array<number>(binCount).fill(0)
    const span = Math.max(1, domain.yMax - domain.yMin)

    for (const pt of points) {
      const normalized = (pt.price - domain.yMin) / span
      const binIdx = Math.min(binCount - 1, Math.max(0, Math.floor(normalized * binCount)))
      counts[binIdx]++
    }
    const maxCount = Math.max(1, ...counts)
    const binHeight = PLOT_H / binCount

    return counts.map((count, idx) => {
      const binLow = domain.yMin + (idx / binCount) * span
      const binHigh = domain.yMin + ((idx + 1) / binCount) * span
      const midPrice = (binLow + binHigh) / 2
      const inRange = midPrice >= selectedLow && midPrice <= selectedHigh
      const y = PAD_T + PLOT_H - (idx + 1) * binHeight
      const width = count === 0 ? 3 : Math.max(5, (count / maxCount) * HIST_W)
      return { idx, y, height: Math.max(2, binHeight - 1.5), width, inRange }
    })
  }, [points, domain.yMin, domain.yMax, selectedLow, selectedHigh, PLOT_H, HIST_W])

  const yTicks = useMemo(() => {
    const steps = 4
    const list: Array<{ value: number; y: number }> = []
    for (let i = 0; i <= steps; i++) {
      const val = Math.round(domain.yMin + ((domain.yMax - domain.yMin) * i) / steps)
      list.push({ value: val, y: getY(val) })
    }
    return list
  }, [domain.yMin, domain.yMax, getY])

  const rangeTopY = getY(selectedHigh)
  const rangeBottomY = getY(selectedLow)
  const rangeMidY = (rangeTopY + rangeBottomY) / 2

  const safeCurrent = Math.max(100, Math.round(price || 1000))
  const lowPct = formatDeltaPct(selectedLow, safeCurrent)
  const highPct = formatDeltaPct(selectedHigh, safeCurrent)
  const rangeCards = [
    {
      key: 'low' as const,
      label: 'Low price',
      value: selectedLow,
      pctLabel: lowPct,
      pctTone: 'text-rose-600',
      onIncrease: () => setRangeOffsets((prev) => ({ ...prev, low: prev.low + targetStep })),
      onDecrease: () => setRangeOffsets((prev) => ({ ...prev, low: prev.low - targetStep })),
    },
    {
      key: 'high' as const,
      label: 'High price',
      value: selectedHigh,
      pctLabel: highPct,
      pctTone: 'text-emerald-600',
      onIncrease: () => setRangeOffsets((prev) => ({ ...prev, high: prev.high + targetStep })),
      onDecrease: () => setRangeOffsets((prev) => ({ ...prev, high: prev.high - targetStep })),
    },
  ]

  const handleTimeframeChange = (next: Timeframe) => {
    setTimeframe(next)
    setRangeOffsets({ low: 0, high: 0 })
    setHoverIndex(null)
  }

  const handleReset = () => {
    setRangeOffsets({ low: 0, high: 0 })
    setZoomPadPct(0.18)
    setHoverIndex(null)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const svgX = ((e.clientX - rect.left) / rect.width) * SVG_W
    const clampedX = Math.max(PAD_L, Math.min(PAD_L + PLOT_W, svgX))
    const ratio = (clampedX - PAD_L) / PLOT_W
    const nearestIdx = Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))))
    setHoverIndex(nearestIdx)
  }

  const activePoint = hoverIndex !== null ? points[hoverIndex] : points[points.length - 1]
  const activePointX = getX(activePoint.index)
  const activePointY = getY(activePoint.price)
  const endPoint = points[points.length - 1]
  const endPointX = getX(endPoint.index)
  const endPointY = getY(endPoint.price)

  // Keep mobile X-axis uncluttered and avoid crowding the penultimate label against "Today"
  const visibleXTicks = useMemo(() => {
    if (!isCompact || xTicks.length <= 4) return xTicks
    return xTicks.filter(
      (_, i) => i === 0 || i === xTicks.length - 1 || (i % 2 === 0 && i < xTicks.length - 2)
    )
  }, [xTicks, isCompact])

  // Clamp floating hover pill cleanly within card horizontal bounds on both desktop & mobile
  const tooltipHalfWidth = isCompact ? 96 : 112
  const clampedTooltipX = Math.max(
    tooltipHalfWidth,
    Math.min(SVG_W - tooltipHalfWidth, activePointX)
  )
  const flipTooltipBelow = activePointY < 48

  return (
    <section aria-label="Price History" className="w-full">
      <Card className={cn('rounded-2xl border-black/[0.08] bg-white py-0 gap-0 shadow-xs overflow-hidden', className)}>
        {/* Top Context & Controls Header */}
        <div className="px-4 py-4 sm:px-6 border-b border-black/[0.06] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-neutral-50/60">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <HugeiconsIcon icon={ChartLineData02Icon} className="size-4 text-neutral-700 shrink-0" />
              <h2 className="type-large-body font-medium text-foreground tracking-tight">
                Price History
              </h2>
             
            </div>
            <p className="type-small-body-14 text-muted-foreground truncate">
              {brandName ? `${brandName} · ` : ''}
              Avg <TextMorph>₹{stats.avg.toLocaleString('en-IN')}</TextMorph> · Current{' '}
              <span className="font-medium text-foreground">
                <TextMorph>₹{safeCurrent.toLocaleString('en-IN')}</TextMorph>
              </span>
            </p>
          </div>

          {/* Timeframe Selector & Chart Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
            <div
              role="radiogroup"
              aria-label="Price history timeframe"
              className="inline-flex items-center gap-1 bg-[#f5f3f0] p-1 rounded-xl border border-black/[0.04]"
            >
              {TIMEFRAMES.map((tf) => {
                const isSelected = timeframe === tf
                return (
                  <button
                    key={tf}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleTimeframeChange(tf)}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer active:scale-[0.97]',
                      isSelected
                        ? 'bg-neutral-950 text-white shadow-2xs'
                        : 'text-neutral-600 hover:text-neutral-950 hover:bg-white/60'
                    )}
                  >
                    {tf}
                  </button>
                )
              })}
            </div>

            <div className="inline-flex items-center gap-1">
              
              
           
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleReset}
                aria-label="Reset price range chart"
                className="rounded-lg border-black/[0.08] bg-white hover:bg-neutral-50 cursor-pointer"
              >
                <HugeiconsIcon icon={RefreshIcon} />
              </Button>
            </div>
          </div>
        </div>

        {/* Interactive Price Chart + Histogram Body */}
        <CardContent className="p-4 sm:p-6 flex flex-col gap-4">
          {/* Interactive Hover Readout Strip */}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate font-medium text-neutral-600">{productTitle}</span>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span>{hoverIndex !== null ? activePoint.label : 'Current'}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#141414] text-white font-medium text-[11px]">
                <TextMorph>₹{activePoint.price.toLocaleString('en-IN')}</TextMorph>
              </span>
            </div>
          </div>

          {/* Responsive Chart Container */}
          <div ref={chartWrapRef} className="w-full relative select-none">
            {/* Floating Hover Pill Tooltip (Matches Mebius Reference Hover Effect) */}
            {hoverIndex !== null && (
              <div
                aria-hidden="true"
                style={{
                  left: `${clampedTooltipX}px`,
                  top: flipTooltipBelow ? `${activePointY + 12}px` : `${activePointY - 12}px`,
                  transform: flipTooltipBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                }}
                className="pointer-events-none absolute z-20 rounded-full bg-white border border-black/[0.08] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.14)] px-3 py-1.5 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span className="text-xs sm:text-[13px] font-semibold text-neutral-950 tabular-nums">
                  ₹{activePoint.price.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] sm:text-xs font-normal text-neutral-400">
                  {activePoint.label}
                </span>
              </div>
            )}

            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              style={{ height: `${SVG_H}px` }}
              className="w-full overflow-visible touch-pan-y cursor-crosshair block"
              onPointerDown={handlePointerMove}
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setHoverIndex(null)}
              role="img"
              aria-label={`Price history chart for ${productTitle}`}
            >
              {/* Subtle Horizontal Gridlines */}
              {yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={PAD_L}
                    x2={PAD_L + PLOT_W}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="#000000"
                    strokeOpacity={0.05}
                    strokeWidth={1}
                  />
                  <text
                    x={SVG_W - 2}
                    y={tick.y + 3.5}
                    textAnchor="end"
                    className="fill-neutral-400 text-[10px] tabular-nums"
                  >
                    {formatInrCompact(tick.value)}
                  </text>
                </g>
              ))}

              {/* Active Target Price Range Shaded Band */}
              <rect
                x={PAD_L}
                y={Math.min(rangeTopY, rangeBottomY)}
                width={PLOT_W}
                height={Math.max(4, Math.abs(rangeBottomY - rangeTopY))}
                rx={4}
                fill="#0077fa"
                fillOpacity={0.08}
              />

              {/* Mid-Range Dashed Guide Line */}
              <line
                x1={PAD_L}
                x2={PAD_L + PLOT_W}
                y1={rangeMidY}
                y2={rangeMidY}
                stroke="#0077fa"
                strokeOpacity={0.28}
                strokeWidth={1}
                strokeDasharray="3 3"
              />

              {/* Right-Side Price Distribution Histogram Bars (Mebius Style) */}
              {histogramBins.map((bin) => (
                <rect
                  key={bin.idx}
                  x={HIST_X + (HIST_W - bin.width)}
                  y={bin.y}
                  width={bin.width}
                  height={bin.height}
                  rx={1.5}
                  fill={bin.inRange ? '#0077fa' : '#d4d4d8'}
                  fillOpacity={bin.inRange ? 0.68 : 0.55}
                />
              ))}

              {/* Animated Price Curve Line */}
              <motion.path
                key={`${productId}-${timeframe}-${price}`}
                d={linePath}
                fill="none"
                stroke="#0077fa"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0.15, opacity: 0.5 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
              />

              {/* Interactive Crosshairs (Vertical + Horizontal Dashed Intersection) */}
              {hoverIndex !== null && (
                <g>
                  <line
                    x1={activePointX}
                    x2={activePointX}
                    y1={PAD_T}
                    y2={PAD_T + PLOT_H}
                    stroke="#000000"
                    strokeOpacity={0.16}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={PAD_L}
                    x2={PAD_L + PLOT_W}
                    y1={activePointY}
                    y2={activePointY}
                    stroke="#000000"
                    strokeOpacity={0.13}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                </g>
              )}

              {/* Live Current Endpoint Marker (Soft Halo + Solid Dot) */}
              <g>
                <circle
                  cx={endPointX}
                  cy={endPointY}
                  r={7}
                  fill="#0077fa"
                  fillOpacity={0.2}
                />
                <circle
                  cx={endPointX}
                  cy={endPointY}
                  r={3.5}
                  fill="#0077fa"
                />
              </g>

              {/* Hovered Hollow White Circle with Blue Ring */}
              {hoverIndex !== null && (
                <circle
                  cx={activePointX}
                  cy={activePointY}
                  r={4.5}
                  fill="#ffffff"
                  stroke="#0077fa"
                  strokeWidth={2.5}
                />
              )}

              {/* X-Axis Labels aligned cleanly inside 1:1 SVG */}
              {visibleXTicks.map((tick, idx) => (
                <text
                  key={tick.index}
                  x={getX(tick.index)}
                  y={SVG_H - 6}
                  textAnchor={idx === 0 ? 'start' : idx === visibleXTicks.length - 1 ? 'end' : 'middle'}
                  className="fill-neutral-400 text-[10px] sm:text-[11px] tabular-nums"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
          </div>

          {/* Bottom Low / High Interactive Range Summary Cards */}
          
        </CardContent>
      </Card>
    </section>
  )
}
