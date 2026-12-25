"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import { USER_ROLE_LABELS } from "@/lib/format";
import { ApiError } from "@/types/problemDetail";
import type { UserProfile } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useCreateAdminUserMutation } from "./useUserQueries";

interface CreateStaffModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (user: UserProfile) => void;
}

type StaffRole = "STAFF" | "CSKH" | "MERCHANDISER" | "ADMIN";
type FieldName = "fullName" | "email" | "password" | "phone" | "role";

const INITIAL_VALUES = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  role: "STAFF" as StaffRole,
};

const SERVER_FIELDS: FieldName[] = ["fullName", "email", "password", "phone", "role"];

export function CreateStaffModal({ open, onClose, onCreated }: CreateStaffModalProps) {
  const createMutation = useCreateAdminUserMutation();
  const [fullName, setFullName] = useState(INITIAL_VALUES.fullName);
  const [email, setEmail] = useState(INITIAL_VALUES.email);
  const [password, setPassword] = useState(INITIAL_VALUES.password);
  const [phone, setPhone] = useState(INITIAL_VALUES.phone);
  const [role, setRole] = useState<StaffRole>(INITIAL_VALUES.role);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(INITIAL_VALUES.fullName);
      setEmail(INITIAL_VALUES.email);
      setPassword(INITIAL_VALUES.password);
      setPhone(INITIAL_VALUES.phone);
      setRole(INITIAL_VALUES.role);
      setFieldErrors({});
      setFormError(null);
    }
  }, [open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const errors: Partial<Record<FieldName, string>> = {};
    const trimmedFullName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (!trimmedFullName) errors.fullName = "Vui lòng nhập họ tên.";
    if (!trimmedEmail) {
      errors.email = "Vui lòng nhập email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Email không đúng định dạng.";
    }
    if (password.length < 6) errors.password = "Mật khẩu tối thiểu 6 ký tự.";
    if (trimmedPhone.length > 20) errors.phone = "Số điện thoại tối đa 20 ký tự.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await createMutation.mutateAsync({
        email: trimmedEmail,
        fullName: trimmedFullName,
        phone: trimmedPhone || null,
        password,
        role,
      });
      onCreated?.(created);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        const serverFieldErrors: Partial<Record<FieldName, string>> = {};
        let matched = false;
        for (const field of SERVER_FIELDS) {
          const message = getFieldError(error, field);
          if (message) {
            serverFieldErrors[field] = message;
            matched = true;
          }
        }
        if (matched) {
          setFieldErrors(serverFieldErrors);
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
      title="Tạo tài khoản nhân viên"
      description="Tài khoản nhân sự được lưu trực tiếp vào hệ thống. Mật khẩu này dùng để đăng nhập cổng quản trị."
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
          label="Họ và tên"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={fieldErrors.fullName}
          disabled={submitting}
          maxLength={150}
          autoComplete="off"
        />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
          disabled={submitting}
          maxLength={255}
          autoComplete="off"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={fieldErrors.password}
            hint="Tối thiểu 6 ký tự. Nhân sự dùng mật khẩu này để đăng nhập."
            disabled={submitting}
            maxLength={128}
            autoComplete="new-password"
          />
          <Input
            label="Số điện thoại (tùy chọn)"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            error={fieldErrors.phone}
            disabled={submitting}
            maxLength={20}
            className="tabular-nums-lining"
          />
        </div>
        <Select
          label="Vai trò"
          value={role}
          onChange={(event) => {
            const v = event.target.value;
            setRole(v === "ADMIN" || v === "CSKH" || v === "MERCHANDISER" ? v : "STAFF");
          }}
          error={fieldErrors.role}
          disabled={submitting}
          options={[
            { value: "STAFF", label: USER_ROLE_LABELS.STAFF },
            { value: "CSKH", label: USER_ROLE_LABELS.CSKH },
            { value: "MERCHANDISER", label: USER_ROLE_LABELS.MERCHANDISER },
            { value: "ADMIN", label: USER_ROLE_LABELS.ADMIN },
          ]}
        />

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Hủy
          </Button>
          <Button type="submit" isLoading={submitting}>
            {submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
