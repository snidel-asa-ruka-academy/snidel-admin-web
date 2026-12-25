"use client";

import { Fragment, useState, type FormEvent } from "react";
import { History, Pencil, Plus } from "lucide-react";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { ACTOR_TYPE_LABELS, CATALOG_STATUS_LABELS, formatDateTimeVN, formatVnd } from "@/lib/format";
import { catalogStatusTone } from "@/lib/statusTone";
import { ApiError } from "@/types/problemDetail";
import type {
  ActorType,
  CatalogStatus,
  ProductSummary,
  ProductVariant,
  StockMovementReason,
  UpsertVariantRequest,
} from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { StateView } from "@/components/ui/StateView";
import {
  useCreateVariantMutation,
  useProductBySlugQuery,
  useUpdateVariantMutation,
  useVariantStockMovementsQuery,
} from "./useCatalogQueries";

interface VariantsModalProps {
  open: boolean;
  product: ProductSummary | null;
  onClose: () => void;
}

export function VariantsModal({ open, product, onClose }: VariantsModalProps) {
  return (
    <Modal
      open={open}
      title="Biến thể sản phẩm"
      description={product ? `${product.name} • ${product.slug}` : undefined}
      onClose={onClose}
      size="xl"
    >
      {open && product ? <VariantsContent key={product.id} product={product} /> : null}
    </Modal>
  );
}

