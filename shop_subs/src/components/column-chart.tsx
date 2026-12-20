"use client";

import { max, min, scaleBand, scaleLinear, stack, stackOffsetDiverging } from "d3";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { formatCurrency } from "@/lib/utils";

export type ChartSeries = {
  key: string;
  label: string;
  /** A theme color, e.g. "var(--chart-1)". */
  color: string;
};

export type ChartColumn = {
  id: string;
  /** Short name for the axis. */
  label: string;
  /** Full name for the tooltip. */
  name: string;
  values: Record<string, number>;
};

const HEIGHT = 260;
const MARGIN = { top: 12, right: 4, bottom: 26, left: 52 };
const MAX_BAR = 24;
const GAP = 2;

const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

// A bar from y0 to y1 with its far end rounded and its base square.
function barPath(x: number, width: number, base: number, tip: number) {
  const height = Math.abs(base - tip);
  const r = Math.min(4, width / 2, height);
  const inward = tip < base ? r : -r;
  return `M${x},${base}V${tip + inward}Q${x},${tip} ${x + r},${tip}H${x + width - r}Q${x + width},${tip} ${x + width},${tip + inward}V${base}Z`;
}

// Dollar amounts per period as columns, with the series either stacked into
// one column or side by side. Point at a period, tap it, or use the arrow keys
// to read its amounts. Show the same figures in a table next to it.
export default function ColumnChart({
  columns,
  series,
  layout,
  label,
  totalLabel,
}: {
  columns: ChartColumn[];
  series: ChartSeries[];
  layout: "stacked" | "grouped";
  /** What the chart shows, for screen readers. */
  label: string;
  /** Adds the column's sum to the tooltip under this name. */
  totalLabel?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const right = Math.max(width - MARGIN.right, MARGIN.left + 1);
  const bottom = HEIGHT - MARGIN.bottom;
  const keys = series.map(({ key }) => key);

  const stacks = stack<ChartColumn>()
    .keys(keys)
    .value((column, key) => column.values[key] ?? 0)
    .offset(stackOffsetDiverging)(columns);
  const ends =
    layout === "stacked" ?
      stacks.flatMap((layer) => layer.flatMap(([from, to]) => [from, to]))
    : columns.flatMap((column) => keys.map((key) => column.values[key] ?? 0));
  const low = Math.min(0, min(ends) ?? 0);
  const high = Math.max(0, max(ends) ?? 0);

  const x = scaleBand<number>()
    .domain(columns.map((_, i) => i))
    .range([MARGIN.left, right])
    .paddingInner(0.3)
    .paddingOuter(0.15);
  // With nothing to show, keep a small scale so the axis still reads $0 up.
  const y = scaleLinear()
    .domain(low === high ? [0, 100] : [low, high])
    .nice(5)
    .range([bottom, MARGIN.top]);
  const ticks = y.ticks(5);
  const tickFormat = (max(ticks) ?? 0) >= 10_000 ? compact : whole;

  const band = x.bandwidth();
  const step = x.step();
  const barWidth =
    layout === "stacked" ?
      Math.min(MAX_BAR, band)
    : Math.max(
        1,
        Math.min(MAX_BAR, (band - GAP * (keys.length - 1)) / keys.length),
      );

  // Name every column that has room, otherwise every second, third and so on.
  const longest = max(columns, (column) => column.label.length) ?? 0;
  const labelEvery = Math.max(1, Math.ceil((longest * 7 + 8) / step));

  function columnAt(event: PointerEvent<SVGSVGElement>) {
    const left = event.currentTarget.getBoundingClientRect().left;
    const index = Math.floor((event.clientX - left - MARGIN.left) / step);
    setActive(index >= 0 && index < columns.length ? index : null);
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = columns.length - 1;
    const next = {
      ArrowLeft: active === null ? last : Math.max(0, active - 1),
      ArrowRight: active === null ? 0 : Math.min(last, active + 1),
      Home: 0,
      End: last,
      Escape: null,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  const current = active === null ? undefined : columns[active];
  const center = active === null ? 0 : (x(active) ?? 0) + band / 2;

  return (
    <div className='grid min-w-0 grid-cols-1 gap-3'>
      {series.length > 1 && (
        <ul className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground'>
          {series.map((item) => (
            <li key={item.key} className='flex items-center gap-1.5'>
              <span
                aria-hidden='true'
                className='size-2.5 rounded-xs'
                style={{ background: item.color }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <div ref={box} className='relative' style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role='group'
            aria-roledescription='chart'
            aria-label={`${label}. Use the left and right arrow keys to read each period.`}
            tabIndex={0}
            // Out of the layout, so its old width can't hold the box open.
            className='absolute inset-0 touch-pan-y rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
            onPointerMove={columnAt}
            onPointerDown={columnAt}
            onPointerLeave={(event) => {
              // A finger always leaves; keep what it tapped on screen.
              if (event.pointerType !== "touch") setActive(null);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}>
            {ticks.map((tick) => (
              <g key={tick} transform={`translate(0,${y(tick)})`}>
                <line
                  x1={MARGIN.left}
                  x2={right}
                  className={
                    tick === 0 ? "stroke-muted-foreground/60" : "stroke-border"
                  }
                />
                <text
                  x={MARGIN.left - 8}
                  dy='0.32em'
                  textAnchor='end'
                  className='fill-muted-foreground text-[11px] tabular-nums'>
                  {tickFormat.format(tick)}
                </text>
              </g>
            ))}

            {active !== null && (
              <rect
                x={center - step / 2}
                y={MARGIN.top}
                width={step}
                height={bottom - MARGIN.top}
                rx={4}
                className='fill-muted-foreground/10'
              />
            )}

            {layout === "stacked" ?
              stacks.map((layer, s) =>
                layer.map(([from, to], i) => {
                  if (from === to) return null;
                  // Diverging stacks always run low to high.
                  const negative = from < 0;
                  const base = y(negative ? to : from);
                  let tip = y(negative ? from : to);
                  const outermost = !stacks
                    .slice(s + 1)
                    .some(
                      (other) =>
                        other[i][0] !== other[i][1] &&
                        other[i][0] < 0 === negative,
                    );
                  const left = (x(i) ?? 0) + (band - barWidth) / 2;
                  // Leave a sliver of the card showing between segments.
                  if (!outermost && Math.abs(base - tip) > GAP + 1) {
                    tip += negative ? -GAP : GAP;
                  }
                  return outermost ?
                      <path
                        key={`${layer.key}-${i}`}
                        d={barPath(left, barWidth, base, tip)}
                        fill={series[s].color}
                      />
                    : <rect
                        key={`${layer.key}-${i}`}
                        x={left}
                        y={Math.min(base, tip)}
                        width={barWidth}
                        height={Math.abs(base - tip)}
                        fill={series[s].color}
                      />;
                }),
              )
            : columns.map((column, i) =>
                series.map((item, s) => {
                  const value = column.values[item.key] ?? 0;
                  if (value === 0) return null;
                  const group =
                    barWidth * keys.length + GAP * (keys.length - 1);
                  const left =
                    (x(i) ?? 0) + (band - group) / 2 + s * (barWidth + GAP);
                  return (
                    <path
                      key={`${item.key}-${i}`}
                      d={barPath(left, barWidth, y(0), y(value))}
                      fill={item.color}
                    />
                  );
                }),
              )
            }

            {columns.map(
              (column, i) =>
                i % labelEvery === 0 && (
                  <text
                    key={column.id}
                    x={(x(i) ?? 0) + band / 2}
                    y={HEIGHT - 8}
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11px]'>
                    {column.label}
                  </text>
                ),
            )}
          </svg>
        )}

        <div
          role='status'
          className='pointer-events-none absolute top-2 z-10'
          style={
            center > width / 2 ?
              { right: width - center + step / 2 + 6 }
            : { left: center + step / 2 + 6 }
          }>
          {current && (
            <div className='w-max max-w-56 rounded-lg bg-popover p-2.5 text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10'>
              <p className='mb-1.5 text-muted-foreground'>{current.name}</p>
              <dl className='grid grid-cols-[auto_auto] gap-x-3 gap-y-1'>
                {series.map((item) => (
                  <div key={item.key} className='contents'>
                    <dt className='flex items-center gap-1.5 text-muted-foreground'>
                      <span
                        aria-hidden='true'
                        className='h-0.5 w-3 rounded-full'
                        style={{ background: item.color }}
                      />
                      {item.label}
                    </dt>
                    <dd className='text-right font-medium tabular-nums'>
                      {formatCurrency(current.values[item.key])}
                    </dd>
                  </div>
                ))}
                {totalLabel && (
                  <div className='contents'>
                    <dt className='border-t pt-1 text-muted-foreground'>
                      {totalLabel}
                    </dt>
                    <dd className='border-t pt-1 text-right font-semibold tabular-nums'>
                      {formatCurrency(
                        keys.reduce(
                          (sum, key) => sum + (current.values[key] ?? 0),
                          0,
                        ),
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
