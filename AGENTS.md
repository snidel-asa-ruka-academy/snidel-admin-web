# AGENTS.md — Hướng dẫn cho AI / CLI Workers (`admin-web`)

Đây là ứng dụng web **Only-Staff & Admin Backoffice** của **SNIDEL × ASA & RUKA Store**, viết bằng **Next.js App Router + TypeScript strict + Tailwind CSS v4 + TanStack Query + Zustand + Firebase Auth**.

## Quy tắc bắt buộc trước khi code
1. **Đọc `style.md` và `src/types/api.ts` trước tiên** — mọi màn hình, màu sắc, **font `Cambria`**, bảng, form, badge và thông báo lỗi phải tuân thủ `style.md` và đúng DTO trong `src/types/api.ts`.
2. **TypeScript strict:** Cấm `any`, cấm `@ts-ignore`, cấm `console.log` sót lại.
3. **Ngôn ngữ:** Toàn bộ văn bản UI là **tiếng Việt**. Code, symbol, file name dùng **tiếng Anh**.
4. **Dữ liệu thật từ Backend:** Luôn gọi qua `apiClient` (`src/lib/apiClient.ts`). Tuyệt đối không tạo mock fallback khi API lỗi hoặc rỗng; luôn xử lý `ApiError` (`ProblemDetail`), hiển thị `detail` và lỗi theo `field`.
5. **Chỉ chạm đúng danh sách file được giao** trong mỗi slice; không sửa `store-app/`, `snidel-asa-ruka/`, hay file ngoài phạm vi.
6. **Verify trước khi kết thúc:** Luôn chạy `pnpm exec tsc --noEmit` và `pnpm build` thành công (exit 0).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
