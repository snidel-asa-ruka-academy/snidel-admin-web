"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StateView } from "@/components/ui/StateView";
import { getErrorMessage, getFieldError } from "@/lib/formErrors";
import {
  disableMfa,
  enableMfa,
  fetchMfaStatus,
  setupMfa,
  type MfaSetupResponse,
} from "./observabilityApi";

const TOTP_PATTERN = /^\d{6}$/;

export function MfaPanel() {
  const queryClient = useQueryClient();
  const statusQuery = useQuery({
    queryKey: ["staff", "mfa", "status"],
    queryFn: fetchMfaStatus,
  });

  const [setupData, setSetupData] = useState<MfaSetupResponse | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [codeError, setCodeError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const setupMutation = useMutation({ mutationFn: setupMfa });
  const enableMutation = useMutation({ mutationFn: enableMfa });
  const disableMutation = useMutation({ mutationFn: disableMfa });

  const busy = setupMutation.isPending || enableMutation.isPending || disableMutation.isPending;
  const enabled = statusQuery.data?.mfaEnabled === true;

  const handleSetup = async () => {
    setActionError(null);
    setNotice(null);
    setCodeError(undefined);
    try {
      const data = await setupMutation.mutateAsync();
      setSetupData(data);
      setTotpCode("");
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const handleEnable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setNotice(null);
    const code = totpCode.trim();
    if (!TOTP_PATTERN.test(code)) {
      setCodeError("Vui lòng nhập mã xác thực gồm 6 chữ số.");
      return;
    }
    setCodeError(undefined);
    try {
      await enableMutation.mutateAsync(code);
      setSetupData(null);
      setTotpCode("");
      setNotice("Đã bật xác thực 2 lớp cho tài khoản của bạn.");
      void queryClient.invalidateQueries({ queryKey: ["staff", "mfa", "status"] });
    } catch (error) {
      const fieldError = getFieldError(error, "totpCode");
      if (fieldError) {
        setCodeError(fieldError);
      } else {
        setActionError(getErrorMessage(error));
      }
    }
  };

  const handleDisable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setNotice(null);
    const code = totpCode.trim();
    if (!TOTP_PATTERN.test(code)) {
      setCodeError("Vui lòng nhập mã xác thực gồm 6 chữ số.");
      return;
    }
    setCodeError(undefined);
    try {
      await disableMutation.mutateAsync(code);
      setSetupData(null);
      setTotpCode("");
      setNotice("Đã tắt xác thực 2 lớp cho tài khoản của bạn.");
      void queryClient.invalidateQueries({ queryKey: ["staff", "mfa", "status"] });
    } catch (error) {
      const fieldError = getFieldError(error, "totpCode");
      if (fieldError) {
        setCodeError(fieldError);
      } else {
        setActionError(getErrorMessage(error));
      }
    }
  };

  return (
    <section
      aria-labelledby="mfa-panel-title"
      className="rounded-2xl border border-greige bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-beige text-charcoal"
            aria-hidden="true"
          >
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <h2 id="mfa-panel-title" className="text-lg font-semibold text-charcoal">
              Tài khoản &amp; Bảo mật (MFA 2FA)
            </h2>
            <p className="mt-0.5 text-xs text-mocha">
              Tùy chọn, mặc định tắt. Khi bật, mỗi lần đăng nhập cần thêm mã xác thực 6 số từ ứng dụng
              Authenticator.
            </p>
          </div>
        </div>
        {statusQuery.data ? (
          <Badge tone={enabled ? "success" : "neutral"}>
            {enabled ? "Đang bật" : "Chưa bật"}
          </Badge>
        ) : null}
      </div>

      {statusQuery.isLoading ? (
        <div className="mt-4">
          <StateView variant="loading" rows={2} title="Đang tải trạng thái xác thực 2 lớp..." compact />
        </div>
      ) : null}

      {statusQuery.isError ? (
        <div className="mt-4">
          <StateView
            variant="error"
            title="Không lấy được trạng thái xác thực 2 lớp"
            message={getErrorMessage(statusQuery.error)}
            onRetry={() => void statusQuery.refetch()}
            compact
          />
        </div>
      ) : null}

      {statusQuery.data ? (
        <div className="mt-4 space-y-3">
          {actionError ? (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger"
            >
              {actionError}
            </div>
          ) : null}
          {notice ? (
            <div
              role="status"
              className="rounded-xl border border-success/25 bg-success/10 px-3.5 py-3 text-sm text-success"
            >
              {notice}
            </div>
          ) : null}

          {enabled ? (
            <form onSubmit={handleDisable} className="flex flex-wrap items-end gap-3" noValidate>
              <Input
                label="Mã xác thực hiện tại"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                error={codeError}
                disabled={busy}
                containerClassName="w-full sm:w-56"
                className="tabular-nums-lining tracking-[0.2em]"
              />
              <Button type="submit" variant="danger" isLoading={disableMutation.isPending} disabled={busy}>
                <ShieldOff className="h-4 w-4" aria-hidden="true" />
                Tắt xác thực 2 lớp
              </Button>
            </form>
          ) : setupData ? (
            <form onSubmit={handleEnable} className="space-y-3" noValidate>
              <div className="rounded-xl border border-greige bg-cream/60 p-4 text-sm text-charcoal">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mocha">
                  Khóa bí mật (nhập vào ứng dụng Authenticator)
                </p>
                <p className="mt-1 break-all font-semibold tracking-[0.08em] tabular-nums-lining">
                  {setupData.secret}
                </p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-mocha">
                  Liên kết otpauth
                </p>
                <p className="mt-1 break-all text-xs text-mocha">{setupData.otpauthUri}</p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Input
                  label="Mã xác thực 6 số"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={totpCode}
                  onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  error={codeError}
                  disabled={busy}
                  hint="Nhập mã 6 số đang hiển thị trong ứng dụng để xác nhận bật."
                  containerClassName="w-full sm:w-64"
                  className="tabular-nums-lining tracking-[0.2em]"
                />
                <Button type="submit" isLoading={enableMutation.isPending} disabled={busy}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Bật xác thực 2 lớp
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSetupData(null);
                    setTotpCode("");
                    setCodeError(undefined);
                    setActionError(null);
                  }}
                  disabled={busy}
                >
                  Hủy
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => void handleSetup()}
                isLoading={setupMutation.isPending}
                disabled={busy}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Thiết lập xác thực 2 lớp
              </Button>
              <span className="text-xs text-mocha">
                Chưa bật — tài khoản đăng nhập như bình thường, không cần thêm mã.
              </span>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
