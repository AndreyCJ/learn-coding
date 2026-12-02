import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './store';
import { CertificateLink } from './CertificateLink';

interface Course {
  id: string;
  title: string;
  tier: string;
}

interface Progress {
  completed: number;
  total: number;
  percent: number;
}

interface EnrollmentView {
  id: string;
  status: string;
  course: Course | null;
  progress: Progress;
  certificateUrl: string | null;
}

interface Lesson {
  id: string;
  position: number;
  title: string;
  completed: boolean;
}

function LessonList({
  enrollmentId,
  onProgress,
}: {
  enrollmentId: string;
  onProgress: () => void;
}) {
  const [lessons, setLessons] = useState<Lesson[]>([]);

  const load = useCallback(async () => {
    const result = await apiFetch<{ lessons: Lesson[] }>(
      `/api/enrollments/${enrollmentId}/lessons`,
    );
    if (result.ok) setLessons(result.data.lessons);
  }, [enrollmentId]);

  useEffect(() => {
    load();
  }, [load]);

  async function complete(lessonId: string) {
    await apiFetch(
      `/api/enrollments/${enrollmentId}/lessons/${lessonId}/complete`,
      { method: 'POST' },
    );
    await load();
    onProgress();
  }

  return (
    <table>
      <tbody>
        {lessons.map((lesson) => (
          <tr key={lesson.id}>
            <td>
              {lesson.position}. {lesson.title}
            </td>
            <td style={{ width: 220 }}>
              {lesson.completed ? (
                <span className="badge green">Пройден</span>
              ) : (
                <button
                  className="primary"
                  onClick={() => complete(lesson.id)}
                  data-testid={`complete-${lesson.id}`}
                >
                  Пройти урок
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EnrollmentCard({
  enrollment,
  onRefresh,
}: {
  enrollment: EnrollmentView;
  onRefresh: () => void;
}) {
  const [showLessons, setShowLessons] = useState(false);
  const [refundMessage, setRefundMessage] = useState<string | null>(null);

  async function requestRefund() {
    const result = await apiFetch<{
      decision: { eligible: boolean; reason?: string };
    }>('/api/refund-requests', {
      method: 'POST',
      body: JSON.stringify({ enrollmentId: enrollment.id }),
    });
    if (result.ok) {
      setRefundMessage('Заявка на возврат создана и ждёт решения администратора.');
    } else {
      const reason = result.data.decision?.reason ?? 'unknown';
      setRefundMessage(`Возврат недоступен: ${reason}`);
    }
  }

  return (
    <div className="card" data-testid={`enrollment-${enrollment.id}`}>
      <h2>{enrollment.course?.title ?? enrollment.id}</h2>
      {enrollment.status === 'refunded' && (
        <p>
          <span className="badge red">Возврат оформлен</span>
        </p>
      )}
      <div className="progress-track" aria-label="Прогресс по курсу">
        <div
          className="progress-fill"
          style={{ width: `${enrollment.progress.percent}%` }}
        />
      </div>
      <p data-testid={`progress-${enrollment.id}`}>
        Пройдено {enrollment.progress.completed} из {enrollment.progress.total}{' '}
        уроков ({enrollment.progress.percent}%)
      </p>
      <p>
        <CertificateLink
          enrollmentId={enrollment.id}
          percent={enrollment.progress.percent}
          certificateUrl={enrollment.certificateUrl}
        />
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button className="primary" onClick={() => setShowLessons((v) => !v)}>
          {showLessons ? 'Скрыть уроки' : 'Показать уроки'}
        </button>
        {enrollment.status === 'active' && (
          <button className="secondary" onClick={requestRefund}>
            Запросить возврат
          </button>
        )}
      </div>
      {refundMessage && <p data-testid="refund-message">{refundMessage}</p>}
      {showLessons && (
        <LessonList enrollmentId={enrollment.id} onProgress={onRefresh} />
      )}
    </div>
  );
}

export function StudentDashboard() {
  const [enrollments, setEnrollments] = useState<EnrollmentView[]>([]);

  const load = useCallback(async () => {
    const result = await apiFetch<{ enrollments: EnrollmentView[] }>(
      '/api/enrollments/mine',
    );
    if (result.ok) setEnrollments(result.data.enrollments);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1>Мои курсы</h1>
      {enrollments.length === 0 && (
        <p>У вас пока нет купленных курсов. Загляните в каталог!</p>
      )}
      {enrollments.map((enrollment) => (
        <EnrollmentCard
          key={enrollment.id}
          enrollment={enrollment}
          onRefresh={load}
        />
      ))}
    </div>
  );
}
