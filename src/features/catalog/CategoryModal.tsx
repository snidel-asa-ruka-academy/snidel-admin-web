"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getFieldError, getErrorMessage } from "@/lib/formErrors";
import { CATALOG_STATUS_LABELS, slugifyVi } from "@/lib/format";
import { ApiError } from "@/types/problemDetail";
import type { CatalogStatus, Category, UpsertCategoryRequest } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useCreateCategoryMutation, useUpdateCategoryMutation } from "./useCatalogQueries";

interface CategoryModalProps {
  open: boolean;
  category: Category | null;
  onClose: () => void;
}

type FieldName = "name" | "slug" | "description" | "displayOrder";

const SERVER_FIELDS: FieldName[] = ["name", "slug", "description", "displayOrder"];

export function CategoryModal({ open, category, onClose }: CategoryModalProps) {
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [status, setStatus] = useState<CatalogStatus>("ACTIVE");
  const [slugTouched, setSlugTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setSlug(category?.slug ?? "");
    setDescription(category?.description ?? "");
    setDisplayOrder(String(category?.displayOrder ?? 0));
    setStatus(category?.status ?? "ACTIVE");
    setSlugTouched(Boolean(category));
    setFieldErrors({});
    setFormError(null);
  }, [open, category]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<FieldName, string>> = {};
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const parsedDisplayOrder = Number(displayOrder);

    if (!trimmedName) errors.name = "Vui lòng nhập tên danh mục.";
    else if (trimmedName.length > 120) errors.name = "Tên danh mục tối đa 120 ký tự.";
    if (!trimmedSlug) errors.slug = "Vui lòng nhập slug danh mục.";
    else if (trimmedSlug.length > 140) errors.slug = "Slug danh mục tối đa 140 ký tự.";
    if (!Number.isInteger(parsedDisplayOrder)) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: UpsertCategoryRequest = {
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim() || null,
      displayOrder: parsedDisplayOrder,
      status,
    };

    setSubmitting(true);
    try {
      if (category) {
        await updateMutation.mutateAsync({ categoryId: category.id, request: payload });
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
    <Modal
      open={open}
      title={category ? "Sửa danh mục" : "Thêm danh mục"}
      description={category ? `Cập nhật danh mục #${category.id}` : "Tạo danh mục mới cho gian hàng."}
      onClose={() => {
        if (!submitting) onClose();
      }}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError ? (
          <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {formError}
          </div>
        ) : null}

        <Input
          label="Tên danh mục"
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
          maxLength={120}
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
          maxLength={140}
          hint="Dùng cho đường dẫn danh mục, ví dụ: vay-dam."
          className="tabular-nums-lining"
        />
        <Textarea
          label="Mô tả"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={fieldErrors.description}
          disabled={submitting}
          rows={3}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Thứ tự hiển thị"
            type="number"
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
            error={fieldErrors.displayOrder}
            disabled={submitting}
            className="tabular-nums-lining"
          />
          <Select
            label="Trạng thái"
            value={status}
            onChange={(event) => setStatus(event.target.value === "HIDDEN" ? "HIDDEN" : "ACTIVE")}
            disabled={submitting}
            options={[
              { value: "ACTIVE", label: CATALOG_STATUS_LABELS.ACTIVE },
              { value: "HIDDEN", label: CATALOG_STATUS_LABELS.HIDDEN },
            ]}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" isLoading={submitting}>
            {category ? "Lưu thay đổi" : "Tạo danh mục"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
