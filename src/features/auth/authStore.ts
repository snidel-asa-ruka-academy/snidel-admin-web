"use client";

import { create } from "zustand";
import type { UserProfile } from "@/types/api";

export type AuthStatus = "loading" | "unauthenticated" | "authenticated";

interface AuthState {
  status: AuthStatus;
  profile: UserProfile | null;
  accessDeniedMessage: string | null;
  setStatus: (status: AuthStatus) => void;
  setProfile: (profile: UserProfile | null) => void;
  setAuthenticated: (profile: UserProfile) => void;
  setAccessDeniedMessage: (message: string | null) => void;
  resetSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  profile: null,
  accessDeniedMessage: null,
  setStatus: (status) => set({ status }),
  setProfile: (profile) => set({ profile }),
  setAuthenticated: (profile) =>
    set({
      status: "authenticated",
      profile,
      accessDeniedMessage: null,
    }),
  setAccessDeniedMessage: (accessDeniedMessage) => set({ accessDeniedMessage }),
  resetSession: () => set({ status: "unauthenticated", profile: null }),
}));
