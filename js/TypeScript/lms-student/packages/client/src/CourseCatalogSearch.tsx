import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './store';

interface CatalogCourse {
  id: string;
  title: string;
  tier: 'basic' | 'pro' | 'team';
  priceCents: number;
  isCohortBased: boolean;
}

type SortKey = 'title' | 'price-asc' | 'price-desc';

const TIER_LABELS: Record<CatalogCourse['tier'], string> = {
  basic: 'Базовый',
  pro: 'Профессиональный',
  team: 'Командный',
};

function normalize(text: string): string {
  return text.toLowerCase().replace(/ё/g, 'е').trim();
}

function matchesQuery(course: CatalogCourse, query: string): boolean {
  if (!query) return true;
  const haystack = normalize(`${course.title} ${TIER_LABELS[course.tier]}`);
  return query
    .split(/\s+/)
    .every((word) => haystack.includes(normalize(word)));
}

function compareCourses(a: CatalogCourse, b: CatalogCourse, key: SortKey): number {
  switch (key) {
    case 'price-asc':
      return a.priceCents - b.priceCents;
    case 'price-desc':
      return b.priceCents - a.priceCents;
    case 'title':
    default:
      return a.title.localeCompare(b.title, 'ru');
  }
}

export function CourseCatalogSearch() {
  const [courses, setCourses] = useState<CatalogCourse[]>([]);
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | CatalogCourse['tier']>(
    'all',
  );
  const [formatFilter, setFormatFilter] = useState<
    'all' | 'self-paced' | 'cohort'
  >('all');
  const [sortKey, setSortKey] = useState<SortKey>('title');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<{ courses: CatalogCourse[] }>('/api/courses').then((result) => {
      if (result.ok) setCourses(result.data.courses);
    });
  }, []);

  const filtered = useMemo(() => {
    return courses
      .filter((course) => matchesQuery(course, query))
      .filter((course) => tierFilter === 'all' || course.tier === tierFilter)
      .filter((course) => {
        if (formatFilter === 'all') return true;
        return formatFilter === 'cohort'
          ? course.isCohortBased
          : !course.isCohortBased;
      })
      .filter(
        (course) => maxPrice === null || course.priceCents <= maxPrice * 100,
      )
      .sort((a, b) => compareCourses(a, b, sortKey));
  }, [courses, query, tierFilter, formatFilter, sortKey, maxPrice]);

  return (
    <div>
      <h1>Каталог курсов</h1>
      <div className="card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <input
            style={{ flex: '2 1 240px' }}
            placeholder="Поиск по названию…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Поиск по каталогу"
          />
          <select
            value={tierFilter}
            onChange={(e) =>
              setTierFilter(e.target.value as typeof tierFilter)
            }
            aria-label="Фильтр по тарифу"
          >
            <option value="all">Все тарифы</option>
            <option value="basic">Базовый</option>
            <option value="pro">Профессиональный</option>
            <option value="team">Командный</option>
          </select>
          <select
            value={formatFilter}
            onChange={(e) =>
              setFormatFilter(e.target.value as typeof formatFilter)
            }
            aria-label="Фильтр по формату"
          >
            <option value="all">Любой формат</option>
            <option value="self-paced">В своём темпе</option>
            <option value="cohort">По потокам</option>
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            aria-label="Сортировка"
          >
            <option value="title">По названию</option>
            <option value="price-asc">Сначала дешёвые</option>
            <option value="price-desc">Сначала дорогие</option>
          </select>
          <input
            style={{ flex: '1 1 140px' }}
            type="number"
            min={0}
            placeholder="Цена до, ₴"
            value={maxPrice ?? ''}
            onChange={(e) =>
              setMaxPrice(e.target.value === '' ? null : Number(e.target.value))
            }
            aria-label="Максимальная цена"
          />
        </div>
      </div>
      <p>
        Найдено курсов: <strong>{filtered.length}</strong>
      </p>
      {filtered.map((course) => (
        <div className="card" key={course.id}>
          <h2>{course.title}</h2>
          <p>
            <span className="badge">{TIER_LABELS[course.tier]}</span>{' '}
            <span className="badge">
              {course.isCohortBased ? 'Обучение по потокам' : 'В своём темпе'}
            </span>
          </p>
          <p style={{ fontSize: 24, fontWeight: 700 }}>
            {(course.priceCents / 100).toLocaleString('uk-UA')} ₴
          </p>
        </div>
      ))}
      {filtered.length === 0 && (
        <div className="card">
          <p>По заданным условиям ничего не найдено. Попробуйте смягчить фильтры.</p>
        </div>
      )}
    </div>
  );
}
