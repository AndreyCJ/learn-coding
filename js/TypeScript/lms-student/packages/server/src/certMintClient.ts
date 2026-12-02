import type {
  CertMintIssueRequest,
  CertMintIssueResponse,
} from '@lms/shared';

export interface CertMintClient {
  issue(request: CertMintIssueRequest): Promise<CertMintIssueResponse>;
}

export function createCertMintClient(baseUrl: string): CertMintClient {
  return {
    async issue(request) {
      const response = await fetch(`${baseUrl}/fake-certmint/issue`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        throw new Error(`CertMint responded with ${response.status}`);
      }
      return (await response.json()) as CertMintIssueResponse;
    },
  };
}
