import {
  buildAreaPath,
  buildLinePath,
  formatHryvnias,
  historicalRevenueSeries,
  niceTicks,
  scaleLinear,
  MONTH_LABELS,
  type Point,
} from './chartUtils';

const WIDTH = 640;
const HEIGHT = 260;
const PADDING = { top: 20, right: 20, bottom: 40, left: 90 };

export function RevenueTrendChart({
  currentMonthCents,
}: {
  currentMonthCents: number;
}) {
  const history = historicalRevenueSeries(11);
  const series = [...history, currentMonthCents];
  const max = Math.max(...series);

  const xScale = scaleLinear(
    0,
    series.length - 1,
    PADDING.left,
    WIDTH - PADDING.right,
  );
  const yScale = scaleLinear(0, max, HEIGHT - PADDING.bottom, PADDING.top);

  const points: Point[] = series.map((value, index) => ({
    x: xScale(index),
    y: yScale(value),
  }));

  const ticks = niceTicks(max, 4);

  return (
    <figure>
      <figcaption>
        <h2>Выручка по месяцам</h2>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="График выручки по месяцам"
        style={{ width: '100%', height: 'auto' }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={yScale(tick)}
              y2={yScale(tick)}
              stroke="#d7deed"
              strokeWidth={1}
            />
            <text
              x={PADDING.left - 8}
              y={yScale(tick) + 5}
              textAnchor="end"
              fontSize={13}
              fill="#5a6785"
            >
              {formatHryvnias(tick)}
            </text>
          </g>
        ))}
        <path
          d={buildAreaPath(points, HEIGHT - PADDING.bottom)}
          fill="#2b50aa"
          opacity={0.12}
        />
        <path
          d={buildLinePath(points)}
          fill="none"
          stroke="#2b50aa"
          strokeWidth={3}
        />
        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={4}
            fill="#2b50aa"
          />
        ))}
        {points.map((point, index) => (
          <text
            key={`label-${index}`}
            x={point.x}
            y={HEIGHT - PADDING.bottom + 20}
            textAnchor="middle"
            fontSize={13}
            fill="#5a6785"
          >
            {MONTH_LABELS[index % 12]}
          </text>
        ))}
      </svg>
    </figure>
  );
}
