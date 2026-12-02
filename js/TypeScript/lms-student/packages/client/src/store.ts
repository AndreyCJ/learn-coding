import { create } from 'zustand';

export interface CurrentUser {
  id: string;
  email: string;
  role: 'student' | 'author' | 'admin';
}

export type View =
  | 'dashboard'
  | 'refund-queue'
  | 'analytics'
  | 'catalog';

interface AppState {
  user: CurrentUser | null;
  view: View;
  setUser: (user: CurrentUser | null) => void;
  setView: (view: View) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  view: 'dashboard',
  setUser: (user) => set({ user }),
  setView: (view) => set({ view }),
}));

export async function apiFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T }> {
  const response = await fetch(url, {
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    ...init,
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok, status: response.status, data };
}
