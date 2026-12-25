"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, TrendingUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StateView } from "@/components/ui/StateView";
import { formatVnd } from "@/lib/format";
import { useAuthStore } from "@/features/auth/authStore";
import { fetchFunnelAnalytics } from "@/features/analytics/analyticsApi";

const TOOL_LABELS: Record<string, string> = {
  USE_SIZE_TWIN: "Size Twin",
  USE_TRYON: "AI Virtual Try-On",
  USE_PERSONAL_COLOR: "Personal Color",
  USE_AI_STYLIST: "AI Voice Stylist",
};

export default function AnalyticsPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const [days, setDays] = useState(30);
  const allowed = role === "ADMIN" || role === "MERCHANDISER";

  const query = useQuery({
    queryKey: ["admin", "analytics", "funnel", days],
    queryFn: () => fetchFunnelAnalytics(days),
    enabled: allowed,
  });

  if (!allowed) {
    return (
      <StateView
        variant="forbidden"
        message="Báo cáo Funnel Analytics AI chỉ dành cho ADMIN hoặc MERCHANDISER."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mocha">
            Hiệu quả chuyển đổi · Nội bộ
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
            Funnel &amp; AI Attribution
          </h1>
        </div>
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                days === d
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-greige bg-white text-mocha hover:border-charcoal/40"
              }`}
            >
              {d} ngày
            </button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <StateView variant="loading" message="Đang tính toán phễu chuyển đổi..." />
      ) : query.isError || !query.data ? (
        <StateView
          variant="error"
          message="Không lấy được dữ liệu Funnel Analytics."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-greige bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mocha">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Phiên có dùng AI
                </p>
                <Badge tone="success">AI-Assisted</Badge>
              </div>
              <p className="mt-3 text-3xl font-semibold text-charcoal tabular-nums-lining">
                {query.data.aiAssisted.paidConversionRate}%
              </p>
              <p className="mt-1 text-xs text-mocha">
                {query.data.aiAssisted.paidSessions} / {query.data.aiAssisted.sessionsCount} phiên
                chốt đơn · ATC {query.data.aiAssisted.addToCartRate}% · Doanh thu{" "}
                {formatVnd(query.data.aiAssisted.attributedRevenue)}
              </p>
            </article>

            <article className="rounded-2xl border border-greige bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mocha">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" /> Phiên duyệt thường
                </p>
                <Badge tone="neutral">Baseline</Badge>
              </div>
              <p className="mt-3 text-3xl font-semibold text-charcoal tabular-nums-lining">
                {query.data.baseline.paidConversionRate}%
              </p>
              <p className="mt-1 text-xs text-mocha">
                {query.data.baseline.paidSessions} / {query.data.baseline.sessionsCount} phiên chốt
                đơn · ATC {query.data.baseline.addToCartRate}% · Doanh thu{" "}
                {formatVnd(query.data.baseline.attributedRevenue)}
              </p>
            </article>
          </div>

          <section className="overflow-hidden rounded-2xl border border-greige bg-white">
            <div className="flex items-center gap-2 border-b border-greige px-5 py-4">
              <TrendingUp className="h-4 w-4 text-mocha" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-charcoal">Phân tách theo từng công cụ AI</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-greige text-left text-sm">
                <thead className="bg-alabaster text-[11px] uppercase tracking-[0.12em] text-mocha">
                  <tr>
                    <th className="px-5 py-3 font-medium">Công cụ</th>
                    <th className="px-5 py-3 text-right font-medium">Số phiên</th>
                    <th className="px-5 py-3 text-right font-medium">Phiên chốt đơn</th>
                    <th className="px-5 py-3 text-right font-medium">Tỷ lệ chuyển đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-greige/70">
                  {query.data.toolBreakdown.map((row) => (
                    <tr key={row.toolEvent} className="hover:bg-alabaster/60">
                      <td className="px-5 py-3 font-medium text-charcoal">
                        {TOOL_LABELS[row.toolEvent] ?? row.toolEvent}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums-lining text-mocha">
                        {row.sessionsCount.toLocaleString("vi-VN")}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums-lining text-charcoal">
                        {row.paidSessions.toLocaleString("vi-VN")}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums-lining text-charcoal">
                        {row.paidConversionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
