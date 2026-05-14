import { useState, useEffect } from 'react';
import api from '../api/client';

function timeOptions() {
  const opts = [];
  for (let h = 6; h <= 22; h++) {
    for (let m = 0; m < 60; m += 30) {
      if (h === 22 && m > 0) break;
      opts.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return opts;
}

const TIME_OPTS = timeOptions();

export default function BookingModal({ initial, resources, onClose, onSuccess }) {
  const [form, setForm] = useState({
    resource_id: initial?.resourceId || '',
    booking_date: initial?.date || new Date().toISOString().slice(0, 10),
    start_time: initial?.startTime || '08:00',
    end_time: initial?.endTime || '09:00',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initial) {
      setForm(f => ({
        ...f,
        resource_id: initial.resourceId || f.resource_id,
        start_time: initial.startTime || f.start_time,
        end_time: initial.endTime || f.end_time,
      }));
    }
  }, [initial]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/bookings', form);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || '預約提交失敗');
    } finally {
      setLoading(false);
    }
  }

  const resource = resources.find(r => r.resource_id === form.resource_id);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50">
      {/* Mobile: bottom sheet; Desktop: centered modal */}
      <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl p-5 sm:p-6 sm:mx-4 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-800">新增預約</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 text-xl leading-none transition-colors"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">設備</label>
            <select
              value={form.resource_id}
              onChange={e => setForm(f => ({ ...f, resource_id: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
              required
            >
              <option value="">請選擇設備</option>
              {resources.map(r => (
                <option key={r.resource_id} value={r.resource_id}>
                  {r.resource_name}（{r.resource_type}）
                </option>
              ))}
            </select>
          </div>

          {resource && (
            <div className="text-xs text-gray-500 bg-blue-50 rounded-lg px-3 py-2 leading-relaxed">
              可借時間：{resource.available_from} ~ {resource.available_to}
              <br className="sm:hidden" />
              <span className="hidden sm:inline">　｜　</span>
              每日上限：{resource.max_hours_per_day} 小時
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">預約日期</label>
            <input
              type="date"
              value={form.booking_date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={e => setForm(f => ({ ...f, booking_date: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">開始時間</label>
              <select
                value={form.start_time}
                onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                required
              >
                {TIME_OPTS.slice(0, -1).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">結束時間</label>
              <select
                value={form.end_time}
                onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                required
              >
                {TIME_OPTS.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-1 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
            >
              {loading ? '提交中...' : '提交預約'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
