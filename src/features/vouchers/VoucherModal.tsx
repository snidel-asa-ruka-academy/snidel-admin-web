"use client";

import { useEffect, useState, type FormEvent } from "react";
import { dateTimeLocalToIsoUtc, toDateTimeLocalValue } from "@/lib/datetimeInput";
import { getFieldError, getErrorMessage } from "@/lib/formErrors";
import { ApiError } from "@/types/problemDetail";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { CreateVoucherPayload, DiscountType, Voucher } from "./types";
import { useCreateVoucherMutation, useUpdateVoucherMutation } from "./useVoucherQueries";

interface VoucherModalProps {
  open: boolean;
  voucher: Voucher | null;
  onClose: () => void;
}

type FieldName =
  | "code"
  | "title"
  | "description"
  | "discountType"
  | "discountValue"
  | "maxDiscount"
  | "minOrderAmount"
  | "usageLimit"
  | "perUserLimit"
  | "maxBudget"
  | "firstOrderOnly"
  | "startsAt"
  | "expiresAt";

const SERVER_FIELDS: FieldName[] = [
  "code",
  "title",
  "description",
  "discountType",
  "discountValue",
  "maxDiscount",
  "minOrderAmount",
  "usageLimit",
  "perUserLimit",
  "maxBudget",
  "firstOrderOnly",
  "startsAt",
  "expiresAt",
];

