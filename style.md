# SNIDEL × ASA & RUKA — Only-Staff Admin Style Guide (`style.md`)

> Tài liệu chuẩn hóa giao diện cho **Admin & Staff Backoffice Web (Next.js App Router + Tailwind CSS v4)**. Mọi CLI worker (`opencode`) và developer **bắt buộc** đọc file này trước khi tạo hoặc chỉnh sửa bất kỳ component/trang nào trong `admin-web/`.

---

## 1. Triết lý thẩm mỹ: Luxury Editorial Backoffice (Unslop)
- **Tông chung:** Light Editorial tối giản theo đúng hệ nhận diện **SNIDEL × ASA & RUKA**: nền ngà ấm (`#FAF7F2`), thẻ kem (`#F3EDE4`) hoặc trắng sạch (`#FFFFFF`) có viền mảnh `1px` màu Greige (`#D4C9BC`), chữ than (`#1F1B1A`).
- **Cấm tuyệt đối (Unslop):**
  - Không gradient neon rực rỡ, không glassmorphism loè loẹt, không đổ bóng dày (`shadow-2xl`), không hiệu ứng nhún nhảy/lơ lửng thừa thãi.
  - Không dùng dữ liệu giả (mock/sample fallback) khi API lỗi hoặc trống.
  - Phân biệt rạch ròi 4 trạng thái UI: **Loading Skeleton**, **Empty** (`"Chưa có dữ liệu"`), **Error** (`"Không lấy được..."` + nút Thử lại), và **Success**.
- **Ngôn ngữ:** Toàn bộ text hiển thị trên UI (tiêu đề, nút, cột bảng, nhãn input, thông báo lỗi, toast) phải là **tiếng Việt** tự nhiên, ngắn gọn, chuẩn nghiệp vụ thời trang & bán lẻ. Mã code, biến, tên file, commit dùng **tiếng Anh**.

---

## 2. Typography — Font **Cambria**
- **Font chủ đạo toàn trang:** **`"Cambria", var(--font-noto-serif), Georgia, "Times New Roman", serif`** (khai báo qua biến `--font-sans`, `--font-display`, `--font-serif` trong `src/app/globals.css`).
  - Trên Windows, trình duyệt dùng trực tiếp **`Cambria`**.
  - Trên macOS/Linux/Mobile không cài sẵn Cambria, fallback tự động sang **`Noto Serif`** (load qua `next/font/google`) để giữ nguyên chất editorial serif có dấu tiếng Việt chuẩn.
- **Số liệu & Giá tiền:** Mọi giá VND, số lượng, mã đơn (`SO-2026-...`), SKU, ngày giờ (`dd/MM/yyyy HH:mm`) và bảng dữ liệu **bắt buộc** dùng lớp `tabular-nums lining-nums` (`font-variant-numeric: lining-nums tabular-nums;`) để các cột số thẳng hàng tuyệt đối, không nhấp nhô.
- **Thang chữ (Scale):**
  - Brand wordmark (`SNIDEL`): `text-xl tracking-[0.26em] uppercase font-normal`
  - Page title (`H1`): `text-2xl md:text-[28px] font-semibold tracking-tight text-charcoal`
  - Section title (`H2`): `text-lg font-semibold text-charcoal`
  - Table header (`TH`): `text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha`
  - Body / Table cell: `text-sm text-charcoal leading-relaxed`
  - Helper / Subtitle / Timestamp: `text-xs text-mocha`

---

## 3. Bảng màu chuẩn (Design Tokens trong `globals.css`)

| Token Tailwind | Hex | Vai trò sử dụng |
|---|---|---|
| `ivory` | `#FAF7F2` | Nền trang chính (`body`) |
| `cream` | `#F3EDE4` | Nền Sidebar, nền card phụ, header phụ |
| `beige` | `#EAE1D5` | Nền tiêu đề bảng (`thead`), nền hover nhạt, badge trung tính |
| `greige` | `#D4C9BC` | Viền mảnh `1px` cho card, bảng, input, divider |
| `mocha` | `#7A6658` | Chữ phụ, nhãn trường (`label`), mô tả, placeholder đậm |
| `charcoal` | `#1F1B1A` | Chữ chính, nút CTA chính (`bg-charcoal text-ivory`) |
| `blush` | `#EBC8CF` | Điểm nhấn editorial nhẹ, badge `DUO_EDIT` / `STAFF` |
| `lavender` | `#DDD4EC` | Badge trạng thái vận chuyển / chờ xử lý |
| `sky` | `#CBDCE8` | Badge trạng thái thông tin / đang giao |
| `mint` | `#CDE0D5` | Badge hoàn tất nhẹ |
| `danger` | `#9F2D37` | Lỗi form, nút xóa mềm/từ chối/khóa, badge lỗi/hủy |
| `success` | `#2D6A4F` | Trạng thái `ACTIVE`, `PAID`, `COMPLETED`, `SUCCEEDED` |
| `warning` | `#9A6700` | Cảnh báo `PENDING`, `UNPAID`, `PARTIALLY_REFUNDED` |

---

## 4. Layout & Cấu trúc Trang (`AdminShell`)
- **Only-Staff Entry:**
  - `/login` là màn hình full-page nền `ivory`, 1 thẻ form trung tâm (`max-w-md rounded-2xl border border-greige bg-white p-8`), tiêu đề `"CỔNG QUẢN TRỊ SNIDEL"`, phụ đề `"Chỉ dành cho Nhân viên (STAFF) & Quản trị viên (ADMIN)"`.
  - **Không có tab/nút đăng ký công khai**, không có Google login đại trà, không cho phép `CUSTOMER` vào (nếu `role === "CUSTOMER"` → signOut ngay lập tức và báo lỗi rõ ràng bằng tiếng Việt).
