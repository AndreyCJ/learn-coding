import { niceTicks, scaleLinear } from './chartUtils';

export interface CourseEnrollmentStat {
  courseId: string;
  title: string;
  count: number;
}

const WIDTH = 640;
const BAR_HEIGHT = 42;
const PADDING = { top: 10, right: 40, bottom: 30, left: 230 };

export function EnrollmentsBarChart({
  stats,
}: {
  stats: CourseEnrollmentStat[];
}) {
  const height =
    PADDING.top + PADDING.bottom + Math.max(stats.length, 1) * BAR_HEIGHT;
  const max = Math.max(1, ...stats.map((s) => s.count));
  const xScale = scaleLinear(0, max, PADDING.left, WIDTH - PADDING.right);
  const ticks = niceTicks(max, 4);

  return (
    <figure>
      <figcaption>
        <h2>Зачисления по курсам</h2>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label="Диаграмма зачислений по курсам"
        style={{ width: '100%', height: 'auto' }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={xScale(tick)}
              x2={xScale(tick)}
              y1={PADDING.top}
              y2={height - PADDING.bottom}
              stroke="#d7deed"
            />
            <text
              x={xScale(tick)}
              y={height - PADDING.bottom + 20}
              textAnchor="middle"
              fontSize={13}
              fill="#5a6785"
            >
              {tick}
            </text>
          </g>
        ))}
        {stats.map((stat, index) => {
          const y = PADDING.top + index * BAR_HEIGHT;
          return (
            <g key={stat.courseId}>
              <text
                x={PADDING.left - 10}
                y={y + BAR_HEIGHT / 2 + 5}
                textAnchor="end"
                fontSize={15}
                fill="#14213d"
              >
                {stat.title}
              </text>
              <rect
                x={PADDING.left}
                y={y + 6}
                width={Math.max(2, xScale(stat.count) - PADDING.left)}
                height={BAR_HEIGHT - 12}
                rx={6}
                fill="#2b8a3e"
                opacity={0.85}
              />
              <text
                x={xScale(stat.count) + 8}
                y={y + BAR_HEIGHT / 2 + 5}
                fontSize={14}
                fill="#205b31"
              >
                {stat.count}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
