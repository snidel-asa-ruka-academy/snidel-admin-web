"use client";

import { useState, type FormEvent } from "react";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { formatVnd, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { ApiError } from "@/types/problemDetail";
import type { Order, RefundOrderRequest, RefundResponse } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { useRefundOrderMutation } from "./useOrderQueries";

interface RefundModalProps {
  open: boolean;
  onClose: () => void;
  order: Order;
  defaultReason?: string;
  onRefunded?: (result: RefundResponse) => void;
}

type RefundField = "amount" | "reason" | "providerTransactionId";
const REFUND_FIELDS: RefundField[] = ["amount", "reason", "providerTransactionId"];

export function RefundModal({ open, onClose, order, defaultReason, onRefunded }: RefundModalProps) {
  return (
    <Modal
      open={open}
      title="Ghi nhận hoàn tiền thủ công"
      description={`Đơn ${order.orderCode} • Tổng thanh toán ${formatVnd(order.totalAmount)} • Trạng thái thanh toán: ${PAYMENT_STATUS_LABELS[order.paymentStatus]}`}
      onClose={onClose}
      size="md"
    >
      {open ? (
        <RefundForm
          order={order}
          defaultReason={defaultReason}
          onClose={onClose}
          onRefunded={onRefunded}
        />
      ) : null}
    </Modal>
  );
}

function buildDefaultRefundReason(defaultReason?: string): string {
  const trimmed = defaultReason?.trim();
  const text = trimmed
    ? `Hoàn tiền 80% do hủy đơn: ${trimmed}`
    : "Hoàn tiền 80% theo chính sách hủy đơn.";
  return text.slice(0, 500);
}

function RefundForm({
  order,
  defaultReason,
  onClose,
  onRefunded,
}: {
  order: Order;
  defaultReason?: string;
  onClose: () => void;
  onRefunded?: (result: RefundResponse) => void;
}) {
  const refundMutation = useRefundOrderMutation(order.orderCode);
  const [amount, setAmount] = useState(() => String(Math.max(1, Math.round(order.totalAmount * 0.8))));
  const [reason, setReason] = useState(() => buildDefaultRefundReason(defaultReason));
  const [providerTransactionId, setProviderTransactionId] = useState(() =>
    `RF-${order.orderCode}`.slice(0, 128),
  );
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RefundField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<RefundField, string>> = {};
    const parsedAmount = Number(amount);
    const trimmedReason = reason.trim();
    const trimmedProviderTx = providerTransactionId.trim();

    if (amount.trim() === "" || !Number.isFinite(parsedAmount) || parsedAmount < 1) {
      errors.amount = "Số tiền hoàn phải là số lớn hơn hoặc bằng 1 VND.";
    }
    if (!trimmedReason) errors.reason = "Vui lòng nhập lý do hoàn tiền.";
    else if (trimmedReason.length > 500) errors.reason = "Lý do hoàn tiền tối đa 500 ký tự.";
    if (trimmedProviderTx.length > 128) {
      errors.providerTransactionId = "Mã giao dịch đối chiếu tối đa 128 ký tự.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: RefundOrderRequest = {
      amount: parsedAmount,
      reason: trimmedReason,
      providerTransactionId: trimmedProviderTx || null,
    };

    setSubmitting(true);
    try {
      const result = await refundMutation.mutateAsync(payload);
      onRefunded?.(result);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        const serverErrors: Partial<Record<RefundField, string>> = {};
        let matched = false;
        for (const field of REFUND_FIELDS) {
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

      <Input
        label="Số tiền hoàn (VND)"
        type="number"
        min={1}
        step={1}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        error={fieldErrors.amount}
        disabled={submitting}
        hint="Không vượt quá số tiền đã thanh toán còn lại của đơn hàng."
        className="tabular-nums-lining"
      />
      <Textarea
        label="Lý do hoàn tiền"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={fieldErrors.reason}
        disabled={submitting}
        rows={3}
        maxLength={500}
      />
      <Input
        label="Mã giao dịch đối chiếu (tùy chọn)"
        value={providerTransactionId}
        onChange={(event) => setProviderTransactionId(event.target.value)}
        error={fieldErrors.providerTransactionId}
        disabled={submitting}
        maxLength={128}
        hint="Mã giao dịch hoàn tiền từ ngân hàng/cổng thanh toán nếu có."
        className="tabular-nums-lining"
      />

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button type="submit" isLoading={submitting}>
          Xác nhận hoàn tiền
        </Button>
      </div>
    </form>
  );
}
