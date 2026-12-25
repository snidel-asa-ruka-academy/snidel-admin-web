"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing,
  BookOpen,
  CalendarClock,
  FileCode2,
  FolderTree,
  Gift,
  LayoutDashboard,
  Activity,
  LineChart,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Percent,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  UserCheck,
  Users,
  Waypoints,
  X,
  type LucideIcon,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { clearStaffSession } from "@/lib/staffSession";
import { USER_ROLE_LABELS } from "@/lib/format";
import { userRoleTone } from "@/lib/statusTone";
import { Badge } from "@/components/ui/Badge";
import { useAuthStore } from "@/features/auth/authStore";
import { useAdminRealtime } from "@/features/realtime/useAdminRealtime";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  allowedRoles?: readonly ("STAFF" | "CSKH" | "MERCHANDISER" | "ADMIN")[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/orders", label: "Đơn hàng", icon: ShoppingBag },
  { href: "/restock", label: "Chờ hàng về", icon: BellRing },
  { href: "/returns", label: "Đổi / Trả hàng", icon: RotateCcw, allowedRoles: ["ADMIN", "CSKH"] },
  { href: "/products", label: "Sản phẩm", icon: Package, allowedRoles: ["ADMIN", "STAFF", "MERCHANDISER"] },
  { href: "/categories", label: "Danh mục", icon: FolderTree, allowedRoles: ["ADMIN", "STAFF", "MERCHANDISER"] },
  { href: "/vouchers", label: "Voucher", icon: Ticket, allowedRoles: ["ADMIN", "MERCHANDISER"] },
  { href: "/promotions", label: "Bundle & GWP", icon: Percent, allowedRoles: ["ADMIN", "MERCHANDISER"] },
  { href: "/reviews", label: "Đánh giá", icon: MessageSquareText, allowedRoles: ["ADMIN", "CSKH"] },
  { href: "/lookbooks", label: "My Select", icon: BookOpen, allowedRoles: ["ADMIN", "MERCHANDISER"] },
  { href: "/gifts", label: "Quà tặng", icon: Gift, allowedRoles: ["ADMIN", "CSKH", "MERCHANDISER"] },
  { href: "/fit-check", label: "Hỏi bạn thân", icon: Waypoints, allowedRoles: ["ADMIN", "CSKH", "MERCHANDISER"] },
  { href: "/appointments", label: "Tư vấn 1-1", icon: CalendarClock, allowedRoles: ["ADMIN", "CSKH"] },
  { href: "/customers", label: "Khách hàng", icon: UserCheck, allowedRoles: ["ADMIN", "CSKH"] },
  { href: "/analytics", label: "Funnel Analytics", icon: LineChart, allowedRoles: ["ADMIN", "MERCHANDISER"] },
  { href: "/cms", label: "Editorial CMS", icon: FileCode2, allowedRoles: ["ADMIN", "MERCHANDISER"] },
  { href: "/audit-logs", label: "Nhật ký kiểm toán", icon: ShieldCheck, adminOnly: true },
  { href: "/observability", label: "Giám sát hệ thống", icon: Activity, adminOnly: true },
  { href: "/users", label: "Tài khoản nhân sự", icon: Users, adminOnly: true },
];

