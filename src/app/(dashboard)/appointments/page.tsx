"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { StateView } from "@/components/ui/StateView";
import { formatDateTimeVN } from "@/lib/format";
import { useAuthStore } from "@/features/auth/authStore";

interface AppointmentRow {
  appointmentCode: string;
  customerName: string;
  customerEmail: string;
  mode: string;
  scheduledAt: string;
  shareClosetConsent: boolean;
  status: string;
}

export default function AppointmentsPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const allowed = role === "ADMIN" || role === "CSKH";
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["admin", "appointments"],
    queryFn: () => apiRequest<AppointmentRow[]>("/api/v1/admin/appointments"),
    enabled: allowed,
  });

  const updateStatus = useMutation({
    mutationFn: ({ code, status }: { code: string; status: string }) =>
      apiRequest(`/api/v1/admin/appointments/${code}`, { method: "PATCH", body: { status } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "appointments"] }),
  });

  if (!allowed) {
    return <StateView variant="forbidden" message="Chỉ ADMIN hoặc CSKH được quản lý lịch tư vấn 1-1." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mocha">
          Clienteling 1-1 · F10
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
          Lịch tư vấn riêng
        </h1>
      </div>

      {query.isPending ? (
        <StateView variant="loading" message="Đang tải lịch hẹn..." />
      ) : query.isError || !query.data ? (
        <StateView variant="error" message="Không lấy được danh sách lịch hẹn." onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <StateView variant="empty" message="Chưa có lịch hẹn tư vấn nào." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
          <table className="min-w-full divide-y divide-greige text-left text-sm">
            <thead className="bg-alabaster text-[11px] uppercase tracking-[0.12em] text-mocha">
              <tr>
                <th className="px-4 py-3">Mã hẹn</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Hình thức</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Chia sẻ tủ đồ</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-greige/70">
              {query.data.map((a) => (
                <tr key={a.appointmentCode}>
                  <td className="px-4 py-3 font-mono text-xs">{a.appointmentCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-charcoal">{a.customerName}</div>
                    <div className="text-xs text-mocha">{a.customerEmail}</div>
                  </td>
                  <td className="px-4 py-3"><Badge tone="info">{a.mode}</Badge></td>
                  <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                    {formatDateTimeVN(a.scheduledAt)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {a.shareClosetConsent ? "Đã đồng ý" : "Chưa chia sẻ"}
                  </td>
                  <td className="px-4 py-3"><Badge tone="neutral">{a.status}</Badge></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {a.status === "REQUESTED" ? (
                      <Button size="sm" onClick={() => updateStatus.mutate({ code: a.appointmentCode, status: "CONFIRMED" })}>
                        Xác nhận
                      </Button>
                    ) : null}
                    {a.status === "CONFIRMED" ? (
                      <Button size="sm" variant="secondary" onClick={() => updateStatus.mutate({ code: a.appointmentCode, status: "COMPLETED" })}>
                        Hoàn tất
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
