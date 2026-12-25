"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { StateView } from "@/components/ui/StateView";
import { useAuthStore } from "@/features/auth/authStore";

interface CmsBlock {
  blockKey: string;
  title: string;
  payloadJson: string;
  active: boolean;
  updatedAt: string;
}

export default function CmsPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const allowed = role === "ADMIN" || role === "MERCHANDISER";
  const qc = useQueryClient();
  const [editing, setEditing] = useState<CmsBlock | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin", "cms"],
    queryFn: () => apiRequest<CmsBlock[]>("/api/v1/admin/cms/blocks"),
    enabled: allowed,
  });

  const saveMutation = useMutation({
    mutationFn: (b: CmsBlock) =>
      apiRequest<CmsBlock>(`/api/v1/admin/cms/blocks/${encodeURIComponent(b.blockKey)}`, {
        method: "PUT",
        body: { title: b.title, payloadJson: draft, active: b.active },
      }),
    onSuccess: () => {
      setEditing(null);
      setError(null);
      void qc.invalidateQueries({ queryKey: ["admin", "cms"] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Lưu CMS thất bại."),
  });

  if (!allowed) {
    return <StateView variant="forbidden" message="Chỉ ADMIN hoặc MERCHANDISER được chỉnh sửa Editorial CMS." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mocha">
          Nội dung động · F16
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
          Editorial CMS
        </h1>
      </div>

      {query.isPending ? (
        <StateView variant="loading" message="Đang tải các khối nội dung..." />
      ) : query.isError || !query.data ? (
        <StateView variant="error" message="Không lấy được dữ liệu CMS." onRetry={() => void query.refetch()} />
      ) : (
        <div className="grid gap-4">
          {query.data.map((block) => (
            <div key={block.blockKey} className="rounded-2xl border border-greige bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-mocha">{block.blockKey}</p>
                  <h2 className="text-base font-semibold text-charcoal">{block.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={block.active ? "success" : "neutral"}>
                    {block.active ? "Hiển thị" : "Ẩn"}
                  </Badge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditing(block);
                      setError(null);
                      try {
                        setDraft(JSON.stringify(JSON.parse(block.payloadJson), null, 2));
                      } catch {
                        setDraft(block.payloadJson);
                      }
                    }}
                  >
                    Chỉnh sửa JSON
                  </Button>
                </div>
              </div>
              {editing?.blockKey === block.blockKey ? (
                <div className="mt-4 space-y-3 border-t border-greige pt-4">
                  <textarea
                    rows={8}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="w-full rounded-xl border border-greige bg-alabaster p-3 font-mono text-xs text-charcoal"
                  />
                  {error ? <p className="text-xs text-danger">{error}</p> : null}
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>
                      Hủy
                    </Button>
                    <Button
                      size="sm"
                      isLoading={saveMutation.isPending}
                      onClick={() => saveMutation.mutate(block)}
                    >
                      Lưu thay đổi
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
