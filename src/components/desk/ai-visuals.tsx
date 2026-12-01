import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Animated 5-bar AI trading execution equalizer.
 * Active state animates smoothly using compositor-only scaleY transforms.
 */
export function AiSignalEqualizer({
  active = true,
  tone = "light",
  className,
}: {
  active?: boolean;
  tone?: "light" | "brand";
  className?: string;
}) {
  const heights = ["h-2.5", "h-4", "h-3", "h-5", "h-3.5"];
  const delays = ["0ms", "180ms", "360ms", "120ms", "280ms"];
  const barColor = tone === "light" ? "bg-white" : "bg-brand";

  return (
    <span className={cn("inline-flex h-5 items-end gap-[3px]", className)} aria-hidden="true">
      {heights.map((height, idx) => (
        <span
          key={idx}
          className={cn(
            "w-[3px] rounded-full transition-opacity duration-300",
            height,
            barColor,
            active ? "animate-signal-bar" : "opacity-40 scale-y-50",
          )}
          style={active ? { animationDelay: delays[idx] } : undefined}
        />
      ))}
    </span>
  );
}

/**
 * Interactive fintech SVG area chart with hover crosshair, point node highlight,
 * and frosted-glass floating tooltip.
 */
export type ChartDatum = {
  label: string;
  valueCents: number;
  sublabel?: string;
};

export function InteractiveAreaChart({
  data,
  heightClass = "h-48 sm:h-56",
  showAxes = true,
  compact = false,
  formatValue = (cents: number) => `$${(cents / 100).toFixed(2)}`,
}: {
  data: ChartDatum[];
  heightClass?: string;
  showAxes?: boolean;
  compact?: boolean;
  formatValue?: (cents: number) => string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const safeData = data.length > 0 ? data : [{ label: "Today", valueCents: 0 }];
  const maxVal = Math.max(100, ...safeData.map((d) => d.valueCents));

  const w = showAxes ? 640 : 280;
  const h = showAxes ? 236 : 84;
  const padLeft = showAxes ? 54 : 8;
  const padRight = showAxes ? 18 : 8;
  const padTop = showAxes ? 22 : 10;
  const padBottom = showAxes ? 36 : 10;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - padBottom;

  const pts = safeData.map((item, idx) => {
    const x =
      safeData.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (safeData.length - 1)) * plotW;
    const ratio = item.valueCents / maxVal;
    const y = Math.round((padTop + plotH - ratio * plotH) * 10) / 10;
    return { x, y, ...item };
  });

  // Smooth cubic bezier path
  const linePath = pts.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const lastPt = pts[pts.length - 1];
  const firstPt = pts[0];
  const areaPath = `${linePath} L ${lastPt.x} ${padTop + plotH} L ${firstPt.x} ${padTop + plotH} Z`;

  const ticks = [1, 0.75, 0.5, 0.25, 0].map((r) => ({
    y: padTop + (1 - r) * plotH,
    label: `$${Math.round((maxVal * r) / 100)}`,
  }));

  const activeIdx = hoverIdx !== null && pts[hoverIdx] ? hoverIdx : null;
  const activePt = activeIdx !== null ? pts[activeIdx] : null;
  const gradientId = compact ? "tb-area-compact" : "tb-area-main";

  return (
    <div className="relative select-none" onMouseLeave={() => setHoverIdx(null)}>
      {activePt ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line/80 bg-surface/95 px-2.5 py-1.5 text-xs shadow-lg backdrop-blur-md transition-all duration-150"
          style={{
            left: `${Math.min(84, Math.max(16, (activePt.x / w) * 100))}%`,
          }}
        >
          <p className="font-semibold tabular-nums text-brand">{formatValue(activePt.valueCents)}</p>
          <p className="text-[11px] text-slate">{activePt.sublabel ?? activePt.label}</p>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className={cn("w-full overflow-visible", heightClass)}
        role="img"
        aria-label="Trading performance chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5646f6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#5646f6" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {showAxes
          ? ticks.map((t) => (
              <g key={t.y}>
                <line
                  x1={padLeft}
                  x2={w - padRight}
                  y1={t.y}
                  y2={t.y}
                  stroke="#eceaf3"
                  strokeDasharray={t.y === padTop + plotH ? undefined : "3 4"}
                />
                <text x={4} y={t.y + 4} className="fill-slate text-[12px] font-medium tabular-nums sm:text-[11px]">
                  {t.label}
                </text>
              </g>
            ))
          : null}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="#5646f6"
          strokeWidth={compact ? 2.5 : 3}
          strokeLinecap="round"
          className="animate-chart-draw"
        />

        {activePt ? (
          <line
            x1={activePt.x}
            x2={activePt.x}
            y1={padTop}
            y2={padTop + plotH}
            stroke="#5646f6"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
        ) : null}

        {pts.map((pt, idx) => {
          const isHovered = activeIdx === idx;
          const isLast = idx === pts.length - 1;
          return (
            <g key={`${pt.label}-${idx}`}>
              {(isHovered || (!activePt && isLast)) ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={compact ? 6 : 8}
                  fill="#5646f6"
                  fillOpacity="0.18"
                />
              ) : null}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? (compact ? 4 : 5.5) : pt.valueCents > 0 ? (compact ? 2.5 : 3.5) : 2}
                fill={isHovered ? "#ffffff" : "#5646f6"}
                stroke="#5646f6"
                strokeWidth={isHovered ? 2.5 : 0}
                className="transition-all duration-150"
              />
              {/* Invisible generous hit target for smooth scrubbing */}
              <rect
                x={pt.x - plotW / Math.max(2, pts.length * 2)}
                y={0}
                width={plotW / Math.max(1, pts.length)}
                height={h}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              />
            </g>
          );
        })}

        {showAxes
          ? pts.map((pt, idx) => (
              <text
                key={`lbl-${pt.label}-${idx}`}
                x={pt.x}
                y={h - 10}
                textAnchor="middle"
                className={cn(
                  "text-[11px] transition-colors",
                  activeIdx === idx ? "fill-brand font-semibold" : "fill-slate",
                )}
              >
                {pt.label}
              </text>
            ))
          : null}
      </svg>
    </div>
  );
}

/**
 * Tactile copy button with animated Copy -> Check state morph.
 */
export function CopyActionButton({
  value,
  onCopied,
  ariaLabel = "Copy",
  className,
}: {
  value: string;
  onCopied?: () => void;
  ariaLabel?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel}
      className={cn(
        "btn-tactile flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
        copied ? "bg-success/15 text-success" : "text-brand hover:bg-brand-soft",
        className,
      )}
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  );
}