function resolvePageTitle(pathname: string): string {
  if (pathname === "/") return "Tổng quan";
  if (pathname.startsWith("/orders/")) return "Chi tiết đơn hàng";
  if (pathname.startsWith("/orders")) return "Đơn hàng";
  if (pathname.startsWith("/restock")) return "Chờ hàng về";
  if (pathname.startsWith("/returns")) return "Đổi / Trả hàng";
  if (pathname.startsWith("/products")) return "Sản phẩm";
  if (pathname.startsWith("/categories")) return "Danh mục";
  if (pathname.startsWith("/vouchers")) return "Voucher";
  if (pathname.startsWith("/promotions")) return "Bundle & GWP";
  if (pathname.startsWith("/reviews")) return "Đánh giá";
  if (pathname.startsWith("/lookbooks")) return "My Select";
  if (pathname.startsWith("/gifts")) return "Quà tặng";
  if (pathname.startsWith("/fit-check")) return "Hỏi bạn thân";
  if (pathname.startsWith("/appointments")) return "Tư vấn 1-1";
  if (pathname.startsWith("/customers")) return "Khách hàng";
  if (pathname.startsWith("/analytics")) return "Funnel Analytics";
  if (pathname.startsWith("/cms")) return "Editorial CMS";
  if (pathname.startsWith("/audit-logs")) return "Nhật ký kiểm toán";
  if (pathname.startsWith("/observability")) return "Giám sát hệ thống";
  if (pathname.startsWith("/users")) return "Tài khoản nhân sự";
  return "Quản trị nội bộ";
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = useAuthStore((state) => state.profile);
  const resetSession = useAuthStore((state) => state.resetSession);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { toasts, dismissToast, status: realtimeStatus } = useAdminRealtime(Boolean(profile));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const role = profile?.role;
  const isAdmin = role === "ADMIN";
  const navItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly && !isAdmin) return false;
    if (item.allowedRoles && role && role !== "CUSTOMER") {
      return item.allowedRoles.includes(role);
    }
    return true;
  });
  const pageTitle = resolvePageTitle(pathname);

  const handleLogout = () => {
    void queryClient.cancelQueries();
    queryClient.clear();
    clearStaffSession();
    resetSession();
    router.replace("/login");
  };

  const renderNav = () => (
    <nav className="mt-2 flex-1 space-y-1 px-3" aria-label="Điều hướng quản trị">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
              active
                ? "bg-white font-semibold text-charcoal"
                : "text-mocha hover:bg-beige/60 hover:text-charcoal"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderBrand = () => (
    <div className="flex h-16 items-center border-b border-greige px-5">
      <div className="min-w-0">
        <p className="text-xl font-normal uppercase tracking-[0.26em] text-charcoal">SNIDEL</p>
        <p className="text-[10px] uppercase tracking-[0.16em] text-mocha">ASA &amp; RUKA</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-greige bg-cream lg:flex print:hidden">
        {renderBrand()}
        {renderNav()}
        <div className="border-t border-greige p-4">
          <p className="text-xs text-mocha">Cổng quản trị nội bộ</p>
        </div>
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-greige bg-cream">
            <div className="flex h-16 items-center justify-between border-b border-greige px-5">
              <div>
                <p className="text-xl font-normal uppercase tracking-[0.26em] text-charcoal">SNIDEL</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-mocha">ASA &amp; RUKA</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-mocha hover:bg-beige/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNav()}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-greige bg-ivory/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-mocha hover:bg-beige/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate text-lg font-semibold text-charcoal">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {profile ? (
              <>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-greige bg-white px-2.5 py-1 text-[11px] font-medium text-mocha"
                  title={
                    realtimeStatus === "live"
                      ? "Đang nhận thông báo thời gian thực"
                      : "Tự động làm mới khi kết nối lại"
                  }
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      realtimeStatus === "live" ? "bg-success" : "bg-warning"
                    }`}
                    aria-hidden="true"
                  />
                  {realtimeStatus === "live" ? "Trực tiếp" : "Tự động làm mới"}
                </span>
                <div className="hidden text-right sm:block">
                  <p className="max-w-[180px] truncate text-sm font-medium text-charcoal">
                    {profile.fullName}
                  </p>
                  <p className="max-w-[180px] truncate text-xs text-mocha">{profile.email}</p>
                </div>
                <Badge tone={userRoleTone(profile.role)}>{USER_ROLE_LABELS[profile.role]}</Badge>
              </>
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-sm text-mocha transition-colors hover:bg-beige/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng xuất</span>
              <span className="sr-only sm:hidden">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">{children}</main>
      </div>

      {profile && toasts.length > 0 ? (
        <div
          role="region"
          aria-label="Thông báo thời gian thực"
          className="fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 print:hidden"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className="rounded-2xl border border-greige bg-ivory p-3.5 shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-charcoal">{toast.title}</p>
                  {toast.message ? <p className="mt-0.5 text-xs text-mocha">{toast.message}</p> : null}
                  {toast.orderCode ? (
                    <Link
                      href={`/orders/${encodeURIComponent(toast.orderCode)}`}
                      onClick={() => dismissToast(toast.id)}
                      className="mt-1 inline-block text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                    >
                      Xem đơn {toast.orderCode}
                    </Link>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Đóng thông báo"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-mocha transition-colors hover:bg-beige/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
