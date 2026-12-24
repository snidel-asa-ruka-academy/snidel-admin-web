"use client";

import { useState } from "react";
import { ImagePlus, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { CATALOG_STATUS_LABELS, EDIT_LABEL_TEXT, formatVnd, resolveProductImageUrl } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { catalogStatusTone } from "@/lib/statusTone";
import type { EditLabel, ProductSummary } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { ImagesModal } from "@/features/catalog/ImagesModal";
import { ProductModal } from "@/features/catalog/ProductModal";
import { VariantsModal } from "@/features/catalog/VariantsModal";
import {
  useAdminProductsQuery,
  useDeleteProductMutation,
} from "@/features/catalog/useCatalogQueries";

const PAGE_SIZE = 20;

function getEditLabelText(value: string): string {
  return value in EDIT_LABEL_TEXT ? EDIT_LABEL_TEXT[value as EditLabel] : value;
}

export default function ProductsPage() {
  const [page, setPage] = useState(0);
  const productsQuery = useAdminProductsQuery(page, PAGE_SIZE);
  const deleteMutation = useDeleteProductMutation();

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductSummary | null>(null);
  const [variantsProduct, setVariantsProduct] = useState<ProductSummary | null>(null);
  const [imagesProduct, setImagesProduct] = useState<ProductSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openCreate = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const openEdit = (product: ProductSummary) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const openDelete = (product: ProductSummary) => {
    setDeleteError(null);
    setDeleteTarget(product);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setFeedback(`Đã xóa mềm sản phẩm ${deleteTarget.name}.`);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    }
  };

  const data = productsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Sản phẩm</h2>
          <p className="mt-1 text-sm text-mocha">
            Quản lý sản phẩm, biến thể theo màu/kích cỡ và hình ảnh hiển thị trên gian hàng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            onRefresh={() => void productsQuery.refetch()}
            isFetching={productsQuery.isFetching}
            dataUpdatedAt={productsQuery.dataUpdatedAt}
          />
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm sản phẩm
          </Button>
        </div>
      </div>

      {feedback ? (
        <div role="status" className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          {feedback}
        </div>
      ) : null}

      {productsQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải danh sách sản phẩm..." /> : null}

      {productsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách sản phẩm"
          message={getErrorMessage(productsQuery.error)}
          onRetry={() => void productsQuery.refetch()}
        />
      ) : null}

      {!productsQuery.isLoading && !productsQuery.isError && data ? (
        data.items.length === 0 ? (
          <StateView
            variant="empty"
            title="Chưa có dữ liệu sản phẩm"
            message="Bấm “Thêm sản phẩm” để tạo sản phẩm đầu tiên."
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Ảnh</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Sản phẩm</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Danh mục</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Bộ sưu tập</th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Giá cơ sở</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Tồn kho</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Trạng thái</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-greige/60 align-top transition-colors last:border-b-0 hover:bg-cream/50"
                    >
                      <td className="px-4 py-3">
                        {resolveProductImageUrl(product.primaryImageUrl) ? (
                          <img
                            src={resolveProductImageUrl(product.primaryImageUrl) ?? ""}
                            alt={product.name}
                            className="h-14 w-11 rounded-lg border border-greige bg-cream object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-11 items-center justify-center rounded-lg border border-greige bg-cream text-mocha">
                            <ImagePlus className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-charcoal">{product.name}</p>
                        <p className="text-xs text-mocha tabular-nums-lining">{product.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-charcoal">{product.categoryName}</td>
                      <td className="px-4 py-3">
                        {product.editionCode || product.editLabel ? (
                          <div className="flex flex-col items-start gap-1">
                            {product.editionCode ? (
                              <span className="text-xs text-mocha tabular-nums-lining">{product.editionCode}</span>
                            ) : null}
                            {product.editLabel ? (
                              <Badge tone="neutral">{getEditLabelText(product.editLabel)}</Badge>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-mocha">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                        {formatVnd(product.basePrice)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={product.inStock ? "success" : "neutral"}>
                          {product.inStock ? "Còn hàng" : "Hết hàng"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={catalogStatusTone(product.status)}>
                          {CATALOG_STATUS_LABELS[product.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            shape="rounded"
                            size="sm"
                            onClick={() => openEdit(product)}
                            aria-label={`Sửa sản phẩm ${product.name}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            Sửa
                          </Button>
                          <Button
                            variant="secondary"
                            shape="rounded"
                            size="sm"
                            onClick={() => setVariantsProduct(product)}
                            aria-label={`Biến thể của ${product.name}`}
                          >
                            <Layers className="h-4 w-4" aria-hidden="true" />
                            Biến thể
                          </Button>
                          <Button
                            variant="secondary"
                            shape="rounded"
                            size="sm"
                            onClick={() => setImagesProduct(product)}
                            aria-label={`Hình ảnh của ${product.name}`}
                          >
                            <ImagePlus className="h-4 w-4" aria-hidden="true" />
                            Ảnh
                          </Button>
                          <Button
                            variant="danger"
                            shape="rounded"
                            size="sm"
                            onClick={() => openDelete(product)}
                            aria-label={`Xóa mềm ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Xóa
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPageChange={setPage} disabled={productsQuery.isFetching} />
          </div>
        )
      ) : null}

      <ProductModal
        open={productModalOpen}
        product={editingProduct}
        onClose={() => setProductModalOpen(false)}
      />
      <VariantsModal
        open={Boolean(variantsProduct)}
        product={variantsProduct}
        onClose={() => setVariantsProduct(null)}
      />
      <ImagesModal
        open={Boolean(imagesProduct)}
        product={imagesProduct}
        onClose={() => setImagesProduct(null)}
      />

      <Modal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa mềm sản phẩm"
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-charcoal">
            Bạn có chắc muốn xóa mềm sản phẩm{" "}
            <span className="font-semibold">{deleteTarget?.name}</span>? Sản phẩm sẽ bị ẩn khỏi gian hàng bán.
          </p>
          {deleteError ? (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
              {deleteError}
            </div>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={deleteMutation.isPending}
              onClick={() => void confirmDelete()}
            >
              Xác nhận xóa
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
