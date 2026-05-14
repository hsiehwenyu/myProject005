import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import GanttChart from '../components/GanttChart';
import BookingModal from '../components/BookingModal';
import dayjs from 'dayjs';

export default function Dashboard() {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [data, setData] = useState({ resources: [], bookings: [] });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [modalInitial, setModalInitial] = useState(null);

  const loadTimeline = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/bookings/timeline?date=${date}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { loadTimeline(); }, [loadTimeline]);

  function handleSlotClick(resourceId, startTime, endTime, resource) {
    setSelectedSlot({ resourceId, startTime, endTime });
    setModalInitial({ resourceId, startTime, endTime, date });
    setShowModal(true);
  }

  function handleDateChange(delta) {
    setDate(dayjs(date).add(delta, 'day').format('YYYY-MM-DD'));
    setSelectedSlot(null);
  }

  const isToday = date === dayjs().format('YYYY-MM-DD');
  const dateLabel = dayjs(date).format('YYYY年M月D日');
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][dayjs(date).day()];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Date navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-5">
        {/* Left: prev / date label / next */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDateChange(-1)}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors text-gray-600 text-lg leading-none"
          >
            &#8249;
          </button>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-base sm:text-lg font-bold text-gray-800">{dateLabel}（{weekday}）</h2>
            {isToday && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">今天</span>}
          </div>
          <button
            onClick={() => handleDateChange(1)}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors text-gray-600 text-lg leading-none"
          >
            &#8250;
          </button>
        </div>

        {/* Right: date picker + add button */}
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={e => { setDate(e.target.value); setSelectedSlot(null); }}
            className="flex-1 sm:flex-none border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            onClick={() => { setShowModal(true); setModalInitial({ date }); }}
            className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          >
            + 新增預約
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-3xl mb-2">⏳</div>
          <p>載入中...</p>
        </div>
      ) : (
        <GanttChart
          resources={data.resources}
          bookings={data.bookings}
          onSlotClick={handleSlotClick}
          selectedSlot={selectedSlot}
        />
      )}

      {showModal && (
        <BookingModal
          initial={modalInitial}
          resources={data.resources}
          onClose={() => { setShowModal(false); setSelectedSlot(null); setModalInitial(null); }}
          onSuccess={loadTimeline}
        />
      )}
    </div>
  );
}