const DISCOUNT_TYPE_OPTIONS = [
  { value: "PERCENT", label: "Giảm phần trăm (%)" },
  { value: "FIXED", label: "Giảm tiền cố định (VND)" },
  { value: "FREESHIP", label: "Miễn phí vận chuyển" },
];

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function VoucherModal({ open, voucher, onClose }: VoucherModalProps) {
  const createMutation = useCreateVoucherMutation();
  const updateMutation = useUpdateVoucherMutation();

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [usageLimit, setUsageLimit] = useState("");
  const [perUserLimit, setPerUserLimit] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(voucher?.code ?? "");
    setTitle(voucher?.title ?? "");
    setDescription(voucher?.description ?? "");
    setDiscountType(voucher?.discountType ?? "PERCENT");
    setDiscountValue(voucher ? String(voucher.discountValue) : "10");
    setMaxDiscount(
      voucher?.maxDiscount !== null && voucher?.maxDiscount !== undefined
        ? String(voucher.maxDiscount)
        : "",
    );
    setMinOrderAmount(String(voucher?.minOrderAmount ?? 0));
    setUsageLimit(
      voucher?.usageLimit !== null && voucher?.usageLimit !== undefined
        ? String(voucher.usageLimit)
        : "",
    );
    setPerUserLimit(
      voucher?.perUserLimit !== null && voucher?.perUserLimit !== undefined
        ? String(voucher.perUserLimit)
        : "",
    );
    setMaxBudget(
      voucher?.maxBudget !== null && voucher?.maxBudget !== undefined
        ? String(voucher.maxBudget)
        : "",
    );
    setFirstOrderOnly(voucher?.firstOrderOnly === true);
    setStartsAt(toDateTimeLocalValue(voucher?.startsAt));
    setExpiresAt(toDateTimeLocalValue(voucher?.expiresAt));
    setFieldErrors({});
    setFormError(null);
  }, [open, voucher]);

  const handleDiscountTypeChange = (nextType: DiscountType) => {
    setDiscountType(nextType);
    if (nextType === "FREESHIP") {
      setDiscountValue("0");
      setMaxDiscount("");
    } else if (discountType === "FREESHIP") {
      setDiscountValue(nextType === "PERCENT" ? "10" : "");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<FieldName, string>> = {};
    const normalizedCode = code.trim().toUpperCase();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (!normalizedCode) {
      errors.code = "Vui lòng nhập mã voucher.";
    } else if (normalizedCode.length > 50) {
      errors.code = "Mã voucher tối đa 50 ký tự.";
    } else if (!/^[A-Z0-9_-]+$/.test(normalizedCode)) {
      errors.code = "Mã voucher chỉ gồm chữ cái, chữ số, dấu gạch ngang hoặc gạch dưới.";
    }

    if (!trimmedTitle) {
      errors.title = "Vui lòng nhập tiêu đề voucher.";
    } else if (trimmedTitle.length > 150) {
      errors.title = "Tiêu đề voucher tối đa 150 ký tự.";
    }

    if (trimmedDescription.length > 500) {
      errors.description = "Mô tả voucher tối đa 500 ký tự.";
    }

    const parsedDiscountValue =
      discountType === "FREESHIP" ? 0 : parseOptionalNumber(discountValue);
    if (discountType === "FREESHIP") {
      if (parsedDiscountValue !== 0) {
        errors.discountValue = "Voucher miễn phí vận chuyển có giá trị giảm bằng 0.";
      }
    } else if (parsedDiscountValue === null || Number.isNaN(parsedDiscountValue)) {
      errors.discountValue = "Vui lòng nhập giá trị giảm hợp lệ.";
    } else if (discountType === "PERCENT") {
      if (parsedDiscountValue < 1 || parsedDiscountValue > 100) {
        errors.discountValue = "Phần trăm giảm phải nằm trong khoảng 1 đến 100.";
      }
    } else if (parsedDiscountValue <= 0) {
      errors.discountValue = "Giá trị giảm cố định phải lớn hơn 0.";
    } else if (!Number.isInteger(parsedDiscountValue)) {
      errors.discountValue = "Giá trị giảm cố định phải là số nguyên (VND).";
    }

    let parsedMaxDiscount: number | null = null;
    if (discountType === "PERCENT") {
      parsedMaxDiscount = parseOptionalNumber(maxDiscount);
      if (parsedMaxDiscount !== null) {
        if (Number.isNaN(parsedMaxDiscount)) {
          errors.maxDiscount = "Mức giảm tối đa phải là số hợp lệ.";
        } else if (parsedMaxDiscount <= 0) {
          errors.maxDiscount = "Mức giảm tối đa phải lớn hơn 0.";
        } else if (!Number.isInteger(parsedMaxDiscount)) {
          errors.maxDiscount = "Mức giảm tối đa phải là số nguyên (VND).";
        }
      }
    }

    const parsedMinOrder = parseOptionalNumber(minOrderAmount);
    if (parsedMinOrder === null || Number.isNaN(parsedMinOrder)) {
      errors.minOrderAmount = "Vui lòng nhập giá trị đơn tối thiểu hợp lệ.";
    } else if (parsedMinOrder < 0) {
      errors.minOrderAmount = "Giá trị đơn tối thiểu không được âm.";
    } else if (!Number.isInteger(parsedMinOrder)) {
      errors.minOrderAmount = "Giá trị đơn tối thiểu phải là số nguyên (VND).";
    }

    let parsedUsageLimit: number | null = null;
    if (usageLimit.trim()) {
      parsedUsageLimit = parseOptionalNumber(usageLimit);
      if (parsedUsageLimit === null || Number.isNaN(parsedUsageLimit)) {
        errors.usageLimit = "Giới hạn lượt dùng phải là số hợp lệ.";
      } else if (parsedUsageLimit < 1 || !Number.isInteger(parsedUsageLimit)) {
        errors.usageLimit = "Giới hạn lượt dùng phải là số nguyên lớn hơn hoặc bằng 1.";
      }
    }

    let parsedPerUserLimit: number | null = null;
    if (perUserLimit.trim()) {
      parsedPerUserLimit = parseOptionalNumber(perUserLimit);
      if (parsedPerUserLimit === null || Number.isNaN(parsedPerUserLimit)) {
        errors.perUserLimit = "Giới hạn lượt dùng / khách phải là số hợp lệ.";
      } else if (parsedPerUserLimit < 1 || !Number.isInteger(parsedPerUserLimit)) {
        errors.perUserLimit = "Giới hạn lượt dùng / khách phải là số nguyên lớn hơn hoặc bằng 1.";
      }
    }

    let parsedMaxBudget: number | null = null;
    if (maxBudget.trim()) {
      parsedMaxBudget = parseOptionalNumber(maxBudget);
      if (parsedMaxBudget === null || Number.isNaN(parsedMaxBudget)) {
        errors.maxBudget = "Ngân sách chiến dịch phải là số hợp lệ.";
      } else if (parsedMaxBudget < 0) {
        errors.maxBudget = "Ngân sách chiến dịch không được âm.";
      } else if (!Number.isInteger(parsedMaxBudget)) {
        errors.maxBudget = "Ngân sách chiến dịch phải là số nguyên (VND).";
      }
    }

    const startsAtIso = dateTimeLocalToIsoUtc(startsAt);
    const expiresAtIso = dateTimeLocalToIsoUtc(expiresAt);
    if (startsAt.trim() && !startsAtIso) {
      errors.startsAt = "Thời gian bắt đầu không hợp lệ.";
    }
    if (expiresAt.trim() && !expiresAtIso) {
      errors.expiresAt = "Thời gian hết hạn không hợp lệ.";
    }
    if (startsAtIso && expiresAtIso && new Date(expiresAtIso).getTime() <= new Date(startsAtIso).getTime()) {
      errors.expiresAt = "Thời gian hết hạn phải sau thời gian bắt đầu.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: CreateVoucherPayload = {
      code: normalizedCode,
      title: trimmedTitle,
      description: trimmedDescription || null,
      discountType,
      discountValue: discountType === "FREESHIP" ? 0 : Number(parsedDiscountValue),
      maxDiscount: discountType === "PERCENT" ? parsedMaxDiscount : null,
      minOrderAmount: Number(parsedMinOrder),
      usageLimit: parsedUsageLimit,
      perUserLimit: parsedPerUserLimit,
      firstOrderOnly,
      maxBudget: parsedMaxBudget,
      startsAt: startsAtIso,
      expiresAt: expiresAtIso,
    };

    setSubmitting(true);
    try {
      if (voucher) {
        await updateMutation.mutateAsync({ voucherId: voucher.id, request: payload });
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

  const isFreeship = discountType === "FREESHIP";

  return (
    <Modal
      open={open}
      title={voucher ? "Sửa voucher" : "Thêm voucher"}
      description={voucher ? `Cập nhật mã ${voucher.code}` : "Tạo mã giảm giá mới cho gian hàng."}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Mã voucher"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            error={fieldErrors.code}
            disabled={submitting}
            maxLength={50}
            placeholder="WELCOME10"
            hint="Mã tự động chuyển thành chữ in hoa."
            className="uppercase tabular-nums-lining"
          />
          <Input
            label="Tiêu đề"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={fieldErrors.title}
            disabled={submitting}
            maxLength={150}
            placeholder="Giảm 10% cho khách hàng mới"
          />
        </div>

        <Textarea
          label="Mô tả"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={fieldErrors.description}
          disabled={submitting}
          rows={2}
          maxLength={500}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Loại giảm giá"
            value={discountType}
            onChange={(event) => handleDiscountTypeChange(event.target.value as DiscountType)}
            error={fieldErrors.discountType}
            disabled={submitting}
            options={DISCOUNT_TYPE_OPTIONS}
          />
          <Input
            label={discountType === "PERCENT" ? "Giá trị giảm (%)" : "Giá trị giảm (VND)"}
            type="number"
            inputMode="numeric"
            min={discountType === "PERCENT" ? 1 : 0}
            max={discountType === "PERCENT" ? 100 : undefined}
            value={discountValue}
            onChange={(event) => setDiscountValue(event.target.value)}
            error={fieldErrors.discountValue}
            disabled={submitting || isFreeship}
            hint={isFreeship ? "Miễn phí vận chuyển không cần nhập giá trị giảm." : undefined}
            className="tabular-nums-lining"
          />
        </div>

        {discountType === "PERCENT" ? (
          <Input
            label="Mức giảm tối đa (VND)"
            type="number"
            inputMode="numeric"
            min={0}
            value={maxDiscount}
            onChange={(event) => setMaxDiscount(event.target.value)}
            error={fieldErrors.maxDiscount}
            disabled={submitting}
            placeholder="Không giới hạn"
            hint="Để trống nếu không giới hạn mức giảm tối đa."
            className="tabular-nums-lining"
          />
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Đơn tối thiểu (VND)"
            type="number"
            inputMode="numeric"
            min={0}
            value={minOrderAmount}
            onChange={(event) => setMinOrderAmount(event.target.value)}
            error={fieldErrors.minOrderAmount}
            disabled={submitting}
            className="tabular-nums-lining"
          />
          <Input
            label="Giới hạn lượt dùng"
            type="number"
            inputMode="numeric"
            min={1}
            value={usageLimit}
            onChange={(event) => setUsageLimit(event.target.value)}
            error={fieldErrors.usageLimit}
            disabled={submitting}
            placeholder="Không giới hạn"
            hint="Để trống nếu không giới hạn số lượt dùng."
            className="tabular-nums-lining"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Giới hạn lượt dùng / khách"
            type="number"
            inputMode="numeric"
            min={1}
            value={perUserLimit}
            onChange={(event) => setPerUserLimit(event.target.value)}
            error={fieldErrors.perUserLimit}
            disabled={submitting}
            placeholder="Không giới hạn"
            hint="Để trống nếu mỗi khách được dùng nhiều lần."
            className="tabular-nums-lining"
          />
          <label className="flex items-start gap-2.5 rounded-xl border border-greige bg-white px-3.5 py-3 text-sm text-charcoal">
            <input
              type="checkbox"
              checked={firstOrderOnly}
              onChange={(event) => setFirstOrderOnly(event.target.checked)}
              disabled={submitting}
              className="mt-0.5 h-4 w-4 accent-charcoal"
            />
            <span>
              Chỉ áp dụng cho đơn đầu tiên
              <span className="mt-0.5 block text-xs text-mocha">Áp dụng cho khách mua lần đầu.</span>
            </span>
          </label>
        </div>

        <Input
          label="Ngân sách chiến dịch tối đa (VND)"
          type="number"
          inputMode="numeric"
          min={0}
          value={maxBudget}
          onChange={(event) => setMaxBudget(event.target.value)}
          error={fieldErrors.maxBudget}
          disabled={submitting}
          placeholder="Không giới hạn"
          hint="Tùy chọn — để trống nếu chiến dịch không giới hạn tổng ngân sách giảm giá."
          className="tabular-nums-lining"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Bắt đầu"
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            error={fieldErrors.startsAt}
            disabled={submitting}
            hint="Để trống để áp dụng ngay."
            className="tabular-nums-lining"
          />
          <Input
            label="Hết hạn"
            type="datetime-local"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
            error={fieldErrors.expiresAt}
            disabled={submitting}
            hint="Để trống nếu không giới hạn thời gian."
            className="tabular-nums-lining"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" isLoading={submitting}>
            {voucher ? "Lưu thay đổi" : "Tạo voucher"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
