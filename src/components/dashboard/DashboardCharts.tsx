"use client";

import { useState } from "react";

export interface ChartPoint {
  key: string;
  label: string;
  value: number;
  secondaryValue?: number;
}

interface SparkBarChartProps {
  data: ChartPoint[];
  barColor: string;
  formatValue: (value: number) => string;
  height?: number;
  ariaLabel: string;
}

export function SparkBarChart({
  data,
  barColor,
  formatValue,
  height = 76,
  ariaLabel,
}: SparkBarChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const firstLabel = data[0]?.label ?? "";
  const lastLabel = data[data.length - 1]?.label ?? "";
  const activePoint = hoverIndex !== null ? data[hoverIndex] : null;

  return (
    <div className="relative" aria-label={ariaLabel} role="img">
      <div
        className="flex items-end gap-[3px] border-b border-greige/80 pb-1.5"
        style={{ height }}
        onMouseLeave={() => setHoverIndex(null)}
      >
        {data.map((point, index) => {
          const isActive = hoverIndex === index;
          const isDimmed = hoverIndex !== null && !isActive;
          const pct = point.value > 0 ? Math.max(10, (point.value / max) * 100) : 3;

          return (
            <button
              key={point.key}
              type="button"
              onMouseEnter={() => setHoverIndex(index)}
              onFocus={() => setHoverIndex(index)}
              onBlur={() => setHoverIndex(null)}
              className="group relative flex h-full flex-1 items-end focus:outline-none"
              aria-label={`${point.label}: ${formatValue(point.value)}`}
            >
              <span
                className="w-full rounded-t-[3px] transition-all duration-200 ease-out"
                style={{
                  height: `${pct}%`,
                  backgroundColor: point.value > 0 ? barColor : "#E6DFD6",
                  opacity: isDimmed ? 0.35 : 1,
                  transform: isActive ? "scaleY(1.04)" : "scaleY(1)",
                  transformOrigin: "bottom",
                }}
              />
            </button>
          );
        })}
      </div>

      {activePoint && hoverIndex !== null ? (
        <div
          className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-greige bg-charcoal px-2.5 py-1.5 text-[11px] text-cream shadow-lg transition-all duration-150"
          style={{
            left: `${Math.min(88, Math.max(12, ((hoverIndex + 0.5) / Math.max(1, data.length)) * 100))}%`,
          }}
        >
          <span className="font-medium text-cream/80">{activePoint.label}</span>
          <span className="mx-1.5 text-cream/40">•</span>
          <span className="font-semibold tabular-nums-lining">{formatValue(activePoint.value)}</span>
        </div>
      ) : null}

      <div className="mt-1.5 flex items-center justify-between text-[11px] uppercase tracking-[0.06em] text-mocha tabular-nums-lining">
        <span>{firstLabel}</span>
        <span>{lastLabel}</span>
      </div>
    </div>
  );
}

interface AreaLineChartProps {
  data: ChartPoint[];
  strokeColor: string;
  secondaryStrokeColor?: string;
  primaryLabel: string;
  secondaryLabel?: string;
  formatValue: (value: number) => string;
  formatAxisValue?: (value: number) => string;
  gradientId: string;
  ariaLabel: string;
}