- **Dashboard Shell (`(dashboard)/layout.tsx`):**
  - **Sidebar trái cố định (`w-64`, `256px`)** trên desktop (`lg:flex`), nền `bg-cream border-r border-greige`. Mobile dùng drawer đóng mở qua nút menu (`min-h-[44px] min-w-[44px]`).
  - **Menu điều hướng chuẩn:**
    - Dành cho `STAFF` & `ADMIN`:
      1. `Tổng quan` (`/`)
      2. `Đơn hàng` (`/orders`)
      3. `Sản phẩm` (`/products`)
      4. `Danh mục` (`/categories`)
    - Chỉ hiển thị khi `user.role === "ADMIN"`:
      5. `Tài khoản nhân sự` (`/users`)
  - **Top header bar (`h-16`):** Tên trang hiện tại + badge vai trò (`ADMIN` / `STAFF`) + họ tên nhân sự + nút `Đăng xuất` (`min-h-[44px]`).
  - **Vùng nội dung chính:** `max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6`.

---

## 5. Quy tắc Component (`src/components/ui/`)
1. **Button (`Button.tsx`):**
   - Chiều cao tối thiểu `min-h-[44px]`, bo tròn `rounded-full` cho CTA chính/modal, `rounded-xl` cho nút hành động nhỏ trong bảng (vẫn giữ `min-h-[38px]` hoặc `min-h-[44px]` với tap target đủ rộng).
   - Variants:
     - `primary`: `bg-charcoal text-ivory hover:bg-charcoal/90`
     - `secondary`: `border border-greige bg-white text-charcoal hover:bg-cream`
     - `ghost`: `text-mocha hover:bg-beige/60 hover:text-charcoal`
     - `danger`: `border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-ivory`
   - Bắt buộc có trạng thái `disabled` rõ ràng và `isLoading` (spinner + disable double-submit).
2. **Card & KPI Card:**
   - `rounded-2xl border border-greige bg-white p-5 sm:p-6` (không đổ bóng nặng, chỉ `shadow-[0_1px_2px_rgba(31,27,26,0.04)]`).
3. **Table (Bảng dữ liệu):**
   - Bọc trong `overflow-x-auto rounded-2xl border border-greige bg-white`.
   - `thead`: `bg-cream/80 border-b border-greige`.
   - `tbody tr`: `border-b border-greige/60 last:border-b-0 hover:bg-cream/50 transition-colors`.
   - Cột tiền tệ, số lượng, ngày giờ căn phải hoặc dùng `tabular-nums lining-nums`.
4. **Input / Select / Textarea:**
   - Luôn có `<label>` rõ ràng bên trên (`text-xs font-semibold uppercase tracking-[0.08em] text-mocha mb-1.5 block`).
   - Ô nhập `min-h-[44px] w-full rounded-xl border border-greige bg-white px-3.5 text-sm text-charcoal focus:border-charcoal focus:outline-none`.
   - Khi có lỗi từ client hoặc `ProblemDetail.field` từ backend: viền `border-danger` và dòng chữ lỗi `text-xs text-danger mt-1`.
5. **Badge (`Badge.tsx`):**
   - `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border`.
   - Map màu ngữ nghĩa:
     - `success` (`ACTIVE`, `PAID`, `COMPLETED`, `DELIVERED`, `SUCCEEDED`, `ADMIN`): nền `#2D6A4F/10`, chữ `text-success`, viền `border-success/25`.
     - `warning` (`PENDING`, `UNPAID`, `PARTIALLY_REFUNDED`, `INITIATED`): nền `#9A6700/10`, chữ `text-warning`, viền `border-warning/25`.
     - `info` (`CONFIRMED`, `SHIPPING`, `IN_TRANSIT`, `STAFF`): nền `bg-sky/50`, chữ `text-charcoal`, viền `border-greige`.
     - `danger` (`LOCKED`, `CANCELLED`, `REJECTED`, `DELIVERY_FAILED`, `FAILED`, `EXPIRED`, `AMOUNT_MISMATCH`): nền `#9F2D37/10`, chữ `text-danger`, viền `border-danger/25`.
     - `neutral` (`HIDDEN`, `CUSTOMER`, `RETURNED`, `CREATED`, `REFUNDED`): nền `bg-beige`, chữ `text-mocha`, viền `border-greige`.
6. **Modal (`Modal.tsx`):**
   - Nền overlay `bg-charcoal/40 backdrop-blur-[2px]`, hộp thoại `rounded-2xl border border-greige bg-ivory p-6 shadow-lg max-h-[90vh] overflow-y-auto`.
   - Hỗ trợ đóng bằng nút `X` (`aria-label="Đóng"`) và phím `Escape`.
7. **Accessibility & Tiền tệ/Thời gian:**
   - Mọi nút icon phải có `aria-label` tiếng Việt.
   - Không tự tính giá/tổng tiền làm nguồn sự thật — hiển thị trực tiếp từ backend qua `formatVnd(...)`.
   - Thời gian backend trả UTC ISO-8601 → hiển thị `Asia/Ho_Chi_Minh` qua `formatDateTimeVN(...)`.
   - Lọc ngày gửi lên `/api/v1/admin/stats/overview` phải chuyển sang UTC ISO-8601 (`toISOString()`).
