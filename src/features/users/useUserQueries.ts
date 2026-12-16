"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminCreateUserRequest, AdminUpdateUserRequest, UserRole, UserStatus } from "@/types/api";
import { createAdminUser, listAdminUsers, updateAdminUser } from "./userApi";

export interface UsersFilter {
  role?: UserRole;
  status?: UserStatus;
  page: number;
  size: number;
}

export function useUsersQuery(filter: UsersFilter, enabled = true) {
  return useQuery({
    queryKey: ["admin", "users", filter.role ?? null, filter.status ?? null, filter.page, filter.size],
    queryFn: () =>
      listAdminUsers({
        role: filter.role,
        status: filter.status,
        page: filter.page,
        size: filter.size,
      }),
    enabled,
  });
}

export function useCreateAdminUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: AdminCreateUserRequest) => createAdminUser(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useUpdateAdminUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, request }: { userId: number; request: AdminUpdateUserRequest }) =>
      updateAdminUser(userId, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}
