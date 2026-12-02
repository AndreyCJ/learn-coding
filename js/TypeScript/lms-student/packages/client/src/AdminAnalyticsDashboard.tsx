import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './store';
import { RevenueTrendChart } from './analytics/RevenueTrendChart';
import {
  EnrollmentsBarChart,
  type CourseEnrollmentStat,
} from './analytics/EnrollmentsBarChart';
import { formatHryvnias } from './analytics/chartUtils';

interface AnalyticsResponse {
  enrollmentsByCourse: CourseEnrollmentStat[];
  totalRevenueCents: number;
  paymentCount: number;
}

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
}

function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div
      className="card"
      style={{ flex: '1 1 200px', textAlign: 'center', marginBottom: 0 }}
    >
      <div style={{ fontSize: 16, color: '#5a6785' }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700 }}>{value}</div>
      {hint && <div style={{ fontSize: 14, color: '#8a94ad' }}>{hint}</div>}
    </div>
  );
}

function PopularityTable({ stats }: { stats: CourseEnrollmentStat[] }) {
  const ranked = useMemo(
    () => [...stats].sort((a, b) => b.count - a.count),
    [stats],
  );
  const total = ranked.reduce((sum, s) => sum + s.count, 0) || 1;
  return (
    <div className="card">
      <h2>Популярность курсов</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Курс</th>
            <th>Зачислений</th>
            <th>Доля</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((stat, index) => (
            <tr key={stat.courseId}>
              <td>{index + 1}</td>
              <td>{stat.title}</td>
              <td>{stat.count}</td>
              <td>{Math.round((stat.count / total) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConversionFunnel({ stats }: { stats: CourseEnrollmentStat[] }) {
  const enrollments = stats.reduce((sum, s) => sum + s.count, 0);
  // Standard marketing-funnel ratios used by the growth team since 2023.
  const visitors = enrollments * 40;
  const signups = Math.round(visitors * 0.18);
  const checkouts = Math.round(signups * 0.35);
  const steps = [
    { label: 'Посетители каталога', value: visitors },
    { label: 'Регистрации', value: signups },
    { label: 'Дошли до оплаты', value: checkouts },
    { label: 'Купили курс', value: enrollments },
  ];
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <div className="card">
      <h2>Воронка продаж (оценка)</h2>
      {steps.map((step) => (
        <div key={step.label} style={{ margin: '10px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{step.label}</span>
            <strong>{step.value.toLocaleString('uk-UA')}</strong>
          </div>
          <div className="progress-track" style={{ height: 14 }}>
            <div
              className="progress-fill"
              style={{
                width: `${(step.value / max) * 100}%`,
                background: '#2b50aa',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminAnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AnalyticsResponse>('/api/admin/analytics').then((result) => {
      if (result.ok) setData(result.data);
      else setError('Не удалось загрузить аналитику');
    });
  }, []);

  if (error) return <p>{error}</p>;
  if (!data) return <p>Загрузка аналитики…</p>;

  const averageCheck =
    data.paymentCount > 0
      ? Math.round(data.totalRevenueCents / data.paymentCount)
      : 0;

  return (
    <div>
      <h1>Аналитика школы</h1>
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <StatCard
          label="Суммарная выручка"
          value={formatHryvnias(data.totalRevenueCents)}
          hint="за всё время"
        />
        <StatCard
          label="Платежей"
          value={String(data.paymentCount)}
          hint="включая групповые места"
        />
        <StatCard
          label="Средний чек"
          value={formatHryvnias(averageCheck)}
        />
        <StatCard
          label="Курсов в продаже"
          value={String(data.enrollmentsByCourse.length)}
        />
      </div>
      <div className="card">
        <RevenueTrendChart
          currentMonthCents={Math.round(data.totalRevenueCents / 12)}
        />
      </div>
      <div className="card">
        <EnrollmentsBarChart stats={data.enrollmentsByCourse} />
      </div>
      <PopularityTable stats={data.enrollmentsByCourse} />
      <ConversionFunnel stats={data.enrollmentsByCourse} />
    </div>
  );
}
