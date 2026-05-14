import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_MAP = {
  PENDING:   { label: '待審核', color: 'bg-orange-100 text-orange-700' },
  APPROVED:  { label: '已核准', color: 'bg-green-100 text-green-700' },
  REJECTED:  { label: '已拒絕', color: 'bg-red-100 text-red-700' },
  CANCELLED: { label: '已取消', color: 'bg-gray-100 text-gray-600' },
  COMPLETED: { label: '已完成', color: 'bg-blue-100 text-blue-700' },
};

/* ── Shared modal shell: bottom-sheet on mobile, centered on desktop ── */
function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50">
      <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl p-5 sm:p-6 sm:mx-4 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 text-xl leading-none transition-colors"
          >
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── Resource Form ── */
function ResourceForm({ onClose, onSuccess, initial }) {
  const [form, setForm] = useState({
    resource_name: initial?.resource_name || '',
    resource_type: initial?.resource_type || '筆電',
    max_hours_per_day: initial?.max_hours_per_day || 4,
    available_from: initial?.available_from || '06:00',
    available_to: initial?.available_to || '22:00',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      if (initial) await api.put(`/resources/${initial.resource_id}`, form);
      else await api.post('/resources', form);
      onSuccess(); onClose();
    } catch (err) {
      setError(err.response?.data?.error || '操作失敗');
    } finally { setLoading(false); }
  }

  return (
    <ModalShell title={initial ? '編輯設備' : '新增設備'} onClose={onClose}>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">設備名稱</label>
          <input type="text" required value={form.resource_name}
            onChange={e => setForm(f => ({ ...f, resource_name: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="例：iPad Pro" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">設備類型</label>
          <select value={form.resource_type} onChange={e => setForm(f => ({ ...f, resource_type: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white">
            {['筆電', '平板', '電視', '遊戲機', '其他'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">每日借用上限（小時）</label>
          <input type="number" min="1" max="16" value={form.max_hours_per_day}
            onChange={e => setForm(f => ({ ...f, max_hours_per_day: +e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">可借開始</label>
            <input type="time" value={form.available_from}
              onChange={e => setForm(f => ({ ...f, available_from: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">可借結束</label>
            <input type="time" value={form.available_to}
              onChange={e => setForm(f => ({ ...f, available_to: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 text-sm font-medium">取消</button>
          <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2.5 rounded-lg text-sm">
            {loading ? '儲存中...' : '儲存'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ── User Form ── */
function UserForm({ onClose, onSuccess, initial }) {
  const isEdit = !!initial;
  const [form, setForm] = useState({ username: initial?.username || '', password: '', role: initial?.role || 'MEMBER' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault(); setError('');
    if (!isEdit && !form.password) { setError('請輸入密碼'); return; }
    setLoading(true);
    try {
      const payload = { username: form.username, role: form.role };
      if (form.password) payload.password = form.password;
      if (isEdit) await api.put(`/auth/users/${initial.user_id}`, payload);
      else await api.post('/auth/register', { ...payload, password: form.password });
      onSuccess(); onClose();
    } catch (err) {
      setError(err.response?.data?.error || '操作失敗');
    } finally { setLoading(false); }
  }

  return (
    <ModalShell title={isEdit ? '編輯成員' : '新增成員'} onClose={onClose}>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">帳號</label>
          <input type="text" required value={form.username}
            onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="請輸入帳號" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            密碼{isEdit && <span className="text-gray-400 font-normal ml-1">（留空表示不修改）</span>}
          </label>
          <input type="password" value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder={isEdit ? '不修改請留空' : '請輸入密碼'} required={!isEdit} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">角色</label>
          <div className="flex gap-4">
            {[{ value: 'MEMBER', label: '一般成員' }, { value: 'ADMIN', label: '管理者' }].map(opt => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="role" value={opt.value} checked={form.role === opt.value}
                  onChange={() => setForm(f => ({ ...f, role: opt.value }))} className="accent-indigo-600 w-4 h-4" />
                <span className="text-sm text-gray-700">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 text-sm font-medium">取消</button>
          <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2.5 rounded-lg text-sm">
            {loading ? '儲存中...' : '儲存'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ── Main Admin Page ── */
export default function Admin() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [resources, setResources] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showResForm, setShowResForm] = useState(false);
  const [editRes, setEditRes] = useState(null);
  const [filterStatus, setFilterStatus] = useState('PENDING');
  const [showUserForm, setShowUserForm] = useState(false);
  const [editUser, setEditUser] = useState(null);

  async function loadBookings() {
    const params = filterStatus ? `?status=${filterStatus}` : '';
    const res = await api.get(`/bookings${params}`);
    setBookings(res.data);
  }
  async function loadResources() { const res = await api.get('/resources/all'); setResources(res.data); }
  async function loadUsers() { const res = await api.get('/auth/users'); setUsers(res.data); }
  async function loadAll() {
    setLoading(true);
    try { await Promise.all([loadBookings(), loadResources(), loadUsers()]); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadAll(); }, [filterStatus]);

  async function handleApprove(id) {
    try { await api.put(`/bookings/${id}/approve`); loadBookings(); }
    catch (err) { alert(err.response?.data?.error || '核准失敗'); }
  }
  async function handleReject(id) {
    if (!confirm('確定拒絕此預約？')) return;
    try { await api.put(`/bookings/${id}/reject`); loadBookings(); }
    catch (err) { alert(err.response?.data?.error || '拒絕失敗'); }
  }
  async function handleDisableResource(id) {
    if (!confirm('確定停用此設備？')) return;
    try { await api.delete(`/resources/${id}`); loadResources(); }
    catch { alert('操作失敗'); }
  }
  async function handleEnableResource(id) {
    try { await api.put(`/resources/${id}`, { is_active: 1 }); loadResources(); }
    catch { alert('操作失敗'); }
  }
  async function handleDeleteUser(u) {
    if (!confirm(`確定要刪除成員「${u.username}」？此操作無法復原。`)) return;
    try { await api.delete(`/auth/users/${u.user_id}`); loadUsers(); }
    catch (err) { alert(err.response?.data?.error || '刪除失敗'); }
  }

  const pendingCount = bookings.filter(b => b.status === 'PENDING').length;
  const TABS = [
    { key: 'bookings',  label: `預約審核${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
    { key: 'resources', label: '設備管理' },
    { key: 'users',     label: '成員管理' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-5">管理後台</h2>

      {/* Tabs — scrollable on mobile */}
      <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0 mb-4 sm:mb-5">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-max sm:w-fit min-w-full sm:min-w-0">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${tab === t.key ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">載入中...</div>
      ) : (
        <>
          {/* ── Bookings Tab ── */}
          {tab === 'bookings' && (
            <div>
              {/* Status filter — scrollable on mobile */}
              <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0 mb-4">
                <div className="flex gap-2 w-max sm:w-auto">
                  {['', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'].map(s => (
                    <button key={s} onClick={() => setFilterStatus(s)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${filterStatus === s ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
                      {s ? STATUS_MAP[s]?.label : '全部'}
                    </button>
                  ))}
                </div>
              </div>

              {bookings.length === 0 ? (
                <div className="text-center py-12 text-gray-400 bg-white rounded-xl border border-gray-200">無預約紀錄</div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden sm:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>{['申請人', '設備', '日期', '時段', '狀態', '操作'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {bookings.map(b => {
                          const s = STATUS_MAP[b.status] || { label: b.status, color: 'bg-gray-100 text-gray-600' };
                          return (
                            <tr key={b.booking_id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium text-gray-800">{b.username}</td>
                              <td className="px-4 py-3 text-gray-600">{b.resource_name}</td>
                              <td className="px-4 py-3 text-gray-600">{b.booking_date}</td>
                              <td className="px-4 py-3 text-gray-600">{b.start_time}~{b.end_time}</td>
                              <td className="px-4 py-3"><span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span></td>
                              <td className="px-4 py-3">
                                {b.status === 'PENDING' && (
                                  <div className="flex gap-2">
                                    <button onClick={() => handleApprove(b.booking_id)} className="text-xs bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded-lg">核准</button>
                                    <button onClick={() => handleReject(b.booking_id)} className="text-xs bg-red-500 hover:bg-red-600 text-white px-2.5 py-1 rounded-lg">拒絕</button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="sm:hidden space-y-2">
                    {bookings.map(b => {
                      const s = STATUS_MAP[b.status] || { label: b.status, color: 'bg-gray-100 text-gray-600' };
                      return (
                        <div key={b.booking_id} className="bg-white rounded-xl border border-gray-200 p-4">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div>
                              <span className="font-semibold text-gray-800 text-sm">{b.resource_name}</span>
                              <span className="text-xs text-gray-400 ml-2">{b.username}</span>
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${s.color}`}>{s.label}</span>
                          </div>
                          <div className="text-xs text-gray-500 mb-3">
                            {b.booking_date}　{b.start_time} ~ {b.end_time}
                          </div>
                          {b.status === 'PENDING' && (
                            <div className="flex gap-2">
                              <button onClick={() => handleApprove(b.booking_id)} className="flex-1 text-sm bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium">核准</button>
                              <button onClick={() => handleReject(b.booking_id)} className="flex-1 text-sm bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-medium">拒絕</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Resources Tab ── */}
          {tab === 'resources' && (
            <div>
              <div className="flex justify-end mb-4">
                <button onClick={() => { setEditRes(null); setShowResForm(true); }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                  + 新增設備
                </button>
              </div>

              {/* Desktop table */}
              <div className="hidden sm:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>{['設備名稱', '類型', '每日上限', '可借時間', '狀態', '操作'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {resources.map(r => (
                      <tr key={r.resource_id} className={`hover:bg-gray-50 ${!r.is_active ? 'opacity-50' : ''}`}>
                        <td className="px-4 py-3 font-medium text-gray-800">{r.resource_name}</td>
                        <td className="px-4 py-3 text-gray-600">{r.resource_type}</td>
                        <td className="px-4 py-3 text-gray-600">{r.max_hours_per_day} 小時</td>
                        <td className="px-4 py-3 text-gray-600">{r.available_from} ~ {r.available_to}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {r.is_active ? '啟用' : '停用'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button onClick={() => { setEditRes(r); setShowResForm(true); }} className="text-xs border border-gray-300 text-gray-600 hover:bg-gray-50 px-2.5 py-1 rounded-lg">編輯</button>
                            {r.is_active
                              ? <button onClick={() => handleDisableResource(r.resource_id)} className="text-xs border border-red-200 text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg">停用</button>
                              : <button onClick={() => handleEnableResource(r.resource_id)} className="text-xs border border-green-200 text-green-600 hover:bg-green-50 px-2.5 py-1 rounded-lg">啟用</button>
                            }
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="sm:hidden space-y-2">
                {resources.map(r => (
                  <div key={r.resource_id} className={`bg-white rounded-xl border border-gray-200 p-4 ${!r.is_active ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <span className="font-semibold text-gray-800 text-sm">{r.resource_name}</span>
                        <span className="text-xs text-gray-400 ml-2">{r.resource_type}</span>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {r.is_active ? '啟用' : '停用'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mb-3">
                      每日上限 {r.max_hours_per_day} 小時　|　{r.available_from} ~ {r.available_to}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditRes(r); setShowResForm(true); }} className="flex-1 text-sm border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50">編輯</button>
                      {r.is_active
                        ? <button onClick={() => handleDisableResource(r.resource_id)} className="flex-1 text-sm border border-red-200 text-red-600 py-2 rounded-lg hover:bg-red-50">停用</button>
                        : <button onClick={() => handleEnableResource(r.resource_id)} className="flex-1 text-sm border border-green-200 text-green-600 py-2 rounded-lg hover:bg-green-50">啟用</button>
                      }
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Users Tab ── */}
          {tab === 'users' && (
            <div>
              <div className="flex justify-end mb-4">
                <button onClick={() => { setEditUser(null); setShowUserForm(true); }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                  + 新增成員
                </button>
              </div>

              {/* Desktop table */}
              <div className="hidden sm:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>{['帳號', '角色', '建立時間', '操作'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map(u => {
                      const isSelf = u.user_id === currentUser?.userId;
                      return (
                        <tr key={u.user_id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-800">
                            {u.username}{isSelf && <span className="ml-2 text-xs text-indigo-500 font-normal">（我）</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${u.role === 'ADMIN' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                              {u.role === 'ADMIN' ? '管理者' : '成員'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500">{u.created_at?.slice(0, 10)}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button onClick={() => { setEditUser(u); setShowUserForm(true); }} className="text-xs border border-gray-300 text-gray-600 hover:bg-gray-50 px-2.5 py-1 rounded-lg">編輯</button>
                              {!isSelf && <button onClick={() => handleDeleteUser(u)} className="text-xs border border-red-200 text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg">刪除</button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="sm:hidden space-y-2">
                {users.map(u => {
                  const isSelf = u.user_id === currentUser?.userId;
                  return (
                    <div key={u.user_id} className="bg-white rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-gray-800 text-sm truncate">{u.username}</span>
                          {isSelf && <span className="text-xs text-indigo-500 shrink-0">（我）</span>}
                        </div>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${u.role === 'ADMIN' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                          {u.role === 'ADMIN' ? '管理者' : '成員'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mb-3">建立於 {u.created_at?.slice(0, 10)}</div>
                      <div className="flex gap-2">
                        <button onClick={() => { setEditUser(u); setShowUserForm(true); }} className="flex-1 text-sm border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50">編輯</button>
                        {!isSelf && (
                          <button onClick={() => handleDeleteUser(u)} className="flex-1 text-sm border border-red-200 text-red-600 py-2 rounded-lg hover:bg-red-50">刪除</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {showResForm && (
        <ResourceForm initial={editRes}
          onClose={() => { setShowResForm(false); setEditRes(null); }}
          onSuccess={loadResources} />
      )}
      {showUserForm && (
        <UserForm initial={editUser}
          onClose={() => { setShowUserForm(false); setEditUser(null); }}
          onSuccess={loadUsers} />
      )}
    </div>
  );
}
