import { useState, useEffect } from 'react';
import api from '../api/client';

const STATUS_MAP = {
  PENDING:   { label: '待審核', color: 'bg-orange-100 text-orange-700' },
  APPROVED:  { label: '已核准', color: 'bg-green-100 text-green-700' },
  REJECTED:  { label: '已拒絕', color: 'bg-red-100 text-red-700' },
  CANCELLED: { label: '已取消', color: 'bg-gray-100 text-gray-600' },
  COMPLETED: { label: '已完成', color: 'bg-blue-100 text-blue-700' },
};

const STATUS_BAR = {
  APPROVED:  '#f87171',
  PENDING:   '#fb923c',
  COMPLETED: '#60a5fa',
  default:   '#d1d5db',
};

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/bookings');
      setBookings(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCancel(id) {
    if (!confirm('確定要取消此預約？')) return;
    try {
      await api.put(`/bookings/${id}/cancel`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || '取消失敗');
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">載入中...</div>;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-5">我的預約紀錄</h2>

      {bookings.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-xl border border-gray-200">
          <div className="text-4xl mb-3">📋</div>
          <p>目前沒有預約紀錄</p>
        </div>
      ) : (
        <div className="space-y-2 sm:space-y-3">
          {bookings.map(b => {
            const s = STATUS_MAP[b.status] || { label: b.status, color: 'bg-gray-100 text-gray-600' };
            const canCancel = ['PENDING', 'APPROVED'].includes(b.status);
            const barColor = STATUS_BAR[b.status] || STATUS_BAR.default;
            return (
              <div key={b.booking_id} className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 flex items-start gap-3">
                {/* Status bar */}
                <div className="w-1 self-stretch rounded-full shrink-0 mt-0.5" style={{ background: barColor }} />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-800 text-sm sm:text-base truncate">{b.resource_name}</span>
                    <span className="text-xs text-gray-400 shrink-0">{b.resource_type}</span>
                  </div>
                  <div className="text-xs sm:text-sm text-gray-500">
                    {b.booking_date}　{b.start_time} ~ {b.end_time}
                  </div>
                </div>

                {/* Badge + action — stack vertically on xs */}
                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-3 shrink-0">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${s.color}`}>
                    {s.label}
                  </span>
                  {canCancel && (
                    <button
                      onClick={() => handleCancel(b.booking_id)}
                      className="text-xs text-red-500 hover:text-red-700 border border-red-200 hover:border-red-400 px-2 py-1 rounded-lg transition-colors whitespace-nowrap"
                    >
                      取消
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
