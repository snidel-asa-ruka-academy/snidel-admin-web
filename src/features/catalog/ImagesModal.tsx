"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Star, Trash2, Upload } from "lucide-react";
import { resolveProductImageUrl } from "@/lib/format";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { ApiError } from "@/types/problemDetail";
import type { AddProductImageRequest, ProductImage, ProductSummary } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StateView } from "@/components/ui/StateView";
import {
  useAddProductImageMutation,
  useDeleteProductImageMutation,
  useProductBySlugQuery,
  useUpdateProductImageMutation,
  useUploadMediaImageMutation,
} from "./useCatalogQueries";

const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
const MEDIA_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function resolveMediaUploadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 503 || error.code === "MEDIA_UPLOAD_NOT_CONFIGURED") {
      return "Tính năng tải ảnh lên Cloudinary chưa được cấu hình trên máy chủ (MEDIA_UPLOAD_NOT_CONFIGURED). Vui lòng nhập URL hình ảnh thủ công.";
    }
    return error.detail || error.title || "Không thể tải ảnh lên máy chủ. Vui lòng thử lại.";
  }
  return "Không thể kết nối máy chủ để tải ảnh. Vui lòng kiểm tra mạng và thử lại.";
}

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
  const uploadMutation = useUploadMediaImageMutation();

  const [imageUrl, setImageUrl] = useState("");
  const [colorName, setColorName] = useState("");
  const [altText, setAltText] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [displayOrder, setDisplayOrder] = useState("0");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadInputKey, setUploadInputKey] = useState(0);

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

  const busy = submitting || uploading;

  const handleUploadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setUploadError(null);
    setUploadNotice(null);
    if (!file) return;

    if (!MEDIA_ACCEPTED_TYPES.includes(file.type)) {
      setUploadError("Chỉ hỗ trợ ảnh JPEG, PNG hoặc WEBP.");
      setUploadInputKey((key) => key + 1);
      return;
    }
    if (file.size > MEDIA_MAX_BYTES) {
      setUploadError("Ảnh vượt quá dung lượng 5 MB. Vui lòng chọn ảnh nhỏ hơn.");
      setUploadInputKey((key) => key + 1);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadMutation.mutateAsync(file);
      setImageUrl(uploaded.imageUrl);
      setUploadNotice(
        `Đã tải ảnh "${file.name}" lên Cloudinary. URL đã được điền tự động vào ô URL hình ảnh.`,
      );
      setFieldErrors((prev) => {
        if (!prev.imageUrl) return prev;
        const next = { ...prev };
        delete next.imageUrl;
        return next;
      });
    } catch (error) {
      setUploadError(resolveMediaUploadError(error));
    } finally {
      setUploading(false);
      setUploadInputKey((key) => key + 1);
    }
  };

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
      setUploadNotice(null);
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {detail.images.map((image) => (
              <ImageCard key={image.id} productId={product.id} productName={detail.name} image={image} />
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
          <div>
            <label
              htmlFor="image-upload-cloudinary"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-mocha"
            >
              Tải ảnh từ máy (Cloudinary)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                key={uploadInputKey}
                id="image-upload-cloudinary"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void handleUploadFile(event)}
                disabled={busy}
                className="block min-h-[44px] w-full cursor-pointer rounded-xl border border-greige bg-white px-3 py-2 text-sm text-charcoal file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-charcoal file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ivory hover:border-charcoal/40 focus:border-charcoal focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:max-w-xl"
              />
              {uploading ? (
                <span role="status" className="inline-flex items-center gap-2 text-xs text-mocha">
                  <Upload className="h-4 w-4 animate-pulse" aria-hidden="true" />
                  Đang tải ảnh lên Cloudinary...
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-mocha">
              Hỗ trợ ảnh JPEG, PNG hoặc WEBP, tối đa 5 MB. Ảnh tải lên sẽ tự động điền vào ô URL bên dưới.
            </p>
            {uploadError ? (
              <p role="alert" className="mt-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
                {uploadError}
              </p>
            ) : null}
            {uploadNotice ? (
              <p role="status" className="mt-1.5 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-success">
                {uploadNotice}
              </p>
            ) : null}
          </div>

          <Input
            label="URL hình ảnh"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            error={fieldErrors.imageUrl}
            disabled={busy}
            maxLength={500}
            placeholder="https://..."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Tên màu (tùy chọn)"
              value={colorName}
              onChange={(event) => setColorName(event.target.value)}
              error={fieldErrors.colorName}
              disabled={busy}
              maxLength={60}
            />
            <Input
              label="Văn bản thay thế (tùy chọn)"
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              error={fieldErrors.altText}
              disabled={busy}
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
              disabled={busy}
              className="tabular-nums-lining"
            />
            <div className="flex items-end">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(event) => setIsPrimary(event.target.checked)}
                  disabled={busy}
                  className="h-4 w-4 rounded border-greige accent-charcoal"
                />
                Đặt làm ảnh chính
              </label>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" isLoading={submitting} disabled={uploading}>
              Thêm hình ảnh
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ImageCard({
  productId,
  productName,
  image,
}: {
  productId: number;
  productName: string;
  image: ProductImage;
}) {
  const updateMutation = useUpdateProductImageMutation();
  const deleteMutation = useDeleteProductImageMutation();

  const [orderValue, setOrderValue] = useState(String(image.displayOrder));
  const [settingPrimary, setSettingPrimary] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const orderInputId = `image-order-${image.id}`;
  const busy = settingPrimary || savingOrder || deleting;

  const handleSetPrimary = async () => {
    setActionError(null);
    setActionFeedback(null);
    setSettingPrimary(true);
    try {
      await updateMutation.mutateAsync({
        productId,
        imageId: image.id,
        request: { isPrimary: true },
      });
      setActionFeedback("Đã đặt làm ảnh chính.");
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSettingPrimary(false);
    }
  };

  const handleSaveOrder = async () => {
    setActionError(null);
    setActionFeedback(null);
    const parsed = Number(orderValue);
    if (orderValue.trim() === "" || !Number.isInteger(parsed) || parsed < 0) {
      setActionError("Thứ tự hiển thị phải là số nguyên lớn hơn hoặc bằng 0.");
      return;
    }
    if (parsed === image.displayOrder) return;
    setSavingOrder(true);
    try {
      await updateMutation.mutateAsync({
        productId,
        imageId: image.id,
        request: { displayOrder: parsed },
      });
      setOrderValue(String(parsed));
      setActionFeedback(`Đã cập nhật thứ tự hiển thị thành ${parsed}.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDelete = async () => {
    setActionError(null);
    setActionFeedback(null);
    setDeleting(true);
    try {
      await deleteMutation.mutateAsync({ productId, imageId: image.id });
    } catch (error) {
      setActionError(getErrorMessage(error));
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-greige bg-white">
      <div className="aspect-[3/4] w-full bg-cream">
        <img
          src={resolveProductImageUrl(image.imageUrl) ?? ""}
          alt={image.altText || productName}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col space-y-2 p-3">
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

        <div className="space-y-2 border-t border-greige/60 pt-2">
          {!image.isPrimary ? (
            <Button
              variant="secondary"
              shape="rounded"
              size="sm"
              className="w-full"
              isLoading={settingPrimary}
              disabled={busy}
              onClick={() => void handleSetPrimary()}
              aria-label={`Đặt làm ảnh chính cho ảnh #${image.id}`}
            >
              <Star className="h-4 w-4" aria-hidden="true" />
              Đặt làm ảnh chính
            </Button>
          ) : null}

          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <label
                htmlFor={orderInputId}
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-mocha"
              >
                Thứ tự hiển thị
              </label>
              <input
                id={orderInputId}
                type="number"
                min={0}
                step={1}
                value={orderValue}
                onChange={(event) => setOrderValue(event.target.value)}
                disabled={busy}
                aria-label={`Thứ tự hiển thị của ảnh #${image.id}`}
                className="min-h-[38px] w-full rounded-xl border border-greige bg-white px-3 text-sm text-charcoal tabular-nums-lining focus:border-charcoal focus:outline-none disabled:cursor-not-allowed disabled:bg-cream disabled:opacity-70"
              />
            </div>
            <Button
              variant="secondary"
              shape="rounded"
              size="sm"
              isLoading={savingOrder}
              disabled={busy || orderValue.trim() === String(image.displayOrder)}
              onClick={() => void handleSaveOrder()}
              aria-label={`Lưu thứ tự hiển thị ảnh #${image.id}`}
            >
              Lưu
            </Button>
          </div>

          {confirmDelete ? (
            <div className="rounded-xl border border-danger/30 bg-danger/10 p-2.5">
              <p className="text-xs text-danger">Xóa hình ảnh #{image.id} khỏi sản phẩm?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  shape="rounded"
                  size="sm"
                  isLoading={deleting}
                  onClick={() => void handleDelete()}
                >
                  Xác nhận xóa
                </Button>
                <Button
                  variant="ghost"
                  shape="rounded"
                  size="sm"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Hủy
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="danger"
              shape="rounded"
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
              aria-label={`Xóa ảnh #${image.id}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa
            </Button>
          )}

          {actionFeedback ? (
            <p role="status" className="text-xs text-success">
              {actionFeedback}
            </p>
          ) : null}
          {actionError ? (
            <p role="alert" className="text-xs text-danger">
              {actionError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
