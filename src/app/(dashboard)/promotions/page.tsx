"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { StateView } from "@/components/ui/StateView";
import { formatVnd } from "@/lib/format";
import { useAuthStore } from "@/features/auth/authStore";

interface PromotionRule {
  id: number;
  code: string;
  name: string;
  ruleType: string;
  minOrderAmount: number;
  minItems: number;
  discountPercent?: number | null;
  discountAmount?: number | null;
  maxDiscount?: number | null;
  active: boolean;
}

export default function PromotionsPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const allowed = role === "ADMIN" || role === "MERCHANDISER";
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["admin", "promotions"],
    queryFn: () => apiRequest<PromotionRule[]>("/api/v1/admin/promotions"),
    enabled: allowed,
  });

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      apiRequest(`/api/v1/admin/promotions/${id}/status`, {
        method: "PATCH",
        body: { active },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "promotions"] }),
  });

  if (!allowed) {
    return <StateView variant="forbidden" message="Chỉ ADMIN hoặc MERCHANDISER được quản lý Khuyến mãi Look." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mocha">
          Khuyến mãi tự động · F03
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
          Bundle &amp; Gift-with-Purchase
        </h1>
      </div>

      {query.isPending ? (
        <StateView variant="loading" message="Đang tải chương trình khuyến mãi..." />
      ) : query.isError || !query.data ? (
        <StateView variant="error" message="Không lấy được danh sách khuyến mãi." onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <StateView variant="empty" message="Chưa có chương trình nào." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
          <table className="min-w-full divide-y divide-greige text-left text-sm">
            <thead className="bg-alabaster text-[11px] uppercase tracking-[0.12em] text-mocha">
              <tr>
                <th className="px-4 py-3">Mã</th>
                <th className="px-4 py-3">Chương trình</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3">Điều kiện</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-greige/70">
              {query.data.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs text-charcoal">{r.code}</td>
                  <td className="px-4 py-3 font-medium text-charcoal">{r.name}</td>
                  <td className="px-4 py-3"><Badge tone="info">{r.ruleType}</Badge></td>
                  <td className="px-4 py-3 text-xs text-mocha">
                    Tối thiểu {r.minItems} món · {formatVnd(r.minOrderAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={r.active ? "success" : "neutral"}>
                      {r.active ? "Đang chạy" : "Đã tắt"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => toggle.mutate({ id: r.id, active: !r.active })}
                    >
                      {r.active ? "Tạm tắt" : "Kích hoạt"}
                    </Button>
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
