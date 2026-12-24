"use client";

import { useState } from "react";
import { Plus, UserPlus } from "lucide-react";
import { formatDateTimeVN, USER_ROLE_LABELS, USER_STATUS_LABELS } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { userRoleTone, userStatusTone } from "@/lib/statusTone";
import type { UserProfile, UserRole, UserStatus } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { Select } from "@/components/ui/Select";
import { StateView } from "@/components/ui/StateView";
import { useAuthStore } from "@/features/auth/authStore";
import { CreateStaffModal } from "@/features/users/CreateStaffModal";
import { useUpdateAdminUserMutation, useUsersQuery } from "@/features/users/useUserQueries";

const PAGE_SIZE = 20;

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "Tất cả vai trò" },
  { value: "CUSTOMER", label: "Khách hàng" },
  { value: "STAFF", label: "Nhân viên" },
  { value: "ADMIN", label: "Quản trị viên" },
];

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "ACTIVE", label: "Hoạt động" },
  { value: "LOCKED", label: "Đã khóa" },
];

export default function UsersPage() {
  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "ADMIN";

  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ userId: number; message: string } | null>(null);
  const [pendingUserId, setPendingUserId] = useState<number | null>(null);

  const updateMutation = useUpdateAdminUserMutation();
  const usersQuery = useUsersQuery(
    {
      role: roleFilter ? (roleFilter as UserRole) : undefined,
      status: statusFilter ? (statusFilter as UserStatus) : undefined,
      page,
      size: PAGE_SIZE,
    },
    isAdmin,
  );

  if (profile && !isAdmin) {
    return (
      <StateView
        variant="forbidden"
        title="Chỉ dành cho Quản trị viên"
        message="Chức năng quản lý tài khoản nhân sự chỉ dành cho vai trò ADMIN."
      />
    );
  }

  const handleRoleChange = async (user: UserProfile, nextRole: UserRole) => {
    if (nextRole === user.role) return;
    setActionError(null);
    setFeedback(null);
    setPendingUserId(user.id);
    try {
      const updated = await updateMutation.mutateAsync({
        userId: user.id,
        request: { role: nextRole },
      });
      setFeedback(`Đã cập nhật vai trò của ${updated.fullName} thành ${USER_ROLE_LABELS[updated.role]}.`);
    } catch (error) {
      setActionError({ userId: user.id, message: getErrorMessage(error) });
    } finally {
      setPendingUserId(null);
    }
  };

  const handleStatusToggle = async (user: UserProfile) => {
    const nextStatus: UserStatus = user.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    setActionError(null);
    setFeedback(null);
    setPendingUserId(user.id);
    try {
      const updated = await updateMutation.mutateAsync({
        userId: user.id,
        request: { status: nextStatus },
      });
      setFeedback(
        `Đã ${updated.status === "LOCKED" ? "khóa" : "mở khóa"} tài khoản ${updated.fullName}.`,
      );
    } catch (error) {
      setActionError({ userId: user.id, message: getErrorMessage(error) });
    } finally {
      setPendingUserId(null);
    }
  };

  const data = usersQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
            Tài khoản nhân sự
          </h2>
          <p className="mt-1 text-sm text-mocha">
            Quản lý vai trò, trạng thái hoạt động và cấp tài khoản mới cho nhân viên, quản trị viên.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            onRefresh={() => void usersQuery.refetch()}
            isFetching={usersQuery.isFetching}
            dataUpdatedAt={usersQuery.dataUpdatedAt}
          />
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Tạo tài khoản nhân viên
          </Button>
        </div>
      </div>

      {feedback ? (
        <div role="status" className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          {feedback}
        </div>
      ) : null}

      <div className="grid gap-3 rounded-2xl border border-greige bg-white p-4 sm:grid-cols-2 sm:p-5">
        <Select
          label="Lọc theo vai trò"
          value={roleFilter}
          options={ROLE_FILTER_OPTIONS}
          onChange={(event) => {
            setRoleFilter(event.target.value);
            setPage(0);
          }}
        />
        <Select
          label="Lọc theo trạng thái"
          value={statusFilter}
          options={STATUS_FILTER_OPTIONS}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(0);
          }}
        />
      </div>

      {usersQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải danh sách tài khoản..." /> : null}

      {usersQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách tài khoản"
          message={getErrorMessage(usersQuery.error)}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : null}

      {!usersQuery.isLoading && !usersQuery.isError && data ? (
        data.items.length === 0 ? (
          <StateView variant="empty" message="Chưa có dữ liệu tài khoản phù hợp với bộ lọc hiện tại." />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Họ tên</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Email</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Điện thoại</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Vai trò</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Trạng thái</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Ngày tạo</th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((user) => {
                    const rowPending = pendingUserId === user.id;
                    const rowError = actionError?.userId === user.id ? actionError.message : null;
                    return (
                      <tr
                        key={user.id}
                        className="border-b border-greige/60 align-top transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-charcoal">{user.fullName}</p>
                          <p className="text-xs text-mocha tabular-nums-lining">#{user.id}</p>
                        </td>
                        <td className="px-4 py-3 text-charcoal">{user.email}</td>
                        <td className="px-4 py-3 text-charcoal tabular-nums-lining">{user.phone || "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-2">
                            <Badge tone={userRoleTone(user.role)}>{USER_ROLE_LABELS[user.role]}</Badge>
                            <Select
                              aria-label={`Đổi vai trò của ${user.fullName}`}
                              value={user.role}
                              disabled={rowPending}
                              onChange={(event) => void handleRoleChange(user, event.target.value as UserRole)}
                              options={[
                                { value: "CUSTOMER", label: USER_ROLE_LABELS.CUSTOMER },
                                { value: "STAFF", label: USER_ROLE_LABELS.STAFF },
                                { value: "ADMIN", label: USER_ROLE_LABELS.ADMIN },
                              ]}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={userStatusTone(user.status)}>{USER_STATUS_LABELS[user.status]}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                          {formatDateTimeVN(user.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-2">
                            <Button
                              variant={user.status === "ACTIVE" ? "danger" : "secondary"}
                              shape="rounded"
                              size="sm"
                              isLoading={rowPending}
                              onClick={() => void handleStatusToggle(user)}
                              aria-label={user.status === "ACTIVE" ? `Khóa ${user.fullName}` : `Mở khóa ${user.fullName}`}
                            >
                              {user.status === "ACTIVE" ? "Khóa" : "Mở khóa"}
                            </Button>
                            {rowError ? (
                              <p role="alert" className="max-w-[220px] text-xs text-danger">
                                {rowError}
                              </p>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPageChange={setPage} disabled={usersQuery.isFetching} />
          </div>
        )
      ) : null}

      <CreateStaffModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(user) => {
          setFeedback(`Đã tạo tài khoản nhân sự ${user.fullName} (${user.email}).`);
          setPage(0);
        }}
      />

      <p className="flex items-center gap-2 text-xs text-mocha">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Tài khoản mới được cấp quyền theo vai trò đã chọn và đăng nhập bằng Email/Mật khẩu tại cổng quản trị.
      </p>
    </div>
  );
}
