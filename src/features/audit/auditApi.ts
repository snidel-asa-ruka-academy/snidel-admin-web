import { apiRequest } from "@/lib/apiClient";

export interface AuditLogItem {
  id: number;
  actorUserId?: number | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeSnapshot?: string | null;
  afterSnapshot?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface AuditLogPageResponse {
  items: AuditLogItem[];
  meta: {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
  };
}

export interface AuditLogFilter {
  action?: string;
  entityType?: string;
  actorEmail?: string;
  page?: number;
  size?: number;
}

export function fetchAuditLogs(filter: AuditLogFilter = {}): Promise<AuditLogPageResponse> {
  const params = new URLSearchParams();
  if (filter.action) params.set("action", filter.action);
  if (filter.entityType) params.set("entityType", filter.entityType);
  if (filter.actorEmail) params.set("actorEmail", filter.actorEmail);
  params.set("page", String(filter.page ?? 0));
  params.set("size", String(filter.size ?? 20));
  return apiRequest<AuditLogPageResponse>(`/api/v1/admin/audit-logs?${params.toString()}`);
}
