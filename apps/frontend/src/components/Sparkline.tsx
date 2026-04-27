"use client";

interface Props {
  data: number[];
  trend?: "up" | "down" | "flat";
  width?: number;
  height?: number;
}

/**
 * Sparkline — миниатюрный график для row актива (как Image 3).
 * Чисто SVG, без сторонних библиотек.
 */
export function Sparkline({ data, trend, width = 56, height = 22 }: Props) {
  if (data.length < 2) return <span style={{ display: "inline-block", width, height }} />;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);

  const points = data.map((v, i) => {
    const x = i * step;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return [x, y] as const;
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(2)},${p[1].toFixed(2)}`)
    .join(" ");

  const fillPath = `${linePath} L${width},${height} L0,${height} Z`;

  const cls = trend ?? (data[data.length - 1] > data[0] ? "up" : data[data.length - 1] < data[0] ? "down" : "flat");

  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkFillUp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sparkFillFlat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sparkFillDown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className={`fill ${cls}`} d={fillPath} />
      <path className={`line ${cls}`} d={linePath} />
    </svg>
  );
}

/**
 * Полноразмерный график для AssetDetailSheet (как Image 3).
 */
interface BigChartProps {
  data: number[];
  trend?: "up" | "down" | "flat";
  height?: number;
  showPoint?: boolean;
}
export function BigChart({ data, trend = "up", height = 120, showPoint = true }: BigChartProps) {
  const width = 320;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);

  const points = data.map((v, i) => {
    const x = i * step;
    const y = height - 6 - ((v - min) / range) * (height - 24);
    return [x, y] as const;
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(2)},${p[1].toFixed(2)}`)
    .join(" ");

  const fillPath = `${linePath} L${width},${height} L0,${height} Z`;

  const lineStroke =
    trend === "up" ? "rgba(255,255,255,0.95)" :
    trend === "down" ? "rgba(255,255,255,0.45)" :
    "rgba(255,255,255,0.55)";

  const last = points[points.length - 1];

  return (
    <svg className="asset-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="bigFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={trend === "up" ? "0.20" : "0.08"} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill="url(#bigFill)" />
      <path d={linePath} stroke={lineStroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {showPoint && (
        <>
          <circle cx={last[0]} cy={last[1]} r="3.5" fill="#FFFFFF" />
          <circle cx={last[0]} cy={last[1]} r="7" fill="none" stroke="#FFFFFF" strokeOpacity="0.30" />
        </>
      )}
    </svg>
  );
}
