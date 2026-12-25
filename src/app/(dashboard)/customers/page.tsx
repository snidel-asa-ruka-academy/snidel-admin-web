"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Repeat, Search, UserCheck, Users, Wallet } from "lucide-react";
import { formatDateTimeVN, formatVnd, USER_STATUS_LABELS } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { userStatusTone } from "@/lib/statusTone";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { useAuthStore } from "@/features/auth/authStore";
import type { AdminCustomer } from "@/features/customers/types";
import { useAdminCustomersQuery } from "@/features/customers/useCustomerQueries";
import {
  adjustCustomerStoreCredit,
  fetchCustomerLoyalty,
  type AdminLoyaltyOverview,
} from "@/features/customers/loyaltyApi";

interface KpiCardProps {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  accentColor: string;
}

function KpiCard({ label, value, hint, icon, accentColor }: KpiCardProps) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-greige bg-white p-4 transition-colors hover:border-charcoal/20 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">{label}</p>
        <span
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight text-charcoal tabular-nums-lining sm:text-[28px]">
          {value}
        </p>
        <p className="mt-1 text-xs text-mocha">{hint}</p>
      </div>
    </article>
  );
}

function matchesSearch(customer: AdminCustomer, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [customer.fullName, customer.email, customer.phone ?? ""]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export default function CustomersPage() {
  const role = useAuthStore((s) => s.profile?.role);
  const [search, setSearch] = useState("");
  const [creditCustomer, setCreditCustomer] = useState<AdminCustomer | null>(null);
  const [creditOverview, setCreditOverview] = useState<AdminLoyaltyOverview | null>(null);
  const [creditDelta, setCreditDelta] = useState("");
  const [creditNote, setCreditNote] = useState("");
  const [creditError, setCreditError] = useState<string | null>(null);
  const [creditBusy, setCreditBusy] = useState(false);

  const openCreditModal = async (customer: AdminCustomer) => {
    setCreditCustomer(customer);
    setCreditOverview(null);
    setCreditDelta("");
    setCreditNote("");
    setCreditError(null);
    try {
      const overview = await fetchCustomerLoyalty(customer.id);
      setCreditOverview(overview);
    } catch (err) {
      setCreditError(getErrorMessage(err));
    }
  };

  const handleAdjustCredit = async () => {
    if (!creditCustomer) return;
    const amount = Number(creditDelta);
    if (!Number.isFinite(amount) || amount === 0) {
      setCreditError("Số tiền điều chỉnh phải khác 0.");
      return;
    }
    if (!creditNote.trim()) {
      setCreditError("Bắt buộc nhập lý do điều chỉnh ví Store Credit.");
      return;
    }
    setCreditBusy(true);
    setCreditError(null);
    try {
      const updated = await adjustCustomerStoreCredit(creditCustomer.id, {
        amountDelta: amount,
        note: creditNote.trim(),
      });
      setCreditOverview(updated);
      setCreditDelta("");
      setCreditNote("");
    } catch (err) {
      setCreditError(getErrorMessage(err));
    } finally {
      setCreditBusy(false);
    }
  };

  const customersQuery = useAdminCustomersQuery();
  const data = customersQuery.data;

  const allCustomers = useMemo(() => data ?? [], [data]);
  const totalCustomers = allCustomers.length;
  const purchasingCustomers = allCustomers.filter((customer) => customer.totalOrders > 0).length;
  const totalSpent = allCustomers.reduce((sum, customer) => sum + customer.totalSpent, 0);
  const repeatCustomers = allCustomers.filter((customer) => customer.totalOrders >= 2).length;

  const visibleCustomers = useMemo(
    () => allCustomers.filter((customer) => matchesSearch(customer, search)),
    [allCustomers, search],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
            Khách hàng
          </h2>
          <p className="mt-1 text-sm text-mocha">
            Hồ sơ khách hàng, lịch sử đơn hàng và tổng chi tiêu tích lũy.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void customersQuery.refetch()}
          isFetching={customersQuery.isFetching}
          dataUpdatedAt={customersQuery.dataUpdatedAt}
        />
      </div>

      {customersQuery.isLoading ? (
        <StateView variant="loading" rows={6} title="Đang tải danh sách khách hàng..." />
      ) : null}

      {customersQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách khách hàng"
          message={getErrorMessage(customersQuery.error)}
          onRetry={() => void customersQuery.refetch()}
        />
      ) : null}

      {!customersQuery.isLoading && !customersQuery.isError && data ? (
        <>
          <section aria-label="Thống kê khách hàng" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Tổng khách hàng"
              value={totalCustomers.toLocaleString("vi-VN")}
              hint="Tài khoản khách hàng đã đăng ký"
              icon={<Users className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Đã từng mua"
              value={purchasingCustomers.toLocaleString("vi-VN")}
              hint="Có ít nhất một đơn hàng"
              icon={<UserCheck className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
            <KpiCard
              label="Tổng chi tiêu"
              value={formatVnd(totalSpent)}
              hint="Đơn hoàn tất hoặc đã thanh toán"
              icon={<Wallet className="h-4 w-4" />}
              accentColor="#C7929B"
            />
            <KpiCard
              label="Khách mua lặp lại"
              value={repeatCustomers.toLocaleString("vi-VN")}
              hint="Từ hai đơn hàng trở lên"
              icon={<Repeat className="h-4 w-4" />}
              accentColor="#7A6658"
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-greige bg-white p-4 sm:p-5">
            <div className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mocha"
                aria-hidden="true"
              />
              <Input
                aria-label="Tìm kiếm khách hàng theo tên, email hoặc số điện thoại"
                placeholder="Tìm theo tên, email hoặc số điện thoại..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-10"
              />
            </div>
            <p className="text-xs text-mocha tabular-nums-lining">
              Hiển thị {visibleCustomers.length.toLocaleString("vi-VN")} /{" "}
              {totalCustomers.toLocaleString("vi-VN")} khách hàng
            </p>
          </div>

          {totalCustomers === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có dữ liệu khách hàng"
              message="Khi khách hàng đăng ký tài khoản, hồ sơ của họ sẽ xuất hiện tại đây."
            />
          ) : visibleCustomers.length === 0 ? (
            <StateView
              variant="empty"
              title="Không có khách hàng phù hợp"
              message="Thử tìm theo tên, email hoặc số điện thoại khác."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Khách hàng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Email
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      SĐT
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Số đơn
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Tổng chi tiêu
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Đơn gần nhất
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Trạng thái
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      SNIDEL Club
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                    >
                      <td className="px-4 py-3">
                        <p className="max-w-[220px] truncate font-medium text-charcoal">
                          {customer.fullName}
                        </p>
                        <p className="text-xs text-mocha tabular-nums-lining">#{customer.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[220px] truncate text-charcoal">{customer.email}</p>
                      </td>
                      <td className="px-4 py-3 text-charcoal tabular-nums-lining">
                        {customer.phone?.trim() ? customer.phone : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                        {customer.totalOrders.toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                        {formatVnd(customer.totalSpent)}
                      </td>
                      <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                        {formatDateTimeVN(customer.lastOrderAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={userStatusTone(customer.status)}>
                          {USER_STATUS_LABELS[customer.status]}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void openCreditModal(customer)}
                        >
                          Ví &amp; Hạng
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      <Modal
        open={Boolean(creditCustomer)}
        onClose={() => setCreditCustomer(null)}
        title={creditCustomer ? `SNIDEL Club · ${creditCustomer.fullName}` : "SNIDEL Club"}
      >
        <div className="space-y-4">
          {creditOverview ? (
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-greige bg-cream/60 p-4 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-mocha">Hạng</p>
                <p className="mt-1 font-semibold text-charcoal">{creditOverview.tierDisplayName}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-mocha">Điểm</p>
                <p className="mt-1 font-semibold text-charcoal tabular-nums-lining">
                  {creditOverview.pointsBalance.toLocaleString("vi-VN")}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-mocha">Store Credit</p>
                <p className="mt-1 font-semibold text-charcoal tabular-nums-lining">
                  {formatVnd(creditOverview.storeCreditBalance)}
                </p>
              </div>
            </div>
          ) : creditError ? null : (
            <p className="text-sm text-mocha">Đang tải thông tin ví…</p>
          )}

          {creditError ? (
            <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {creditError}
            </p>
          ) : null}

          {role === "ADMIN" ? (
            <div className="space-y-3 border-t border-greige pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mocha">
                Điều chỉnh ví Store Credit (Ghi Audit Log)
              </p>
              <Input
                label="Số tiền (+/- VND)"
                type="number"
                placeholder="VD: 100000 hoặc -50000"
                value={creditDelta}
                onChange={(e) => setCreditDelta(e.target.value)}
                disabled={creditBusy}
              />
              <Input
                label="Lý do điều chỉnh (bắt buộc)"
                placeholder="VD: Bù lỗi giao hàng đơn SNI-..."
                value={creditNote}
                onChange={(e) => setCreditNote(e.target.value)}
                disabled={creditBusy}
              />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setCreditCustomer(null)} disabled={creditBusy}>
                  Đóng
                </Button>
                <Button isLoading={creditBusy} onClick={() => void handleAdjustCredit()}>
                  Lưu điều chỉnh
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setCreditCustomer(null)}>
                Đóng
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
