"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { dateTimeLocalToIsoUtc, toDateTimeLocalValue } from "@/lib/datetimeInput";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { CATALOG_STATUS_LABELS, EDIT_LABEL_TEXT, slugifyVi } from "@/lib/format";
import { ApiError } from "@/types/problemDetail";
import type {
  CatalogStatus,
  Category,
  EditLabel,
  ProductDetail,
  ProductSummary,
  UpsertProductRequest,
} from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { StateView } from "@/components/ui/StateView";
import { Textarea } from "@/components/ui/Textarea";
import {
  generateProductCopyFromImage,
  type ProductCopySuggestion,
} from "./catalogApi";
import {
  useAdminCategoriesQuery,
  useCreateProductMutation,
  useProductBySlugQuery,
  useUpdateProductMutation,
} from "./useCatalogQueries";

interface ProductModalProps {
  open: boolean;
  product: ProductSummary | null;
  onClose: () => void;
}

export function ProductModal({ open, product, onClose }: ProductModalProps) {
  return (
    <Modal
      open={open}
      title={product ? "Sửa sản phẩm" : "Thêm sản phẩm"}
      description={
        product
          ? `Cập nhật thông tin sản phẩm #${product.id}`
          : "Tạo sản phẩm mới trong danh mục đã chọn."
      }
      onClose={onClose}
      size="lg"
    >
      {open ? (
        <ProductModalContent key={product?.id ?? "new"} product={product} onClose={onClose} />
      ) : null}
    </Modal>
  );
}