function VariantsContent({ product }: { product: ProductSummary }) {
  const detailQuery = useProductBySlugQuery(product.slug);
  const [editing, setEditing] = useState<ProductVariant | null>(null);
  const [formSeq, setFormSeq] = useState(0);
  const [historyVariantId, setHistoryVariantId] = useState<number | null>(null);

  if (detailQuery.isLoading) {
    return <StateView variant="loading" compact rows={4} title="Đang tải biến thể..." />;
  }
  if (detailQuery.isError) {
    return (
      <StateView
        variant="error"
        compact
        message={getErrorMessage(detailQuery.error)}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }
  const detail = detailQuery.data;
  if (!detail) {
    return <StateView variant="loading" compact rows={4} title="Đang tải biến thể..." />;
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-charcoal">
            Danh sách biến thể ({detail.variants.length})
          </h3>
          <Button
            variant="secondary"
            shape="rounded"
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormSeq((value) => value + 1);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm biến thể
          </Button>
        </div>

        {detail.variants.length === 0 ? (
          <StateView variant="empty" compact title="Chưa có biến thể" message="Thêm biến thể đầu tiên bằng biểu mẫu bên dưới." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-greige bg-cream/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">SKU</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Màu sắc</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Kích cỡ</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Giá bán</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Giá gốc</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Tồn kho</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Trạng thái</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {detail.variants.map((variant) => {
                  const historyOpen = historyVariantId === variant.id;
                  return (
                    <Fragment key={variant.id}>
                      <tr className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50">
                        <td className="px-4 py-3 text-charcoal tabular-nums-lining">{variant.sku}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-2 text-charcoal">
                            <span
                              className="inline-block h-4 w-4 rounded-full border border-greige"
                              style={{ backgroundColor: variant.colorHex || "#D4C9BC" }}
                              aria-hidden="true"
                            />
                            {variant.colorName}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-charcoal tabular-nums-lining">{variant.size}</td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">{formatVnd(variant.price)}</td>
                        <td className="px-4 py-3 text-right text-mocha tabular-nums-lining">
                          {variant.compareAtPrice !== null && variant.compareAtPrice !== undefined
                            ? formatVnd(variant.compareAtPrice)
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {variant.stock}
                          {(variant.reservedStock ?? 0) > 0 ? (
                            <span className="block text-xs text-warning">
                              Đang giữ: {variant.reservedStock}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={catalogStatusTone(variant.status)}>
                            {CATALOG_STATUS_LABELS[variant.status]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              shape="rounded"
                              size="sm"
                              onClick={() => setEditing(variant)}
                              aria-label={`Sửa biến thể ${variant.sku}`}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              Sửa
                            </Button>
                            <Button
                              variant="secondary"
                              shape="rounded"
                              size="sm"
                              onClick={() =>
                                setHistoryVariantId((current) => (current === variant.id ? null : variant.id))
                              }
                              aria-expanded={historyOpen}
                              aria-label={`Xem lịch sử kho biến thể ${variant.sku}`}
                            >
                              <History className="h-4 w-4" aria-hidden="true" />
                              Lịch sử kho
                            </Button>
                          </div>
                        </td>
                      </tr>
                      {historyOpen ? (
                        <tr className="border-b border-greige/60 last:border-b-0">
                          <td colSpan={8} className="bg-cream/40 px-4 py-4">
                            <VariantStockHistory variantId={variant.id} sku={variant.sku} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-greige bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-charcoal">
          {editing ? `Sửa biến thể ${editing.sku}` : "Thêm biến thể mới"}
        </h3>
        <VariantForm
          key={`${editing?.id ?? "new"}-${formSeq}`}
          productId={product.id}
          variant={editing}
          onDone={() => {
            setEditing(null);
            setFormSeq((value) => value + 1);
          }}
          onCancelEdit={
            editing
              ? () => {
                  setEditing(null);
                  setFormSeq((value) => value + 1);
                }
              : undefined
          }
        />
      </section>
    </div>
  );
}

const STOCK_MOVEMENT_REASON_LABELS: Record<StockMovementReason, string> = {
  ORDER_PLACED: "Đặt hàng",
  ORDER_CANCELLED: "Hủy đơn (hoàn kho)",
  ORDER_RETURNED: "Hoàn trả",
  GIFT_CLAIMED: "Nhận quà tặng",
  ADMIN_ADJUSTMENT: "Điều chỉnh thủ công",
};

function stockReasonLabel(reasonType: StockMovementReason | string): string {
  return STOCK_MOVEMENT_REASON_LABELS[reasonType as StockMovementReason] ?? reasonType;
}

function stockActorLabel(actorType: string): string {
  return ACTOR_TYPE_LABELS[actorType as ActorType] ?? actorType;
}

function formatStockDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

function VariantStockHistory({ variantId, sku }: { variantId: number; sku: string }) {
  const query = useVariantStockMovementsQuery(variantId);

  if (query.isLoading) {
    return <StateView variant="loading" compact rows={3} title="Đang tải lịch sử kho..." />;
  }
  if (query.isError) {
    return (
      <StateView
        variant="error"
        compact
        title="Không lấy được lịch sử kho"
        message={getErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const movements = query.data ?? [];
  if (movements.length === 0) {
    return (
      <StateView
        variant="empty"
        compact
        title="Chưa có biến động kho"
        message="Chưa ghi nhận lần xuất hoặc nhập kho nào cho biến thể này."
      />
    );
  }

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-mocha">
        Lịch sử kho • {sku} ({movements.length})
      </h4>
      <div className="overflow-x-auto rounded-xl border border-greige bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-greige bg-cream/80">
            <tr>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Thời gian</th>
              <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Biến động</th>
              <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Tồn kho</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Lý do</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Người thực hiện</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((movement) => (
              <tr
                key={movement.id}
                className="border-b border-greige/60 last:border-b-0 hover:bg-cream/50"
              >
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-mocha tabular-nums-lining">
                  {formatDateTimeVN(movement.createdAt)}
                </td>
                <td
                  className={`px-3 py-2.5 text-right font-semibold tabular-nums-lining ${
                    movement.delta > 0
                      ? "text-success"
                      : movement.delta < 0
                        ? "text-danger"
                        : "text-mocha"
                  }`}
                >
                  {formatStockDelta(movement.delta)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-charcoal tabular-nums-lining">
                  {movement.beforeStock} → {movement.afterStock}
                </td>
                <td className="px-3 py-2.5 text-charcoal">{stockReasonLabel(movement.reasonType)}</td>
                <td className="px-3 py-2.5 text-charcoal">{stockActorLabel(movement.actorType)}</td>
                <td className="px-3 py-2.5 text-xs text-mocha">
                  {movement.note?.trim() ? movement.note : "—"}
                  {movement.referenceCode ? (
                    <span className="mt-0.5 block text-[11px] text-mocha/80">
                      Mã tham chiếu: {movement.referenceCode}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type FieldName =
  | "sku"
  | "colorName"
  | "colorHex"
  | "size"
  | "price"
  | "compareAtPrice"
  | "stock"
  | "status";

const SERVER_FIELDS: FieldName[] = [
  "sku",
  "colorName",
  "colorHex",
  "size",
  "price",
  "compareAtPrice",
  "stock",
  "status",
];

function VariantForm({
  productId,
  variant,
  onDone,
  onCancelEdit,
}: {
  productId: number;
  variant: ProductVariant | null;
  onDone: () => void;
  onCancelEdit?: () => void;
}) {
  const createMutation = useCreateVariantMutation();
  const updateMutation = useUpdateVariantMutation();

  const [sku, setSku] = useState(variant?.sku ?? "");
  const [colorName, setColorName] = useState(variant?.colorName ?? "");
  const [colorHex, setColorHex] = useState(variant?.colorHex ?? "");
  const [size, setSize] = useState(variant?.size ?? "");
  const [price, setPrice] = useState(variant ? String(variant.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    variant?.compareAtPrice !== null && variant?.compareAtPrice !== undefined
      ? String(variant.compareAtPrice)
      : "",
  );
  const [stock, setStock] = useState(variant ? String(variant.stock) : "0");
  const [status, setStatus] = useState<CatalogStatus>(variant?.status ?? "ACTIVE");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<FieldName, string>> = {};
    const trimmedSku = sku.trim();
    const trimmedColorName = colorName.trim();
    const trimmedColorHex = colorHex.trim();
    const trimmedSize = size.trim();
    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!trimmedSku) errors.sku = "Vui lòng nhập SKU.";
    else if (trimmedSku.length > 64) errors.sku = "SKU tối đa 64 ký tự.";
    if (!trimmedColorName) errors.colorName = "Vui lòng nhập tên màu.";
    else if (trimmedColorName.length > 60) errors.colorName = "Tên màu tối đa 60 ký tự.";
    if (trimmedColorHex && !/^#[0-9A-Fa-f]{6}$/.test(trimmedColorHex)) {
      errors.colorHex = "Mã màu phải có dạng #RRGGBB.";
    }
    if (!trimmedSize) errors.size = "Vui lòng nhập kích cỡ.";
    else if (trimmedSize.length > 16) errors.size = "Kích cỡ tối đa 16 ký tự.";
    if (price.trim() === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.price = "Giá bán phải là số lớn hơn hoặc bằng 0.";
    }
    let parsedCompareAtPrice: number | null = null;
    if (compareAtPrice.trim() !== "") {
      const parsed = Number(compareAtPrice);
      if (!Number.isFinite(parsed) || parsed < 0) {
        errors.compareAtPrice = "Giá gốc phải là số lớn hơn hoặc bằng 0.";
      } else {
        parsedCompareAtPrice = parsed;
      }
    }
    if (stock.trim() === "" || !Number.isInteger(parsedStock) || parsedStock < 0) {
      errors.stock = "Tồn kho phải là số nguyên lớn hơn hoặc bằng 0.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: UpsertVariantRequest = {
      sku: trimmedSku,
      colorName: trimmedColorName,
      colorHex: trimmedColorHex || null,
      size: trimmedSize,
      price: parsedPrice,
      compareAtPrice: parsedCompareAtPrice,
      stock: parsedStock,
      status,
    };

    setSubmitting(true);
    try {
      if (variant) {
        await updateMutation.mutateAsync({ variantId: variant.id, request: payload });
      } else {
        await createMutation.mutateAsync({ productId, request: payload });
      }
      onDone();
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors: Partial<Record<FieldName, string>> = {};
        let matched = false;
        for (const field of SERVER_FIELDS) {
          const message = getFieldError(error, field);
          if (message) {
            serverErrors[field] = message;
            matched = true;
          }
        }
        if (matched) {
          setFieldErrors(serverErrors);
        } else {
          setFormError(getErrorMessage(error));
        }
      } else {
        setFormError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError ? (
        <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
          {formError}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="SKU"
          value={sku}
          onChange={(event) => setSku(event.target.value)}
          error={fieldErrors.sku}
          disabled={submitting}
          maxLength={64}
          className="tabular-nums-lining"
        />
        <Input
          label="Tên màu"
          value={colorName}
          onChange={(event) => setColorName(event.target.value)}
          error={fieldErrors.colorName}
          disabled={submitting}
          maxLength={60}
        />
        <Input
          label="Mã màu (hex)"
          value={colorHex}
          onChange={(event) => setColorHex(event.target.value)}
          error={fieldErrors.colorHex}
          hint="#RRGGBB (tùy chọn)"
          disabled={submitting}
          maxLength={7}
          placeholder="#1F1B1A"
          className="tabular-nums-lining"
        />
        <Input
          label="Kích cỡ"
          value={size}
          onChange={(event) => setSize(event.target.value)}
          error={fieldErrors.size}
          disabled={submitting}
          maxLength={16}
          className="tabular-nums-lining"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Giá bán (VND)"
          type="number"
          min={0}
          step={1}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          error={fieldErrors.price}
          disabled={submitting}
          className="tabular-nums-lining"
        />
        <Input
          label="Giá gốc (VND, tùy chọn)"
          type="number"
          min={0}
          step={1}
          value={compareAtPrice}
          onChange={(event) => setCompareAtPrice(event.target.value)}
          error={fieldErrors.compareAtPrice}
          disabled={submitting}
          className="tabular-nums-lining"
        />
        <Input
          label="Tồn kho"
          type="number"
          min={0}
          step={1}
          value={stock}
          onChange={(event) => setStock(event.target.value)}
          error={fieldErrors.stock}
          disabled={submitting}
          className="tabular-nums-lining"
        />
        <Select
          label="Trạng thái"
          value={status}
          onChange={(event) => setStatus(event.target.value === "HIDDEN" ? "HIDDEN" : "ACTIVE")}
          error={fieldErrors.status}
          disabled={submitting}
          options={[
            { value: "ACTIVE", label: CATALOG_STATUS_LABELS.ACTIVE },
            { value: "HIDDEN", label: CATALOG_STATUS_LABELS.HIDDEN },
          ]}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancelEdit ? (
          <Button variant="ghost" onClick={onCancelEdit} disabled={submitting}>
            Hủy sửa
          </Button>
        ) : null}
        <Button type="submit" isLoading={submitting}>
          {variant ? "Lưu biến thể" : "Thêm biến thể"}
        </Button>
      </div>
    </form>
  );
}
