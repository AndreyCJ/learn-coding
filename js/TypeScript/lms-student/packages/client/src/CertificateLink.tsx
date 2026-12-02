import { useEffect, useState } from 'react';
import { apiFetch } from './store';

interface CertificateRecord {
  enrollmentId: string;
  certificateUrl: string;
}

interface Props {
  enrollmentId: string;
  percent: number;
  certificateUrl: string | null;
}

export function CertificateLink({ enrollmentId, percent, certificateUrl }: Props) {
  const [url, setUrl] = useState<string | null>(certificateUrl);

  useEffect(() => {
    setUrl(certificateUrl);
  }, [certificateUrl]);

  useEffect(() => {
    if (percent !== 100 || url) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      const result = await apiFetch<{ certificates: CertificateRecord[] }>(
        '/api/certificates/mine',
      );
      if (cancelled || !result.ok) return;
      const match = result.data.certificates.find(
        (c) => c.enrollmentId === enrollmentId,
      );
      if (match) {
        setUrl(match.certificateUrl);
        clearInterval(interval);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [percent, url, enrollmentId]);

  if (percent !== 100) return null;

  if (!url) {
    return <span className="badge">Сертификат ещё не готов…</span>;
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" data-testid="certificate-link">
      Открыть сертификат
    </a>
  );
}