function ProductModalContent({
  product,
  onClose,
}: {
  product: ProductSummary | null;
  onClose: () => void;
}) {
  const categoriesQuery = useAdminCategoriesQuery();
  const detailQuery = useProductBySlugQuery(product?.slug ?? null);

  if (categoriesQuery.isLoading || (product && detailQuery.isLoading)) {
    return <StateView variant="loading" compact rows={5} title="Đang tải thông tin sản phẩm..." />;
  }
  if (categoriesQuery.isError) {
    return (
      <StateView
        variant="error"
        compact
        message={getErrorMessage(categoriesQuery.error)}
        onRetry={() => void categoriesQuery.refetch()}
      />
    );
  }
  if (product && detailQuery.isError) {
    return (
      <StateView
        variant="error"
        compact
        message={getErrorMessage(detailQuery.error)}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const categories = categoriesQuery.data ?? [];
  if (categories.length === 0) {
    return (
      <StateView
        variant="empty"
        compact
        title="Chưa có danh mục"
        message="Vui lòng tạo danh mục trước khi thêm sản phẩm."
      />
    );
  }
  if (product && !detailQuery.data) {
    return <StateView variant="loading" compact rows={5} title="Đang tải thông tin sản phẩm..." />;
  }

  return (
    <ProductForm
      categories={categories}
      initial={product ? detailQuery.data ?? null : null}
      productId={product?.id ?? null}
      onClose={onClose}
    />
  );
}

type FieldName =
  | "categoryId"
  | "name"
  | "slug"
  | "editionCode"
  | "editLabel"
  | "description"
  | "stylingNote"
  | "basePrice"
  | "status"
  | "isPreorder"
  | "preorderReleaseAt"
  | "preorderDepositPercent";

const SERVER_FIELDS: FieldName[] = [
  "categoryId",
  "name",
  "slug",
  "editionCode",
  "editLabel",
  "description",
  "stylingNote",
  "basePrice",
  "status",
  "isPreorder",
  "preorderReleaseAt",
  "preorderDepositPercent",
];

function ProductForm({
  categories,
  initial,
  productId,
  onClose,
}: {
  categories: Category[];
  initial: ProductDetail | null;
  productId: number | null;
  onClose: () => void;
}) {
  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const [categoryId, setCategoryId] = useState(
    initial ? String(initial.category.id) : categories[0] ? String(categories[0].id) : "",
  );
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [editionCode, setEditionCode] = useState(initial?.editionCode ?? "");
  const [editLabel, setEditLabel] = useState(initial?.editLabel ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [stylingNote, setStylingNote] = useState(initial?.stylingNote ?? "");
  const [basePrice, setBasePrice] = useState(initial ? String(initial.basePrice) : "");
  const [status, setStatus] = useState<CatalogStatus>(initial?.status ?? "ACTIVE");
  const [isPreorder, setIsPreorder] = useState(initial?.isPreorder ?? false);
  const [preorderReleaseAt, setPreorderReleaseAt] = useState(
    toDateTimeLocalValue(initial?.preorderReleaseAt),
  );
  const [preorderDepositPercent, setPreorderDepositPercent] = useState(
    String(initial?.preorderDepositPercent ?? 30),
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<FieldName, string>> = {};
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const parsedBasePrice = Number(basePrice);

    if (!categoryId) errors.categoryId = "Vui lòng chọn danh mục.";
    if (!trimmedName) errors.name = "Vui lòng nhập tên sản phẩm.";
    else if (trimmedName.length > 200) errors.name = "Tên sản phẩm tối đa 200 ký tự.";
    if (!trimmedSlug) errors.slug = "Vui lòng nhập slug sản phẩm.";
    else if (trimmedSlug.length > 190) errors.slug = "Slug sản phẩm tối đa 190 ký tự.";
    if (basePrice.trim() === "" || !Number.isFinite(parsedBasePrice) || parsedBasePrice < 0) {
      errors.basePrice = "Giá cơ sở phải là số lớn hơn hoặc bằng 0.";
    }
    const parsedDepositPercent = Number(preorderDepositPercent);
    if (
      isPreorder &&
      (preorderDepositPercent.trim() === "" ||
        !Number.isInteger(parsedDepositPercent) ||
        parsedDepositPercent < 10 ||
        parsedDepositPercent > 100)
    ) {
      errors.preorderDepositPercent = "Tỷ lệ đặt cọc phải là số nguyên từ 10 đến 100.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const normalizedEdition: "1023" | "1201" | null =
      editionCode === "1023" || editionCode === "1201" ? editionCode : null;
    const normalizedEditLabel: EditLabel | null =
      editLabel === "ASA_EDIT" || editLabel === "RUKA_EDIT" || editLabel === "DUO_EDIT"
        ? editLabel
        : null;

    const payload: UpsertProductRequest = {
      categoryId: Number(categoryId),
      name: trimmedName,
      slug: trimmedSlug,
      editionCode: normalizedEdition,
      editLabel: normalizedEditLabel,
      description: description.trim() || null,
      stylingNote: stylingNote.trim() || null,
      basePrice: parsedBasePrice,
      status,
      isPreorder,
      preorderReleaseAt: isPreorder ? dateTimeLocalToIsoUtc(preorderReleaseAt) : null,
      preorderDepositPercent: isPreorder ? parsedDepositPercent : null,
    };

    setSubmitting(true);
    try {
      if (productId !== null) {
        await updateMutation.mutateAsync({ productId, request: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Tên sản phẩm"
          value={name}
          onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (!slugTouched) {
              setSlug(slugifyVi(nextName));
            }
          }}
          error={fieldErrors.name}
          disabled={submitting}
          maxLength={200}
        />
        <Input
          label="Slug"
          value={slug}
          onChange={(event) => {
            setSlugTouched(true);
            setSlug(event.target.value);
          }}
          error={fieldErrors.slug}
          disabled={submitting}
          maxLength={190}
          className="tabular-nums-lining"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          label="Danh mục"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          error={fieldErrors.categoryId}
          disabled={submitting}
          options={categories.map((category) => ({
            value: String(category.id),
            label: category.name,
          }))}
        />
        <Select
          label="Bộ sưu tập"
          value={editionCode}
          onChange={(event) => setEditionCode(event.target.value)}
          error={fieldErrors.editionCode}
          disabled={submitting}
          options={[
            { value: "", label: "Không chọn" },
            { value: "1023", label: "1023 — MY SELECT" },
            { value: "1201", label: "1201 — HOLIDAY EDITION" },
          ]}
        />
        <Select
          label="Nhãn phiên bản"
          value={editLabel}
          onChange={(event) => setEditLabel(event.target.value)}
          error={fieldErrors.editLabel}
          disabled={submitting}
          options={[
            { value: "", label: "Không chọn" },
            { value: "ASA_EDIT", label: EDIT_LABEL_TEXT.ASA_EDIT },
            { value: "RUKA_EDIT", label: EDIT_LABEL_TEXT.RUKA_EDIT },
            { value: "DUO_EDIT", label: EDIT_LABEL_TEXT.DUO_EDIT },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Giá cơ sở (VND)"
          type="number"
          min={0}
          step={1}
          value={basePrice}
          onChange={(event) => setBasePrice(event.target.value)}
          error={fieldErrors.basePrice}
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

      <div className="space-y-3 rounded-xl border border-greige bg-cream/60 p-4">
        <label className="flex min-h-[44px] cursor-pointer items-start gap-2 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={isPreorder}
            onChange={(event) => setIsPreorder(event.target.checked)}
            disabled={submitting}
            className="mt-1 h-4 w-4 rounded border-greige accent-charcoal"
          />
          <span>
            Đặt trước (Pre-order)
            <span className="mt-1 block text-xs text-mocha">
              Đơn chứa sản phẩm đặt trước chỉ thanh toán cọc qua SePay.
            </span>
          </span>
        </label>
        {isPreorder ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Ngày mở bán (tùy chọn)"
              type="datetime-local"
              value={preorderReleaseAt}
              onChange={(event) => setPreorderReleaseAt(event.target.value)}
              error={fieldErrors.preorderReleaseAt}
              disabled={submitting}
              className="tabular-nums-lining"
            />
            <Input
              label="Tỷ lệ đặt cọc (%)"
              type="number"
              min={10}
              max={100}
              step={1}
              value={preorderDepositPercent}
              onChange={(event) => setPreorderDepositPercent(event.target.value)}
              error={fieldErrors.preorderDepositPercent}
              hint="Từ 10 đến 100, mặc định 30"
              disabled={submitting}
              className="tabular-nums-lining"
            />
          </div>
        ) : null}
      </div>

      <AiCopywriterBox
        productName={name}
        editionCode={editionCode}
        onApplyDescription={setDescription}
        onApplyStylingNote={setStylingNote}
        disabled={submitting}
      />

      <Textarea
        label="Mô tả"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={fieldErrors.description}
        disabled={submitting}
        rows={3}
      />
      <Textarea
        label="Ghi chú phối đồ"
        value={stylingNote}
        onChange={(event) => setStylingNote(event.target.value)}
        error={fieldErrors.stylingNote}
        disabled={submitting}
        rows={2}
      />

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button type="submit" isLoading={submitting}>
          {productId !== null ? "Lưu thay đổi" : "Tạo sản phẩm"}
        </Button>
      </div>
    </form>
  );
}

const AI_COPY_MAX_BYTES = 5 * 1024 * 1024;
const AI_COPY_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function resolveAiCopyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 503 || error.code === "AI_COPY_NOT_CONFIGURED") {
      return "Tính năng gợi ý mô tả bằng AI chưa được cấu hình trên máy chủ. Vui lòng nhập mô tả thủ công.";
    }
    if (error.status === 429) {
      return error.retryAfterSeconds
        ? `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${error.retryAfterSeconds} giây.`
        : "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.";
    }
    if (error.status === 400) {
      return error.detail || "Ảnh không hợp lệ. Vui lòng chọn ảnh JPEG, PNG hoặc WEBP tối đa 5 MB.";
    }
    return error.detail || error.title || "Không thể gợi ý mô tả từ ảnh. Vui lòng thử lại.";
  }
  return "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.";
}

function AiCopywriterBox({
  productName,
  editionCode,
  onApplyDescription,
  onApplyStylingNote,
  disabled,
}: {
  productName: string;
  editionCode: string;
  onApplyDescription: (value: string) => void;
  onApplyStylingNote: (value: string) => void;
  disabled: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProductCopySuggestion | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setCopied(false);
    const nextFile = event.target.files?.[0] ?? null;
    if (!nextFile) {
      setFile(null);
      return;
    }
    if (!AI_COPY_ACCEPTED_TYPES.includes(nextFile.type)) {
      setFile(null);
      setError("Chỉ hỗ trợ ảnh JPEG, PNG hoặc WEBP.");
      setInputKey((key) => key + 1);
      return;
    }
    if (nextFile.size > AI_COPY_MAX_BYTES) {
      setFile(null);
      setError("Ảnh vượt quá dung lượng 5 MB. Vui lòng chọn ảnh nhỏ hơn.");
      setInputKey((key) => key + 1);
      return;
    }
    setFile(nextFile);
  };

  const handleGenerate = async () => {
    if (!file) {
      setError("Vui lòng chọn ảnh sản phẩm trước khi gợi ý.");
      return;
    }
    setError(null);
    setCopied(false);
    setLoading(true);
    try {
      const suggestion = await generateProductCopyFromImage({
        image: file,
        productName,
        editionCode,
      });
      setResult(suggestion);
    } catch (err) {
      setError(resolveAiCopyError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAltText = async () => {
    if (!result?.altText) return;
    try {
      await navigator.clipboard.writeText(result.altText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Không thể sao chép văn bản thay thế. Vui lòng chọn và sao chép thủ công.");
    }
  };

  return (
    <div className="rounded-xl border border-greige bg-cream/60 p-4">
      <div className="flex items-start gap-2.5">
        <span
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush/50 text-charcoal"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-charcoal">AI Copywriter</h3>
          <p className="mt-0.5 text-xs text-mocha">
            Tải ảnh sản phẩm (JPEG/PNG/WEBP, tối đa 5 MB) để gợi ý mô tả, ghi chú phối đồ, altText và chất liệu theo giọng văn SNIDEL.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="ai-copy-image"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-mocha"
          >
            Ảnh sản phẩm
          </label>
          <input
            key={inputKey}
            id="ai-copy-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={disabled || loading}
            className="block min-h-[44px] w-full cursor-pointer rounded-xl border border-greige bg-white px-3 py-2 text-sm text-charcoal file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-charcoal file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ivory hover:border-charcoal/40 focus:outline-none focus:border-charcoal disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
        <Button
          variant="secondary"
          shape="rounded"
          size="sm"
          onClick={() => void handleGenerate()}
          isLoading={loading}
          disabled={disabled || !file}
          className="min-h-[44px] sm:shrink-0"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {loading ? "Đang gợi ý..." : "Gợi ý mô tả từ ảnh"}
        </Button>
      </div>

      {file ? (
        <p className="mt-1.5 text-xs text-mocha tabular-nums-lining">
          Đã chọn: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-busy="true"
          className="mt-3 flex items-center gap-2 rounded-xl border border-greige bg-white px-3.5 py-3 text-xs text-mocha"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Đang phân tích ảnh và soạn nội dung...
        </div>
      ) : null}

      {result ? (
        <div className="mt-3 space-y-2.5 rounded-xl border border-greige bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mocha">
              Kết quả gợi ý
            </p>
            <Button
              variant="primary"
              shape="rounded"
              size="sm"
              onClick={() => {
                onApplyDescription(result.description);
                onApplyStylingNote(result.stylingNote);
              }}
              disabled={disabled}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Áp dụng vào form
            </Button>
          </div>

          <SuggestionField
            label="Mô tả"
            value={result.description}
            applyLabel="Áp dụng mô tả"
            onApply={() => onApplyDescription(result.description)}
            disabled={disabled}
          />
          <SuggestionField
            label="Ghi chú phối đồ"
            value={result.stylingNote}
            applyLabel="Áp dụng ghi chú"
            onApply={() => onApplyStylingNote(result.stylingNote)}
            disabled={disabled}
          />
          <SuggestionField
            label="Văn bản thay thế (altText)"
            value={result.altText}
            copyLabel={copied ? "Đã sao chép" : "Sao chép"}
            onCopy={() => void handleCopyAltText()}
            disabled={disabled}
          />

          <div className="rounded-lg border border-greige/70 bg-cream/40 p-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mocha">
              Chất liệu nhận diện
            </p>
            <p className="mt-1 text-sm text-charcoal">{result.detectedMaterial || "—"}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SuggestionField({
  label,
  value,
  onApply,
  applyLabel,
  onCopy,
  copyLabel,
  disabled,
}: {
  label: string;
  value: string;
  onApply?: () => void;
  applyLabel?: string;
  onCopy?: () => void;
  copyLabel?: string;
  disabled: boolean;
}) {
  return (
    <div className="rounded-lg border border-greige/70 bg-cream/40 p-2.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mocha">{label}</p>
        {onApply ? (
          <Button
            variant="secondary"
            shape="rounded"
            size="sm"
            onClick={onApply}
            disabled={disabled}
          >
            {applyLabel}
          </Button>
        ) : null}
        {onCopy ? (
          <Button
            variant="secondary"
            shape="rounded"
            size="sm"
            onClick={onCopy}
            disabled={disabled}
          >
            {copyLabel}
          </Button>
        ) : null}
      </div>
      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-charcoal">
        {value || "—"}
      </p>
    </div>
  );
}
