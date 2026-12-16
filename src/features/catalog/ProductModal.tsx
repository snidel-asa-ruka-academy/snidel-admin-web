"use client";

import { useState, type FormEvent } from "react";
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
  | "status";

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
