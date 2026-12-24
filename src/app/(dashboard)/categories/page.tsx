"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { CATALOG_STATUS_LABELS } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { catalogStatusTone } from "@/lib/statusTone";
import type { Category } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { CategoryModal } from "@/features/catalog/CategoryModal";
import { useAdminCategoriesQuery } from "@/features/catalog/useCatalogQueries";

export default function CategoriesPage() {
  const categoriesQuery = useAdminCategoriesQuery();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const openCreate = () => {
    setEditingCategory(null);
    setModalOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    setModalOpen(true);
  };

  const data = categoriesQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Danh mục</h2>
          <p className="mt-1 text-sm text-mocha">
            Quản lý toàn bộ danh mục sản phẩm, bao gồm cả danh mục đang ẩn khỏi gian hàng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            onRefresh={() => void categoriesQuery.refetch()}
            isFetching={categoriesQuery.isFetching}
            dataUpdatedAt={categoriesQuery.dataUpdatedAt}
          />
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm danh mục
          </Button>
        </div>
      </div>

      {categoriesQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải danh mục..." /> : null}

      {categoriesQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh mục"
          message={getErrorMessage(categoriesQuery.error)}
          onRetry={() => void categoriesQuery.refetch()}
        />
      ) : null}

      {!categoriesQuery.isLoading && !categoriesQuery.isError && data ? (
        data.length === 0 ? (
          <StateView
            variant="empty"
            title="Chưa có dữ liệu danh mục"
            message="Bấm “Thêm danh mục” để tạo danh mục đầu tiên."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-greige bg-cream/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Thứ tự</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Tên danh mục</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Slug</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Mô tả</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Trạng thái</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {data.map((category) => (
                  <tr
                    key={category.id}
                    className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                  >
                    <td className="px-4 py-3 text-charcoal tabular-nums-lining">{category.displayOrder}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">{category.name}</p>
                      <p className="text-xs text-mocha tabular-nums-lining">#{category.id}</p>
                    </td>
                    <td className="px-4 py-3 text-charcoal tabular-nums-lining">{category.slug}</td>
                    <td className="max-w-[280px] px-4 py-3 text-mocha">
                      <span className="line-clamp-2">{category.description || "—"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={catalogStatusTone(category.status)}>
                        {CATALOG_STATUS_LABELS[category.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="secondary"
                        shape="rounded"
                        size="sm"
                        onClick={() => openEdit(category)}
                        aria-label={`Sửa danh mục ${category.name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Sửa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <CategoryModal
        open={modalOpen}
        category={editingCategory}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