export function AreaLineChart({
  data,
  strokeColor,
  secondaryStrokeColor,
  primaryLabel,
  secondaryLabel,
  formatValue,
  formatAxisValue,
  gradientId,
  ariaLabel,
}: AreaLineChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 640;
  const height = 190;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 16;
  const padBottom = 10;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRaw = Math.max(
    1,
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0)),
  );
  const maxVal = maxRaw <= 4 ? 4 : Math.ceil(maxRaw * 1.15);

  const getX = (index: number) =>
    data.length <= 1 ? padLeft + plotW / 2 : padLeft + (index / (data.length - 1)) * plotW;
  const getY = (value: number) => padTop + plotH - (value / maxVal) * plotH;

  const primaryPoints = data.map((d, i) => ({ x: getX(i), y: getY(d.value) }));
  const linePath = primaryPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const firstPoint = primaryPoints[0];
  const lastPoint = primaryPoints[primaryPoints.length - 1];
  const areaPath =
    firstPoint && lastPoint
      ? `${linePath} L ${lastPoint.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${firstPoint.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const secondaryPoints = secondaryStrokeColor
    ? data.map((d, i) => ({ x: getX(i), y: getY(d.secondaryValue ?? 0) }))
    : [];
  const secondaryPath = secondaryPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const activePoint = hoverIndex !== null ? data[hoverIndex] : null;
  const activeX = hoverIndex !== null ? getX(hoverIndex) : 0;
  const activeY = hoverIndex !== null && activePoint ? getY(activePoint.value) : 0;
  const activeY2 =
    hoverIndex !== null && activePoint && secondaryStrokeColor
      ? getY(activePoint.secondaryValue ?? 0)
      : 0;

  const gridTicks = [0, 0.5, 1];
  const firstLabel = data[0]?.label ?? "";
  const lastLabel = data[data.length - 1]?.label ?? "";

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (data.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const idx = Math.round(relX * Math.max(0, data.length - 1));
    setHoverIndex(idx);
  };

  return (
    <div className="relative" aria-label={ariaLabel} role="img">
      <div
        className="relative cursor-crosshair select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[190px] w-full overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {gridTicks.map((tick) => {
            const y = padTop + plotH - tick * plotH;
            return (
              <line
                key={tick}
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E6DFD6"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : "3 4"}
              />
            );
          })}

          {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}

          {linePath ? (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {secondaryPath && secondaryStrokeColor ? (
            <path
              d={secondaryPath}
              fill="none"
              stroke={secondaryStrokeColor}
              strokeWidth="1.75"
              strokeDasharray="4 3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {hoverIndex !== null && activePoint ? (
            <g className="transition-opacity duration-150">
              <line
                x1={activeX}
                x2={activeX}
                y1={padTop}
                y2={padTop + plotH}
                stroke="#7A6658"
                strokeWidth="1"
                strokeDasharray="2 3"
                opacity="0.7"
              />
              <circle
                cx={activeX}
                cy={activeY}
                r="4.5"
                fill="#FFFFFF"
                stroke={strokeColor}
                strokeWidth="2"
              />
              {secondaryStrokeColor ? (
                <circle
                  cx={activeX}
                  cy={activeY2}
                  r="4"
                  fill="#FFFFFF"
                  stroke={secondaryStrokeColor}
                  strokeWidth="2"
                />
              ) : null}
            </g>
          ) : null}
        </svg>

        {activePoint && hoverIndex !== null ? (
          <div
            className="pointer-events-none absolute top-1 z-20 min-w-[152px] rounded-xl border border-greige bg-white/95 px-3 py-2 text-xs shadow-[0_8px_24px_rgba(31,27,26,0.12)] backdrop-blur-sm transition-all duration-100"
            style={{
              left: `${Math.min(76, Math.max(24, ((activeX - padLeft) / Math.max(1, plotW)) * 100))}%`,
              transform: "translateX(-50%)",
            }}
          >
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-mocha">
              {activePoint.label}
            </p>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-mocha">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: strokeColor }} />
                {primaryLabel}
              </span>
              <span className="font-semibold text-charcoal tabular-nums-lining">
                {formatValue(activePoint.value)}
              </span>
            </div>
            {secondaryLabel && secondaryStrokeColor ? (
              <div className="mt-1 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-mocha">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: secondaryStrokeColor }}
                  />
                  {secondaryLabel}
                </span>
                <span className="font-semibold text-charcoal tabular-nums-lining">
                  {formatValue(activePoint.secondaryValue ?? 0)}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-[0.06em] text-mocha tabular-nums-lining">
        <span>{firstLabel}</span>
        <span>{formatAxisValue ? `Đỉnh ${formatAxisValue(maxVal)}` : ""}</span>
        <span>{lastLabel}</span>
      </div>
    </div>
  );
}

interface SegmentedMeterProps {
  label: string;
  percentage: number;
  countLabel: string;
  detailLabel: string;
  color: string;
  segments?: number;
}

export function SegmentedMeter({
  label,
  percentage,
  countLabel,
  detailLabel,
  color,
  segments = 20,
}: SegmentedMeterProps) {
  const safePct = Math.max(0, Math.min(100, Math.round(percentage)));
  const filledCount = Math.round((safePct / 100) * segments);

  return (
    <div className="group rounded-xl border border-greige/80 bg-cream/30 p-3.5 transition-all duration-200 hover:border-charcoal/20 hover:bg-white">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-mocha">{label}</p>
        <span className="text-sm font-semibold text-charcoal tabular-nums-lining">{safePct}%</span>
      </div>

      <div className="mt-2.5 flex items-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: segments }).map((_, index) => {
          const filled = index < filledCount;
          return (
            <span
              key={index}
              className="h-3.5 flex-1 rounded-[3px] transition-all duration-300"
              style={{
                backgroundColor: filled ? color : "#EAE3DA",
                opacity: filled ? 0.92 : 0.75,
                transitionDelay: `${index * 12}ms`,
              }}
            />
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-mocha tabular-nums-lining">
        <span>{countLabel}</span>
        <span>{detailLabel}</span>
      </div>
    </div>
  );
}

export function SegmentedShareBar({
  percentage,
  color,
  segments = 16,
}: {
  percentage: number;
  color: string;
  segments?: number;
}) {
  const safePct = Math.max(0, Math.min(100, percentage));
  const filledCount = safePct > 0 ? Math.max(1, Math.round((safePct / 100) * segments)) : 0;

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex flex-1 items-center gap-[2px]" aria-hidden="true">
        {Array.from({ length: segments }).map((_, index) => (
          <span
            key={index}
            className="h-2.5 flex-1 rounded-[2px] transition-colors duration-200"
            style={{
              backgroundColor: index < filledCount ? color : "#EAE3DA",
            }}
          />
        ))}
      </div>
      <span className="w-10 text-right text-xs font-medium text-mocha tabular-nums-lining">
        {Math.round(safePct)}%
      </span>
    </div>
  );
}
