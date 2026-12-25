import { apiRequest } from "@/lib/apiClient";

export interface ObservabilityRoute {
  group: string;
  requests: number;
  clientErrors: number;
  serverErrors: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
}

export type OutboxStatus = "PENDING" | "SENT" | "FAILED";

export interface ObservabilitySummary {
  totalRequests: number;
  totalServerErrors: number;
  errorRatePct: number;
  checkoutRequests: number;
  checkoutErrorRatePct: number;
  heapUsedMb: number;
  heapMaxMb: number;
  outboxCounts?: Partial<Record<OutboxStatus, number>>;
  routes: ObservabilityRoute[];
}

export interface OutboxItem {
  id: number;
  eventType: string;
  recipientEmail?: string | null;
  subject: string;
  status: OutboxStatus;
  attempts: number;
  maxAttempts: number;
  lastError?: string | null;
  nextAttemptAt?: string | null;
  sentAt?: string | null;
  createdAt?: string | null;
}

export interface OutboxResponse {
  counts: Record<OutboxStatus, number>;
  items: OutboxItem[];
}

export interface OutboxRetryResponse {
  id: number;
  status: string;
}

export interface MfaStatus {
  mfaEnabled: boolean;
}

export interface MfaSetupResponse {
  secret: string;
  otpauthUri: string;
}

export function fetchObservabilitySummary(): Promise<ObservabilitySummary> {
  return apiRequest<ObservabilitySummary>("/api/v1/admin/observability/summary");
}

export function fetchOutbox(status?: OutboxStatus, limit = 30): Promise<OutboxResponse> {
  return apiRequest<OutboxResponse>("/api/v1/admin/outbox", {
    query: { status, limit },
  });
}

export function retryOutbox(id: number): Promise<OutboxRetryResponse> {
  return apiRequest<OutboxRetryResponse>(`/api/v1/admin/outbox/${id}/retry`, {
    method: "POST",
  });
}

export function fetchMfaStatus(): Promise<MfaStatus> {
  return apiRequest<MfaStatus>("/api/v1/staff/auth/mfa/status");
}

export function setupMfa(): Promise<MfaSetupResponse> {
  return apiRequest<MfaSetupResponse>("/api/v1/staff/auth/mfa/setup", {
    method: "POST",
  });
}

export function enableMfa(totpCode: string): Promise<MfaStatus> {
  return apiRequest<MfaStatus>("/api/v1/staff/auth/mfa/enable", {
    method: "POST",
    body: { totpCode },
  });
}

export function disableMfa(totpCode: string): Promise<MfaStatus> {
  return apiRequest<MfaStatus>("/api/v1/staff/auth/mfa/disable", {
    method: "POST",
    body: { totpCode },
  });
}
