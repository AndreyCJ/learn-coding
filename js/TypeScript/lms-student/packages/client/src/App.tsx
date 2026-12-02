import { useEffect, useState } from 'react';
import { useAppStore, apiFetch, type CurrentUser } from './store';
import { StudentDashboard } from './StudentDashboard';
import { AdminRefundQueue } from './AdminRefundQueue';
import { AdminAnalyticsDashboard } from './AdminAnalyticsDashboard';
import { CourseCatalogSearch } from './CourseCatalogSearch';

function LoginForm() {
  const setUser = useAppStore((s) => s.setUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const result = await apiFetch<{ user: CurrentUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!result.ok) {
      setError('Неверный email или пароль');
      return;
    }
    setUser(result.data.user);
  }

  return (
    <div className="card" style={{ maxWidth: 460, margin: '80px auto' }}>
      <h1>Вход в онлайн-школу</h1>
      <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
        <label>
          Email
          <input
            style={{ width: '100%' }}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@school.test"
          />
        </label>
        <label>
          Пароль
          <input
            style={{ width: '100%' }}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p style={{ color: '#b23a48' }}>{error}</p>}
        <button className="primary" type="submit">
          Войти
        </button>
      </form>
    </div>
  );
}

export function App() {
  const { user, view, setUser, setView } = useAppStore();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    apiFetch<{ user: CurrentUser }>('/api/auth/me').then((result) => {
      if (result.ok) setUser(result.data.user);
      setChecked(true);
    });
  }, [setUser]);

  if (!checked) return null;
  if (!user) return <LoginForm />;

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <strong style={{ fontSize: 22, marginRight: 12 }}>Онлайн-школа</strong>
        <button
          className={view === 'dashboard' ? 'active' : ''}
          onClick={() => setView('dashboard')}
        >
          Мои курсы
        </button>
        <button
          className={view === 'catalog' ? 'active' : ''}
          onClick={() => setView('catalog')}
        >
          Каталог
        </button>
        {user.role === 'admin' && (
          <>
            <button
              className={view === 'refund-queue' ? 'active' : ''}
              onClick={() => setView('refund-queue')}
            >
              Возвраты
            </button>
            <button
              className={view === 'analytics' ? 'active' : ''}
              onClick={() => setView('analytics')}
            >
              Аналитика
            </button>
          </>
        )}
        <span style={{ marginLeft: 'auto' }}>{user.email}</span>
        <button onClick={logout}>Выйти</button>
      </nav>
      {view === 'dashboard' && <StudentDashboard />}
      {view === 'catalog' && <CourseCatalogSearch />}
      {view === 'refund-queue' && user.role === 'admin' && <AdminRefundQueue />}
      {view === 'analytics' && user.role === 'admin' && (
        <AdminAnalyticsDashboard />
      )}
    </div>
  );
}
