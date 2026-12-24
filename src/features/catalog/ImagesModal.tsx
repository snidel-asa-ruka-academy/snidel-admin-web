"use client";

import { useState, type FormEvent } from "react";
import { ImagePlus, Star } from "lucide-react";
import { resolveProductImageUrl } from "@/lib/format";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { ApiError } from "@/types/problemDetail";
import type { AddProductImageRequest, ProductSummary } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StateView } from "@/components/ui/StateView";
import { useAddProductImageMutation, useProductBySlugQuery } from "./useCatalogQueries";

interface ImagesModalProps {
  open: boolean;
  product: ProductSummary | null;
  onClose: () => void;
}

export function ImagesModal({ open, product, onClose }: ImagesModalProps) {
  return (
    <Modal
      open={open}
      title="Hình ảnh sản phẩm"
      description={product ? `${product.name} • ${product.slug}` : undefined}
      onClose={onClose}
      size="xl"
    >
      {open && product ? <ImagesContent key={product.id} product={product} /> : null}
    </Modal>
  );
}

function ImagesContent({ product }: { product: ProductSummary }) {
  const detailQuery = useProductBySlugQuery(product.slug);
  const addMutation = useAddProductImageMutation();

  const [imageUrl, setImageUrl] = useState("");
  const [colorName, setColorName] = useState("");
  const [altText, setAltText] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [displayOrder, setDisplayOrder] = useState("0");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (detailQuery.isLoading) {
    return <StateView variant="loading" compact rows={4} title="Đang tải hình ảnh..." />;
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
    return <StateView variant="loading" compact rows={4} title="Đang tải hình ảnh..." />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    const errors: Record<string, string> = {};
    const trimmedUrl = imageUrl.trim();
    const parsedDisplayOrder = Number(displayOrder);
    if (!trimmedUrl) errors.imageUrl = "Vui lòng nhập URL hình ảnh.";
    else if (trimmedUrl.length > 500) errors.imageUrl = "URL hình ảnh tối đa 500 ký tự.";
    else {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== "https:") {
          errors.imageUrl = "URL hình ảnh phải dùng https:// (không chấp nhận http:// hay javascript:).";
        }
      } catch {
        errors.imageUrl = "URL hình ảnh không hợp lệ. Vui lòng nhập địa chỉ https:// hợp lệ.";
      }
    }
    if (colorName.trim().length > 60) errors.colorName = "Tên màu tối đa 60 ký tự.";
    if (altText.trim().length > 255) errors.altText = "Văn bản thay thế tối đa 255 ký tự.";
    if (!Number.isInteger(parsedDisplayOrder) || parsedDisplayOrder < 0) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên lớn hơn hoặc bằng 0.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: AddProductImageRequest = {
      imageUrl: trimmedUrl,
      colorName: colorName.trim() || null,
      altText: altText.trim() || null,
      isPrimary,
      displayOrder: parsedDisplayOrder,
    };

    setSubmitting(true);
    try {
      const created = await addMutation.mutateAsync({ productId: product.id, request: payload });
      setFeedback(`Đã thêm hình ảnh #${created.id} cho sản phẩm.`);
      setImageUrl("");
      setColorName("");
      setAltText("");
      setIsPrimary(false);
      setDisplayOrder("0");
      setFieldErrors({});
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors: Record<string, string> = {};
        let matched = false;
        for (const field of ["imageUrl", "colorName", "altText", "isPrimary", "displayOrder"]) {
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
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-charcoal">
          Hình ảnh hiện có ({detail.images.length})
        </h3>
        {detail.images.length === 0 ? (
          <StateView variant="empty" compact title="Chưa có hình ảnh" message="Thêm hình ảnh đầu tiên bằng biểu mẫu bên dưới." />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {detail.images.map((image) => (
              <div key={image.id} className="overflow-hidden rounded-xl border border-greige bg-white">
                <div className="aspect-[3/4] w-full bg-cream">
                  <img
                    src={resolveProductImageUrl(image.imageUrl) ?? ""}
                    alt={image.altText || detail.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-1.5 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {image.isPrimary ? (
                      <Badge tone="success">
                        <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                        Ảnh chính
                      </Badge>
                    ) : null}
                    {image.colorName ? <Badge tone="neutral">{image.colorName}</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-mocha" title={image.imageUrl}>
                    {image.imageUrl}
                  </p>
                  <p className="text-xs text-mocha tabular-nums-lining">
                    Thứ tự: {image.displayOrder} • #{image.id}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-greige bg-white p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-charcoal">
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          Thêm hình ảnh mới
        </h3>

        {feedback ? (
          <div role="status" className="mb-4 rounded-xl border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success">
            {feedback}
          </div>
        ) : null}
        {formError ? (
          <div role="alert" className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="URL hình ảnh"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            error={fieldErrors.imageUrl}
            disabled={submitting}
            maxLength={500}
            placeholder="https://..."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Tên màu (tùy chọn)"
              value={colorName}
              onChange={(event) => setColorName(event.target.value)}
              error={fieldErrors.colorName}
              disabled={submitting}
              maxLength={60}
            />
            <Input
              label="Văn bản thay thế (tùy chọn)"
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              error={fieldErrors.altText}
              disabled={submitting}
              maxLength={255}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Thứ tự hiển thị"
              type="number"
              min={0}
              step={1}
              value={displayOrder}
              onChange={(event) => setDisplayOrder(event.target.value)}
              error={fieldErrors.displayOrder}
              disabled={submitting}
              className="tabular-nums-lining"
            />
            <div className="flex items-end">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(event) => setIsPrimary(event.target.checked)}
                  disabled={submitting}
                  className="h-4 w-4 rounded border-greige accent-charcoal"
                />
                Đặt làm ảnh chính
              </label>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" isLoading={submitting}>
              Thêm hình ảnh
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
