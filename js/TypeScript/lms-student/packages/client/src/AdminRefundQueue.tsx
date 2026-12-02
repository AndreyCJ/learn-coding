import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './store';

interface RefundRequestView {
  id: string;
  status: 'pending' | 'approved' | 'denied';
  requestedAt: string;
  amountCents: number;
  studentEmail: string;
  courseTitle: string;
}

export function AdminRefundQueue() {
  const [requests, setRequests] = useState<RefundRequestView[]>([]);
  const [lastRefundId, setLastRefundId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await apiFetch<{ requests: RefundRequestView[] }>(
      '/api/refund-requests',
    );
    if (result.ok) setRequests(result.data.requests);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function approve(id: string) {
    const result = await apiFetch<{ refund: { refundId: string } }>(
      `/api/refund-requests/${id}/approve`,
      { method: 'POST' },
    );
    if (result.ok) setLastRefundId(result.data.refund.refundId);
    await load();
  }

  async function deny(id: string) {
    await apiFetch(`/api/refund-requests/${id}/deny`, { method: 'POST' });
    await load();
  }

  return (
    <div>
      <h1>Очередь заявок на возврат</h1>
      {lastRefundId && (
        <p className="card" data-testid="last-refund-id">
          PayGate обработал возврат: <strong>{lastRefundId}</strong>
        </p>
      )}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Студент</th>
              <th>Курс</th>
              <th>Сумма</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} data-testid={`refund-request-${request.id}`}>
                <td>{request.studentEmail}</td>
                <td>{request.courseTitle}</td>
                <td>{(request.amountCents / 100).toFixed(2)} ₴</td>
                <td>
                  <span
                    className={`badge ${
                      request.status === 'approved'
                        ? 'green'
                        : request.status === 'denied'
                          ? 'red'
                          : ''
                    }`}
                  >
                    {request.status}
                  </span>
                </td>
                <td>
                  {request.status === 'pending' && (
                    <span style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="primary"
                        onClick={() => approve(request.id)}
                      >
                        Одобрить
                      </button>
                      <button
                        className="secondary"
                        onClick={() => deny(request.id)}
                      >
                        Отклонить
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={5}>Заявок пока нет.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
