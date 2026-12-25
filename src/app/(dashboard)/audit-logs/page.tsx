"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StateView } from "@/components/ui/StateView";
import { formatDateTimeVN } from "@/lib/format";
import { userRoleTone } from "@/lib/statusTone";
import { useAuthStore } from "@/features/auth/authStore";
import { fetchAuditLogs, type AuditLogItem } from "@/features/audit/auditApi";
import type { UserRole } from "@/types/api";

function prettyJson(raw?: string | null): string {
  if (!raw) return "—";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function AuditLogsPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const [action, setAction] = useState("");
  const [actorEmail, setActorEmail] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const query = useQuery({
    queryKey: ["admin", "audit-logs", action, actorEmail, page],
    queryFn: () =>
      fetchAuditLogs({
        action: action.trim() || undefined,
        actorEmail: actorEmail.trim() || undefined,
        page,
        size: 20,
      }),
    enabled: role === "ADMIN",
  });

  if (role !== "ADMIN") {
    return (
      <StateView
        variant="forbidden"
        message="Nhật ký kiểm toán (Audit Log) chỉ dành cho Quản trị viên (ADMIN)."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mocha">
            Quản trị hệ thống · Bất biến
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
            Nhật ký kiểm toán (Audit Log)
          </h1>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="Hành động"
            placeholder="VD: STORE_CREDIT_ADJUST"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
          />
          <Input
            label="Email nhân sự"
            placeholder="admin@snidel.vn"
            value={actorEmail}
            onChange={(e) => {
              setActorEmail(e.target.value);
              setPage(0);
            }}
          />
        </div>
      </div>

      {query.isPending ? (
        <StateView variant="loading" message="Đang tải nhật ký kiểm toán..." />
      ) : query.isError ? (
        <StateView
          variant="error"
          message="Không tải được nhật ký kiểm toán."
          onRetry={() => void query.refetch()}
        />
      ) : !query.data || query.data.items.length === 0 ? (
        <StateView variant="empty" message="Chưa có bản ghi kiểm toán nào phù hợp." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-greige bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-greige text-left text-sm">
              <thead className="bg-alabaster text-[11px] uppercase tracking-[0.12em] text-mocha">
                <tr>
                  <th className="px-4 py-3 font-medium">Thời gian</th>
                  <th className="px-4 py-3 font-medium">Người thực hiện</th>
                  <th className="px-4 py-3 font-medium">Hành động</th>
                  <th className="px-4 py-3 font-medium">Đối tượng</th>
                  <th className="px-4 py-3 font-medium">IP</th>
                  <th className="px-4 py-3 font-medium text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-greige/70">
                {query.data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-alabaster/60">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-mocha tabular-nums-lining">
                      {formatDateTimeVN(item.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-charcoal">{item.actorEmail}</div>
                      <div className="mt-0.5">
                        <Badge tone={userRoleTone((item.actorRole as UserRole) || "STAFF")}>
                          {item.actorRole}
                        </Badge>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-charcoal">
                      {item.action}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-mocha">
                      {item.entityType} #{item.entityId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-mocha">
                      {item.ipAddress || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Button variant="secondary" size="sm" onClick={() => setSelected(item)}>
                        Xem snapshot
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-greige px-4 py-3 text-xs text-mocha">
            <span>
              Trang {page + 1} / {Math.max(1, query.data.meta.totalPages)} ·{" "}
              {query.data.meta.totalElements} bản ghi
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Trước
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page + 1 >= query.data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Snapshot · ${selected.action}` : "Snapshot"}
      >
        {selected ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-mocha">
                Trước thay đổi
              </p>
              <pre className="max-h-72 overflow-auto rounded-xl border border-greige bg-alabaster p-3 text-xs text-charcoal">
                {prettyJson(selected.beforeSnapshot)}
              </pre>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-mocha">
                Sau thay đổi
              </p>
              <pre className="max-h-72 overflow-auto rounded-xl border border-greige bg-alabaster p-3 text-xs text-charcoal">
                {prettyJson(selected.afterSnapshot)}
              </pre>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
