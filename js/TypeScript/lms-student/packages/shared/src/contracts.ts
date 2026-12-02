export type UserRole = 'student' | 'author' | 'admin';
export type CourseTier = 'basic' | 'pro' | 'team';
export type CourseStatus = 'draft' | 'published' | 'archived';
export type CohortStatus = 'upcoming' | 'active' | 'finished';
export type EnrollmentStatus = 'active' | 'refunded' | 'completed';
export type RefundRequestStatus = 'pending' | 'approved' | 'denied';
export type CertificateTemplateId = 'v1' | 'v2' | 'v3';

export interface RefundDecision {
  eligible: boolean;
  reason?: string;
}

export interface RefundFacts {
  isGroupOrder: boolean;
  purchasedAt: Date;
  cohortStartsAt: Date | null;
  hasCertificate: boolean;
  certificateTemplateId: CertificateTemplateId | null;
  existingRefundRequestStatus: RefundRequestStatus | null;
  progressPercent: number;
}

export interface ProgressResult {
  completed: number;
  total: number;
  percent: number;
}

export interface CertMintIssueRequest {
  enrollmentId: string;
  studentName: string;
  courseTitle: string;
  templateId: CertificateTemplateId;
}

export interface CertMintIssueResponse {
  certificateUrl: string;
  issuedAt: string;
}

export interface PayGateRefundRequest {
  paymentId: string;
  amountCents: number;
}

export interface PayGateRefundResponse {
  refundId: string;
  status: 'processed';
}
