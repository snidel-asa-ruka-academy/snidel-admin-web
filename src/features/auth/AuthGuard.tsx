"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { setApiClientHandlers } from "@/lib/apiClient";
import { getErrorMessage, isAccountLockedError } from "@/lib/formErrors";
import { clearStaffSession, getStaffSession } from "@/lib/staffSession";
import { ApiError } from "@/types/problemDetail";
import { StateView } from "@/components/ui/StateView";
import { fetchMe } from "./authApi";
import { useAuthStore } from "./authStore";

const CUSTOMER_DENIED_MESSAGE =
  "Tài khoản khách hàng không có quyền truy cập cổng quản trị nội bộ.";
const SESSION_EXPIRED_MESSAGE = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useAuthStore((state) => state.status);
  const setStatus = useAuthStore((state) => state.setStatus);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setAccessDeniedMessage = useAuthStore((state) => state.setAccessDeniedMessage);
  const resetSession = useAuthStore((state) => state.resetSession);

  useEffect(() => {
    let active = true;

    const redirectToLogin = (message: string | null) => {
      void queryClient.cancelQueries();
      queryClient.clear();
      clearStaffSession();
      resetSession();
      setAccessDeniedMessage(message);
      router.replace("/login");
    };

    setApiClientHandlers({
      onUnauthorized: () => {
        redirectToLogin(SESSION_EXPIRED_MESSAGE);
      },
      onAccountLocked: (detail) => {
        redirectToLogin(detail || "Tài khoản của bạn đang bị khóa.");
      },
    });

    const loadSession = async () => {
      if (!getStaffSession()) {
        redirectToLogin(null);
        return;
      }

      setStatus("loading");
      try {
        const profile = await fetchMe();
        if (!active) return;

        if (profile.role === "CUSTOMER") {
          redirectToLogin(CUSTOMER_DENIED_MESSAGE);
          return;
        }
        if (profile.status === "LOCKED") {
          redirectToLogin("Tài khoản của bạn đang bị khóa. Vui lòng liên hệ quản trị viên.");
          return;
        }

        setAuthenticated(profile);
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && (error.status === 401 || isAccountLockedError(error))) {
          return;
        }
        redirectToLogin(getErrorMessage(error, "Không thể xác thực phiên đăng nhập."));
      }
    };

    void loadSession();

    return () => {
      active = false;
      setApiClientHandlers({});
    };
  }, [queryClient, router, resetSession, setAccessDeniedMessage, setAuthenticated, setStatus]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-6">
        <div className="w-full max-w-md">
          <StateView variant="loading" rows={3} title="Đang xác thực phiên đăng nhập..." />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
