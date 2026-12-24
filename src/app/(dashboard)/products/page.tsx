"use client";

import { useMemo, useState } from "react";
import { Download, ImagePlus, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import {
  CATALOG_STATUS_LABELS,
  EDIT_LABEL_TEXT,
  formatVnd,
  resolveProductImageUrl,
  slugifyVi,
} from "@/lib/format";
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
const LOW_STOCK_THRESHOLD = 5;

type ProductRow = ProductSummary & { totalStock?: number | null };
type EditionFilter = "ALL" | "1023" | "1201";
type StockFilter = "ALL" | "LOW" | "OUT";

const EDITION_OPTIONS: { value: EditionFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "1023", label: "1023 · My Select" },
  { value: "1201", label: "1201 · Holiday" },
];

const STOCK_OPTIONS: { value: StockFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "LOW", label: "Sắp hết (≤ 5)" },
  { value: "OUT", label: "Hết hàng" },
];

function getEditLabelText(value: string): string {
  return value in EDIT_LABEL_TEXT ? EDIT_LABEL_TEXT[value as EditLabel] : value;
}

function getTotalStock(product: ProductRow): number | null {
  const value = product.totalStock;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isOutOfStock(product: ProductRow): boolean {
  const totalStock = getTotalStock(product);
  return totalStock === null ? !product.inStock : totalStock === 0;
}

function isLowStock(product: ProductRow): boolean {
  const totalStock = getTotalStock(product);
  return totalStock !== null && totalStock > 0 && totalStock <= LOW_STOCK_THRESHOLD;
}

const PILL_GROUP_CLASS =
  "inline-flex flex-wrap items-center gap-1 rounded-full border border-greige bg-white p-1";
const PILL_BUTTON_CLASS =
  "min-h-[38px] rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal";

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

  const [searchQuery, setSearchQuery] = useState("");
  const [editionFilter, setEditionFilter] = useState<EditionFilter>("ALL");
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");

  const data = productsQuery.data;
  const loadedItems = useMemo(() => (data?.items ?? []) as ProductRow[], [data?.items]);
  const normalizedQuery = slugifyVi(searchQuery.trim());

  const filteredProducts = useMemo(() => {
    return loadedItems.filter((product) => {
      if (editionFilter !== "ALL" && product.editionCode !== editionFilter) {
        return false;
      }
      if (stockFilter === "OUT" && !isOutOfStock(product)) {
        return false;
      }
      if (stockFilter === "LOW" && !isLowStock(product)) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = slugifyVi(`${product.name} ${product.slug} ${product.categoryName}`);
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
  }, [loadedItems, editionFilter, stockFilter, normalizedQuery]);

  const exportCatalogJson = () => {
    const snapshot = filteredProducts.map((product) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      categoryName: product.categoryName,
      editionCode: product.editionCode ?? null,
      editLabel: product.editLabel ?? null,
      basePrice: product.basePrice,
      totalStock: getTotalStock(product),
      status: product.status,
    }));
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "snidel-catalog-snapshot.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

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
            <div className="space-y-3 rounded-2xl border border-greige bg-white p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-[220px] flex-1">
                  <label
                    htmlFor="product-quick-search"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-mocha"
                  >
                    Tìm kiếm nhanh
                  </label>
                  <input
                    id="product-quick-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Theo tên, slug hoặc danh mục..."
                    className="min-h-[44px] w-full rounded-xl border border-greige bg-white px-3.5 text-sm text-charcoal placeholder:text-mocha/70 focus:border-charcoal focus:outline-none"
                  />
                </div>
                <Button
                  variant="secondary"
                  shape="rounded"
                  onClick={exportCatalogJson}
                  disabled={filteredProducts.length === 0}
                  aria-label="Xuất JSON Catalog theo danh sách đang lọc"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Xuất JSON Catalog
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div role="group" aria-label="Lọc theo bộ sưu tập" className={PILL_GROUP_CLASS}>
                    {EDITION_OPTIONS.map((option) => {
                      const active = editionFilter === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setEditionFilter(option.value)}
                          className={`${PILL_BUTTON_CLASS} ${
                            active
                              ? "bg-charcoal text-ivory"
                              : "text-mocha hover:bg-beige/60 hover:text-charcoal"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <div role="group" aria-label="Lọc theo tình trạng tồn kho" className={PILL_GROUP_CLASS}>
                    {STOCK_OPTIONS.map((option) => {
                      const active = stockFilter === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStockFilter(option.value)}
                          className={`${PILL_BUTTON_CLASS} ${
                            active
                              ? "bg-charcoal text-ivory"
                              : "text-mocha hover:bg-beige/60 hover:text-charcoal"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-xs text-mocha tabular-nums-lining" aria-live="polite">
                  Hiển thị {filteredProducts.length.toLocaleString("vi-VN")} /{" "}
                  {loadedItems.length.toLocaleString("vi-VN")} sản phẩm
                </p>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <StateView
                variant="empty"
                title="Không có sản phẩm phù hợp"
                message="Thử xóa từ khóa hoặc chọn bộ lọc khác để xem thêm sản phẩm."
              />
            ) : (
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
                  {filteredProducts.map((product) => (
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
                        {(() => {
                          const totalStock = getTotalStock(product);
                          if (totalStock === null) {
                            return (
                              <Badge tone={product.inStock ? "success" : "danger"}>
                                {product.inStock ? "Còn hàng" : "Hết hàng"}
                              </Badge>
                            );
                          }
                          return (
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-medium tabular-nums-lining ${
                                  totalStock === 0 ? "text-danger" : "text-charcoal"
                                }`}
                              >
                                {totalStock.toLocaleString("vi-VN")}
                              </span>
                              {totalStock === 0 ? (
                                <Badge tone="danger">Hết hàng</Badge>
                              ) : totalStock <= LOW_STOCK_THRESHOLD ? (
                                <Badge tone="warning">Sắp hết</Badge>
                              ) : null}
                            </div>
                          );
                        })()}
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
            )}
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
