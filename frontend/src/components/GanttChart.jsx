import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const HOUR_START = 6;
const HOUR_END = 22;
const TOTAL_HOURS = HOUR_END - HOUR_START;
const SLOT_MINUTES = 30;

function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function statusColor(status, isOwn) {
  if (status === 'APPROVED' || status === 'COMPLETED') return 'bg-red-400 border-red-600 text-white';
  if (status === 'PENDING') return isOwn ? 'bg-orange-400 border-orange-600 text-white' : 'bg-orange-300 border-orange-400 text-white';
  return 'bg-gray-300 border-gray-400 text-gray-700';
}

function statusLabel(status) {
  const map = { PENDING: '待審', APPROVED: '核准', REJECTED: '拒絕', CANCELLED: '取消', COMPLETED: '完成' };
  return map[status] || status;
}

export default function GanttChart({ resources, bookings, onSlotClick, selectedSlot }) {
  const { user } = useAuth();
  const [hoveredBooking, setHoveredBooking] = useState(null);

  const hours = useMemo(() => {
    const arr = [];
    for (let h = HOUR_START; h < HOUR_END; h++) arr.push(h);
    return arr;
  }, []);

  function getBookingsForResource(resourceId) {
    return bookings.filter(b => b.resource_id === resourceId && b.status !== 'CANCELLED' && b.status !== 'REJECTED');
  }

  function calcStyle(startTime, endTime) {
    const startMin = toMinutes(startTime) - HOUR_START * 60;
    const durationMin = toMinutes(endTime) - toMinutes(startTime);
    const left = (startMin / (TOTAL_HOURS * 60)) * 100;
    const width = (durationMin / (TOTAL_HOURS * 60)) * 100;
    return { left: `${left}%`, width: `${width}%` };
  }

  function handleSlotClick(resourceId, resource, e) {
    if (!onSlotClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const ratio = x / rect.width;
    const totalMin = ratio * TOTAL_HOURS * 60;
    const snappedMin = Math.floor(totalMin / SLOT_MINUTES) * SLOT_MINUTES;
    const absMin = HOUR_START * 60 + snappedMin;
    const h = String(Math.floor(absMin / 60)).padStart(2, '0');
    const m = String(absMin % 60).padStart(2, '0');
    const endAbsMin = Math.min(absMin + 60, HOUR_END * 60);
    const eh = String(Math.floor(endAbsMin / 60)).padStart(2, '0');
    const em = String(endAbsMin % 60).padStart(2, '0');
    onSlotClick(resourceId, `${h}:${m}`, `${eh}:${em}`, resource);
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Header */}
          <div className="flex border-b border-gray-200 bg-gray-50">
            <div className="w-28 sm:w-36 shrink-0 px-2 sm:px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
              設備
            </div>
            <div className="flex-1">
              <div className="flex">
                {hours.map(h => (
                  <div
                    key={h}
                    className="flex-1 text-center text-xs text-gray-500 py-2 border-r border-gray-100 last:border-r-0"
                    style={{ minWidth: '2.5rem' }}
                  >
                    {h < 12 ? `${h}` : h === 12 ? '12' : `${h - 12}`}
                    <span className="hidden sm:inline">{h < 12 ? 'AM' : 'PM'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Rows */}
          {resources.map(r => (
            <div key={r.resource_id} className="flex border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50">
              <div className="w-28 sm:w-36 shrink-0 px-2 sm:px-3 py-3 border-r border-gray-200">
                <p className="text-xs sm:text-sm font-medium text-gray-800 truncate">{r.resource_name}</p>
                <p className="text-xs text-gray-400 truncate">{r.resource_type}</p>
              </div>
              <div
                className="flex-1 relative h-12 sm:h-14 cursor-pointer select-none"
                onClick={e => handleSlotClick(r.resource_id, r, e)}
                onTouchEnd={e => { e.preventDefault(); handleSlotClick(r.resource_id, r, e.changedTouches[0] ? { clientX: e.changedTouches[0].clientX, currentTarget: e.currentTarget } : e); }}
                title="點擊選擇時段"
              >
                {/* Grid lines */}
                <div className="absolute inset-0 flex pointer-events-none">
                  {hours.map(h => (
                    <div key={h} className="flex-1 border-r border-gray-100 last:border-r-0" />
                  ))}
                </div>

                {/* Selected slot highlight */}
                {selectedSlot?.resourceId === r.resource_id && (
                  <div
                    className="absolute top-1 bottom-1 bg-blue-100 border-2 border-blue-400 border-dashed rounded pointer-events-none z-10"
                    style={calcStyle(selectedSlot.startTime, selectedSlot.endTime)}
                  />
                )}

                {/* Bookings */}
                {getBookingsForResource(r.resource_id).map(b => {
                  const isOwn = b.applicant_id === user?.userId;
                  const colorClass = statusColor(b.status, isOwn);
                  return (
                    <div
                      key={b.booking_id}
                      className={`absolute top-1 bottom-1 rounded border ${colorClass} flex items-center px-1 text-xs font-medium overflow-hidden z-20 cursor-default`}
                      style={calcStyle(b.start_time, b.end_time)}
                      onMouseEnter={() => setHoveredBooking(b.booking_id)}
                      onMouseLeave={() => setHoveredBooking(null)}
                      onClick={e => e.stopPropagation()}
                      title={`${b.username} | ${b.start_time}~${b.end_time} | ${statusLabel(b.status)}`}
                    >
                      <span className="truncate hidden sm:block">{b.username}</span>
                      {hoveredBooking === b.booking_id && (
                        <span className="hidden sm:inline ml-1 opacity-80">({statusLabel(b.status)})</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {resources.length === 0 && (
            <div className="text-center py-12 text-gray-400">尚無設備資料</div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 sm:px-4 py-2 border-t border-gray-100 bg-gray-50 text-xs text-gray-600">
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" /> 已核准</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-400 inline-block" /> 待審核</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-200 border-2 border-blue-400 border-dashed inline-block" /> 選取中</div>
        <div className="ml-auto text-gray-400 hidden sm:block">點擊 / 觸碰時間軸可選取時段</div>
      </div>
    </div>
  );
}
