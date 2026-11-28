interface SparklineProps {
  data: number[];
  secondaryData?: number[];
  max?: number;
  color?: string;
  secondaryColor?: string;
  height?: number;
}

export function Sparkline({
  data,
  secondaryData,
  max,
  color = "var(--widget-accent)",
  secondaryColor = "var(--status-ok)",
  height = 34,
}: SparklineProps) {
  const width = 180;
  const allValues = secondaryData ? [...data, ...secondaryData] : data;
  const peak = max ?? Math.max(10, ...allValues);

  const buildPoints = (series: number[]) => {
    if (series.length < 2) return "";
    return series
      .map((v, i) => {
        const x = (i / (series.length - 1)) * width;
        const y = height - Math.min(1, Math.max(0, v / peak)) * (height - 4) - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const primaryPoints = buildPoints(data);
  const secondaryPoints = secondaryData ? buildPoints(secondaryData) : "";
  const areaPoints = primaryPoints ? `0,${height} ${primaryPoints} ${width},${height}` : "";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full overflow-visible"
      style={{ height }}
      aria-hidden="true"
    >
      {areaPoints && (
        <polygon points={areaPoints} fill={color} fillOpacity={0.14} />
      )}
      {secondaryPoints && (
        <polyline
          fill="none"
          stroke={secondaryColor}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={secondaryPoints}
        />
      )}
      {primaryPoints && (
        <polyline
          fill="none"
          stroke={color}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={primaryPoints}
        />
      )}
    </svg>
  );
}