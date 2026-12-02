import type {
  PayGateRefundRequest,
  PayGateRefundResponse,
} from '@lms/shared';

export interface PayGateClient {
  refund(request: PayGateRefundRequest): Promise<PayGateRefundResponse>;
}

export function createPayGateClient(baseUrl: string): PayGateClient {
  return {
    async refund(request) {
      const response = await fetch(`${baseUrl}/fake-paygate/refund`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        throw new Error(`PayGate responded with ${response.status}`);
      }
      return (await response.json()) as PayGateRefundResponse;
    },
  };
}
