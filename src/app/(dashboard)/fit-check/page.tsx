"use client";

import type { ReactNode } from "react";
import { ExternalLink, Users, Vote } from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import type { AdminFitCheckRoom } from "@/features/fitcheck/types";
import { useAdminFitCheckRoomsQuery } from "@/features/fitcheck/useFitCheckQueries";

const STORE_WEB_ORIGIN = "https://snidel-store-web.vercel.app";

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

export default function FitCheckPage() {
  const roomsQuery = useAdminFitCheckRoomsQuery();

  const data = roomsQuery.data;
  const rooms = data ?? [];
  const totalRooms = rooms.length;
  const totalVotes = rooms.reduce((sum, room) => sum + room.voteCount, 0);
  const averageVotes = totalRooms === 0 ? 0 : totalVotes / totalRooms;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Hỏi bạn thân</h2>
          <p className="mt-1 text-sm text-mocha">
            Theo dõi phòng Fit Check do khách hàng tạo và lượt bình chọn giữa các mẫu.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void roomsQuery.refetch()}
          isFetching={roomsQuery.isFetching}
          dataUpdatedAt={roomsQuery.dataUpdatedAt}
        />
      </div>

      {roomsQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải phòng Fit Check..." /> : null}

      {roomsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách phòng Fit Check"
          message={getErrorMessage(roomsQuery.error)}
          onRetry={() => void roomsQuery.refetch()}
        />
      ) : null}

      {!roomsQuery.isLoading && !roomsQuery.isError && data ? (
        <>
          <section aria-label="Thống kê Fit Check" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Tổng phòng"
              value={totalRooms.toLocaleString("vi-VN")}
              hint="Toàn bộ phòng Fit Check đã tạo"
              icon={<Users className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Tổng lượt bình chọn"
              value={totalVotes.toLocaleString("vi-VN")}
              hint="Tổng vote trên mọi phòng"
              icon={<Vote className="h-4 w-4" />}
              accentColor="#7A6658"
            />
            <KpiCard
              label="Trung bình vote/phòng"
              value={averageVotes.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
              hint="Số vote trung bình mỗi phòng Fit Check"
              icon={<Vote className="h-4 w-4" />}
              accentColor="#C7929B"
            />
          </section>

          {totalRooms === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có phòng Fit Check nào"
              message="Khi khách hàng tạo phòng hỏi bạn thân, chúng sẽ xuất hiện tại đây."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Phòng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Người tạo
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Số mẫu
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Lượt bình chọn
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Ngày tạo
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Phòng
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr
                      key={room.roomCode}
                      className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                    >
                      <td className="px-4 py-3">
                        <p className="max-w-[240px] truncate font-medium text-charcoal">{room.title}</p>
                        <p className="max-w-[240px] truncate font-mono text-xs text-mocha">{room.roomCode}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[180px] truncate font-medium text-charcoal">{room.creatorName}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums-lining">
                        {room.itemCount.toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums-lining">
                        {room.voteCount.toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-mocha tabular-nums-lining">{formatDateTimeVN(room.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={`${STORE_WEB_ORIGIN}/fit-check/${room.roomCode}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Mở phòng Fit Check ${room.roomCode}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                        >
                          Mở phòng
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
