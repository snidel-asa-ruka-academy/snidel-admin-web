"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock } from "lucide-react";
import { getErrorMessage, isAccountLockedError } from "@/lib/formErrors";
import { clearStaffSession } from "@/lib/staffSession";
import { ApiError } from "@/types/problemDetail";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { loginStaff } from "@/features/auth/authApi";
import { useAuthStore } from "@/features/auth/authStore";

const CUSTOMER_DENIED_MESSAGE =
  "Tài khoản khách hàng không có quyền truy cập cổng quản trị nội bộ.";
const MFA_ERROR_CODES: Record<string, true> = {
  MFA_REQUIRED: true,
  INVALID_MFA_CODE: true,
};

export default function LoginPage() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);
  const accessDeniedMessage = useAuthStore((state) => state.accessDeniedMessage);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setAccessDeniedMessage = useAuthStore((state) => state.setAccessDeniedMessage);
  const resetSession = useAuthStore((state) => state.resetSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [totpCode, setTotpCode] = useState("");
  const [totpError, setTotpError] = useState<string | undefined>();
  const [mfaRequired, setMfaRequired] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && profile && profile.role !== "CUSTOMER") {
      router.replace("/");
    }
  }, [status, profile, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setAccessDeniedMessage(null);
    setEmailError(undefined);
    setPasswordError(undefined);
    setTotpError(undefined);

    const trimmedEmail = email.trim();
    let invalid = false;
    if (!trimmedEmail) {
      setEmailError("Vui lòng nhập email.");
      invalid = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Email không đúng định dạng.");
      invalid = true;
    }
    if (!password) {
      setPasswordError("Vui lòng nhập mật khẩu.");
      invalid = true;
    }
    if (invalid) return;

    const normalizedTotp = totpCode.trim();
    if (mfaRequired) {
      if (!/^\d{6}$/.test(normalizedTotp)) {
        setTotpError("Vui lòng nhập mã xác thực gồm 6 chữ số.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const me = await loginStaff({
        email: trimmedEmail,
        password,
        totpCode: normalizedTotp || undefined,
      });

      if (me.role === "CUSTOMER") {
        clearStaffSession();
        resetSession();
        setAccessDeniedMessage(CUSTOMER_DENIED_MESSAGE);
        return;
      }
      if (me.status === "LOCKED") {
        clearStaffSession();
        resetSession();
        setAccessDeniedMessage("Tài khoản của bạn đang bị khóa.");
        return;
      }

      setAuthenticated(me);
      router.replace("/");
    } catch (error) {
      clearStaffSession();
      resetSession();
      if (isAccountLockedError(error)) {
        setAccessDeniedMessage(getErrorMessage(error, "Tài khoản của bạn đang bị khóa."));
      } else if (error instanceof ApiError && error.code && MFA_ERROR_CODES[error.code]) {
        setMfaRequired(true);
        if (error.code === "INVALID_MFA_CODE") {
          setTotpError(error.detail || "Mã xác thực 2 lớp không đúng hoặc đã hết hạn.");
        }
      } else {
        setFormError(getErrorMessage(error, "Đăng nhập thất bại. Vui lòng thử lại."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xl font-normal uppercase tracking-[0.26em] text-charcoal">SNIDEL</p>
          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-mocha">ASA &amp; RUKA</p>
        </div>

        <div className="rounded-2xl border border-greige bg-white p-8 shadow-[0_1px_2px_rgba(31,27,26,0.04)]">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
              CỔNG QUẢN TRỊ SNIDEL
            </h1>
            <p className="mt-2 text-sm text-mocha">
              Dành cho nhân sự nội bộ (STAFF, CSKH, MERCHANDISER &amp; ADMIN)
            </p>
          </div>

          {accessDeniedMessage ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger"
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{accessDeniedMessage}</span>
            </div>
          ) : null}

          {formError ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nhanvien@snidel.vn"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setMfaRequired(false);
                setTotpCode("");
              }}
              error={emailError}
              disabled={submitting}
            />
            <Input
              label="Mật khẩu"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={passwordError}
              disabled={submitting}
            />
            {mfaRequired ? (
              <Input
                label="Mã xác thực 2 lớp (6 số)"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                error={totpError}
                disabled={submitting}
                hint="Nhập mã 6 số từ ứng dụng Authenticator. Chỉ tài khoản đã bật MFA mới cần bước này."
                className="tabular-nums-lining tracking-[0.2em]"
              />
            ) : null}
            <Button type="submit" className="w-full" isLoading={submitting}>
              {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>

          <p className="mt-6 border-t border-greige pt-4 text-center text-xs text-mocha">
            Chưa có tài khoản? Liên hệ Quản trị viên (ADMIN) để được cấp quyền.
          </p>
        </div>
      </div>
    </div>
  );
}
