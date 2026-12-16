"use client";

import { useState, type FormEvent } from "react";
import { dateTimeLocalToIsoUtc, toDateTimeLocalValue } from "@/lib/datetimeInput";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { SHIPMENT_STATUS_LABELS } from "@/lib/format";
import { ApiError } from "@/types/problemDetail";
import type { Shipment, ShipmentStatus, UpsertShipmentRequest, UpdateShipmentRequest } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useCreateShipmentMutation, useUpdateShipmentMutation } from "./useOrderQueries";

interface ShipmentModalProps {
  open: boolean;
  onClose: () => void;
  orderCode: string;
  shipment: Shipment | null;
}

export function ShipmentModal({ open, onClose, orderCode, shipment }: ShipmentModalProps) {
  return (
    <Modal
      open={open}
      title={shipment ? "Cập nhật vận đơn" : "Tạo vận đơn giao hàng"}
      description={
        shipment
          ? `Vận đơn #${shipment.id} • Đơn ${orderCode}`
          : `Đơn ${orderCode} • Ghi nhận đơn vị vận chuyển và thông tin COD.`
      }
      onClose={onClose}
      size="lg"
    >
      {open ? (
        <ShipmentForm
          key={shipment ? shipment.id : "new"}
          orderCode={orderCode}
          shipment={shipment}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

const SHIPMENT_SERVER_FIELDS = [
  "carrier",
  "trackingCode",
  "shippingFeeActual",
  "codAmount",
  "status",
  "codCollectedAt",
  "codRemittedAt",
] as const;

type ShipmentField = (typeof SHIPMENT_SERVER_FIELDS)[number];

function ShipmentForm({
  orderCode,
  shipment,
  onClose,
}: {
  orderCode: string;
  shipment: Shipment | null;
  onClose: () => void;
}) {
  const createMutation = useCreateShipmentMutation(orderCode);
  const updateMutation = useUpdateShipmentMutation(orderCode);

  const [carrier, setCarrier] = useState("");
  const [trackingCode, setTrackingCode] = useState(shipment?.trackingCode ?? "");
  const [shippingFeeActual, setShippingFeeActual] = useState("");
  const [codAmount, setCodAmount] = useState("");
  const [status, setStatus] = useState<ShipmentStatus>(shipment?.status ?? "CREATED");
  const [codCollectedAt, setCodCollectedAt] = useState(toDateTimeLocalValue(shipment?.codCollectedAt));
  const [codRemittedAt, setCodRemittedAt] = useState(toDateTimeLocalValue(shipment?.codRemittedAt));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ShipmentField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<ShipmentField, string>> = {};
    const trimmedTracking = trackingCode.trim();

    if (!shipment) {
      const trimmedCarrier = carrier.trim();
      if (!trimmedCarrier) errors.carrier = "Vui lòng nhập đơn vị vận chuyển.";
      else if (trimmedCarrier.length > 40) errors.carrier = "Đơn vị vận chuyển tối đa 40 ký tự.";
      if (trimmedTracking.length > 64) errors.trackingCode = "Mã vận đơn tối đa 64 ký tự.";
      if (shippingFeeActual.trim() !== "") {
        const parsed = Number(shippingFeeActual);
        if (!Number.isFinite(parsed) || parsed < 0) {
          errors.shippingFeeActual = "Phí vận chuyển thực tế phải lớn hơn hoặc bằng 0.";
        }
      }
      if (codAmount.trim() !== "") {
        const parsed = Number(codAmount);
        if (!Number.isFinite(parsed) || parsed < 0) {
          errors.codAmount = "Số tiền thu hộ COD phải lớn hơn hoặc bằng 0.";
        }
      }
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) return;

      const payload: UpsertShipmentRequest = {
        carrier: trimmedCarrier,
        trackingCode: trimmedTracking || null,
        ...(shippingFeeActual.trim() !== "" ? { shippingFeeActual: Number(shippingFeeActual) } : {}),
        ...(codAmount.trim() !== "" ? { codAmount: Number(codAmount) } : {}),
      };

      setSubmitting(true);
      try {
        await createMutation.mutateAsync(payload);
        onClose();
      } catch (error) {
        handleApiError(error, setFieldErrors, setFormError);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (trimmedTracking.length > 64) errors.trackingCode = "Mã vận đơn tối đa 64 ký tự.";
    if (codCollectedAt.trim() !== "" && dateTimeLocalToIsoUtc(codCollectedAt) === null) {
      errors.codCollectedAt = "Thời điểm thu COD không hợp lệ.";
    }
    if (codRemittedAt.trim() !== "" && dateTimeLocalToIsoUtc(codRemittedAt) === null) {
      errors.codRemittedAt = "Thời điểm đối soát COD không hợp lệ.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: UpdateShipmentRequest = {
      trackingCode: trimmedTracking || null,
      status,
      codCollectedAt: dateTimeLocalToIsoUtc(codCollectedAt),
      codRemittedAt: dateTimeLocalToIsoUtc(codRemittedAt),
    };

    setSubmitting(true);
    try {
      await updateMutation.mutateAsync({ shipmentId: shipment.id, request: payload });
      onClose();
    } catch (error) {
      handleApiError(error, setFieldErrors, setFormError);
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

      {!shipment ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Đơn vị vận chuyển"
              value={carrier}
              onChange={(event) => setCarrier(event.target.value)}
              error={fieldErrors.carrier}
              disabled={submitting}
              maxLength={40}
              placeholder="GHN, Viettel Post, GHTK..."
            />
            <Input
              label="Mã vận đơn (tùy chọn)"
              value={trackingCode}
              onChange={(event) => setTrackingCode(event.target.value)}
              error={fieldErrors.trackingCode}
              disabled={submitting}
              maxLength={64}
              className="tabular-nums-lining"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Phí vận chuyển thực tế (VND, tùy chọn)"
              type="number"
              min={0}
              step={1}
              value={shippingFeeActual}
              onChange={(event) => setShippingFeeActual(event.target.value)}
              error={fieldErrors.shippingFeeActual}
              disabled={submitting}
              className="tabular-nums-lining"
            />
            <Input
              label="Số tiền thu hộ COD (VND, tùy chọn)"
              type="number"
              min={0}
              step={1}
              value={codAmount}
              onChange={(event) => setCodAmount(event.target.value)}
              error={fieldErrors.codAmount}
              disabled={submitting}
              className="tabular-nums-lining"
            />
          </div>
        </>
      ) : (
        <>
          <Select
            label="Trạng thái vận đơn"
            value={status}
            onChange={(event) => setStatus(event.target.value as ShipmentStatus)}
            error={fieldErrors.status}
            disabled={submitting}
            options={[
              { value: "CREATED", label: SHIPMENT_STATUS_LABELS.CREATED },
              { value: "IN_TRANSIT", label: SHIPMENT_STATUS_LABELS.IN_TRANSIT },
              { value: "DELIVERED", label: SHIPMENT_STATUS_LABELS.DELIVERED },
              { value: "FAILED", label: SHIPMENT_STATUS_LABELS.FAILED },
              { value: "RETURNED", label: SHIPMENT_STATUS_LABELS.RETURNED },
            ]}
          />
          <Input
            label="Mã vận đơn"
            value={trackingCode}
            onChange={(event) => setTrackingCode(event.target.value)}
            error={fieldErrors.trackingCode}
            disabled={submitting}
            maxLength={64}
            className="tabular-nums-lining"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Thời điểm thu COD"
              type="datetime-local"
              value={codCollectedAt}
              onChange={(event) => setCodCollectedAt(event.target.value)}
              error={fieldErrors.codCollectedAt}
              disabled={submitting}
              hint="Theo múi giờ địa phương, hệ thống tự chuyển sang UTC."
              className="tabular-nums-lining"
            />
            <Input
              label="Thời điểm đối soát COD"
              type="datetime-local"
              value={codRemittedAt}
              onChange={(event) => setCodRemittedAt(event.target.value)}
              error={fieldErrors.codRemittedAt}
              disabled={submitting}
              hint="Theo múi giờ địa phương, hệ thống tự chuyển sang UTC."
              className="tabular-nums-lining"
            />
          </div>
          {codCollectedAt ? (
            <p className="text-xs text-mocha tabular-nums-lining">
              Đã thu COD lúc: {codCollectedAt.replace("T", " ")}
            </p>
          ) : null}
        </>
      )}

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button type="submit" isLoading={submitting}>
          {shipment ? "Lưu vận đơn" : "Tạo vận đơn"}
        </Button>
      </div>
    </form>
  );
}

function handleApiError(
  error: unknown,
  setFieldErrors: (errors: Partial<Record<ShipmentField, string>>) => void,
  setFormError: (message: string | null) => void,
) {
  if (error instanceof ApiError) {
    const serverErrors: Partial<Record<ShipmentField, string>> = {};
    let matched = false;
    for (const field of SHIPMENT_SERVER_FIELDS) {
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
    return;
  }
  setFormError(getErrorMessage(error));
}
