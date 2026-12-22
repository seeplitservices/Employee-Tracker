import React, { useState, useEffect, useCallback } from 'react';
import {
  PlusCircle,
  Calendar,
  Briefcase,
  UserCheck,
  Clock,
  RefreshCw,
  MessageSquare,
  ListTodo,
  Trash2,
  Download,
  CheckCircle2,
  Clock3,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getTodayDateISO,
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
} from '../constants/workCategories';
import { exportWorkByStatus } from '../utils/csvExport';
import StatusBadge from './StatusBadge';
import DailyWorkFormModal from './DailyWorkFormModal';

export default function EmployeeDashboard({ activeView = 'emp-dashboard' }) {
  const { user, callApi } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  // To-Do form state
  const [todoTitle, setTodoTitle] = useState('');
  const [todoPriority, setTodoPriority] = useState('Medium');
  const [todoDueDate, setTodoDueDate] = useState(getTodayDateISO());
  const [todoNotes, setTodoNotes] = useState('');
  const [savingTodo, setSavingTodo] = useState(false);

  const today = getTodayDateISO();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [updRes, todoRes] = await Promise.all([
        callApi('getDailyUpdates', {}),
        callApi('getTodos', {}),
      ]);
      setUpdates(updRes.updates || []);
      setTodos(todoRes.todos || []);
    } catch (err) {
      setError(err.message || 'Failed to load your work data.');
    } finally {
      setLoading(false);
    }
  }, [callApi]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;
    setError('');
    setSavingTodo(true);
    try {
      await callApi('addTodo', {
        taskTitle: todoTitle.trim(),
        priority: todoPriority,
        dueDate: todoDueDate,
        notes: todoNotes.trim(),
        status: 'Pending',
      });
      setTodoTitle('');
      setTodoNotes('');
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to add To-Do item.');
    } finally {
      setSavingTodo(false);
    }
  };

  const handleTodoStatusChange = async (todo, nextStatus) => {
    setError('');
    try {
      await callApi('updateTodo', { todoId: todo.todoId, status: nextStatus });
      setTodos((prev) =>
        prev.map((t) => (t.todoId === todo.todoId ? { ...t, status: nextStatus } : t))
      );
    } catch (err) {
      setError(err.message || 'Failed to update To-Do status.');
    }
  };

  const handleDeleteTodo = async (todoId) => {
    setError('');
    try {
      await callApi('deleteTodo', { todoId });
      setTodos((prev) => prev.filter((t) => t.todoId !== todoId));
    } catch (err) {
      setError(err.message || 'Failed to delete To-Do item.');
    }
  };

  const todaysUpdates = updates.filter((u) => u.submissionDate === today);
  const ongoingUpdates = updates.filter((u) => u.currentStatus === 'In Progress');
  const completedUpdates = updates.filter((u) => u.currentStatus === 'Completed');
  const pendingUpdates = updates.filter((u) => u.currentStatus === 'Pending');

  const filteredHistory = updates.filter((u) => {
    if (dateFilter && u.submissionDate !== dateFilter) return false;
    if (statusFilter !== 'All' && u.currentStatus !== statusFilter) return false;
    return true;
  });

  const renderUpdateCards = (list, emptyMessage) => {
    if (loading) {
      return <div className="text-sm text-slate-500 py-6 text-center">Loading updates...</div>;
    }
    if (list.length === 0) {
      return <div className="text-sm text-slate-500 py-8 text-center">{emptyMessage}</div>;
    }
    return (
      <div className="space-y-4">
        {list.map((item) => (
          <div
            key={item.submissionId}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#0F294A]/10 text-[#0F294A] text-xs font-semibold">
                  {item.workCategory}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {item.submissionDate} • {item.submissionTime}
                </span>
              </div>
              <StatusBadge status={item.currentStatus} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">{item.taskDescription}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
              <div>
                <span className="font-semibold text-slate-900">Completed: </span>
                {item.workCompleted}
              </div>
              {item.workPending && (
                <div>
                  <span className="font-semibold text-slate-900">Pending: </span>
                  {item.workPending}
                </div>
              )}
              {item.tomorrowsPlannedWork && (
                <div>
                  <span className="font-semibold text-slate-900">Tomorrow&apos;s Plan: </span>
                  {item.tomorrowsPlannedWork}
                </div>
              )}
              {item.remarks && (
                <div>
                  <span className="font-semibold text-slate-900">Remarks: </span>
                  {item.remarks}
                </div>
              )}
            </div>
            {item.managementComments && (
              <div className="mt-2 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 whitespace-pre-line">
                <div className="font-semibold flex items-center gap-1 mb-0.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Admin Comments
                </div>
                {item.managementComments}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Employee Header Card & Prominent Submit Button */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
          <div className="flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-[#0F294A] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Employee Name</div>
              <div className="text-sm font-bold text-slate-900">{user?.employeeName}</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Briefcase className="w-4 h-4 text-[#0F294A] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Employee ID</div>
              <div className="text-sm font-bold text-slate-900">{user?.employeeId}</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Briefcase className="w-4 h-4 text-[#0F294A] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Department</div>
              <div className="text-sm font-bold text-slate-900">{user?.department}</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[#0F294A] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Today&apos;s Date</div>
              <div className="text-sm font-bold text-slate-900">{today}</div>
            </div>
          </div>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F294A] hover:bg-[#163A66] text-white font-semibold text-sm shadow-md transition-all shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-5 h-5" />
          Submit Daily Work
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Personal Summary KPIs on My Dashboard */}
      {activeView === 'emp-dashboard' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Completed Work</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{completedUpdates.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Ongoing Work</span>
              <Clock3 className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{ongoingUpdates.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pending Work</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{pendingUpdates.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>My To-Do Items</span>
              <ListTodo className="w-4 h-4 text-[#0F294A]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{todos.length}</div>
          </div>
        </div>
      )}

      {/* Personal Report Downloads Bar */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-history') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#0F294A]">
            Download My Work Reports (Excel CSV):
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportWorkByStatus(updates, 'Completed', user?.employeeId || 'My')}
              disabled={completedUpdates.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Download Completed Work ({completedUpdates.length})
            </button>
            <button
              onClick={() => exportWorkByStatus(updates, 'Ongoing', user?.employeeId || 'My')}
              disabled={ongoingUpdates.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Download Ongoing Work ({ongoingUpdates.length})
            </button>
            <button
              onClick={() => exportWorkByStatus(updates, 'Pending', user?.employeeId || 'My')}
              disabled={pendingUpdates.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Download Pending Work ({pendingUpdates.length})
            </button>
          </div>
        </div>
      )}

      {/* VIEW: My To-Do List */}
      {activeView === 'emp-todos' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0F294A] flex items-center gap-2 mb-4">
              <ListTodo className="w-5 h-5" />
              Add To-Do Item
            </h2>
            <form onSubmit={handleAddTodo} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={todoTitle}
                  onChange={(e) => setTodoTitle(e.target.value)}
                  placeholder="What needs to be done?"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
                <select
                  value={todoPriority}
                  onChange={(e) => setTodoPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
                <input
                  type="date"
                  value={todoDueDate}
                  onChange={(e) => setTodoDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={todoNotes}
                  onChange={(e) => setTodoNotes(e.target.value)}
                  placeholder="Optional details or reminders"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingTodo}
                className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white text-sm font-semibold"
              >
                {savingTodo ? 'Adding...' : 'Add To-Do'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#0F294A]">My To-Do List ({todos.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Task</th>
                    <th className="py-3 px-4 font-semibold">Priority</th>
                    <th className="py-3 px-4 font-semibold">Due Date</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todos.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No To-Do items yet.
                      </td>
                    </tr>
                  ) : (
                    todos.map((t) => (
                      <tr key={t.todoId} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-xs">{t.taskTitle}</div>
                          {t.notes && <div className="text-[11px] text-slate-500 mt-0.5">{t.notes}</div>}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-700">{t.priority}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{t.dueDate || '—'}</td>
                        <td className="py-3 px-4">
                          <select
                            value={t.status}
                            onChange={(e) => handleTodoStatusChange(t, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white font-medium"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s === 'In Progress' ? 'Ongoing (In Progress)' : s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleDeleteTodo(t.todoId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: Today's Daily Work Updates (on My Dashboard & Daily Work Updates) */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-updates') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">
                Today&apos;s Work Updates ({todaysUpdates.length})
              </h2>
              <p className="text-xs text-slate-500">Entries submitted for {today}</p>
            </div>
            <button
              onClick={fetchAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          <div className="p-6">
            {renderUpdateCards(
              todaysUpdates,
              "You haven't submitted any work updates today. Click 'Submit Daily Work' to add one."
            )}
          </div>
        </section>
      )}

      {/* VIEW: Ongoing Work */}
      {activeView === 'emp-ongoing' && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0F294A]">
              My Ongoing Work ({ongoingUpdates.length})
            </h2>
          </div>
          <div className="p-6">
            {renderUpdateCards(ongoingUpdates, 'No ongoing work items found.')}
          </div>
        </section>
      )}

      {/* VIEW: Completed Work */}
      {activeView === 'emp-completed' && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0F294A]">
              My Completed Work ({completedUpdates.length})
            </h2>
          </div>
          <div className="p-6">
            {renderUpdateCards(completedUpdates, 'No completed work items found.')}
          </div>
        </section>
      )}

      {/* VIEW: Pending Work */}
      {activeView === 'emp-pending' && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0F294A]">
              My Pending Work ({pendingUpdates.length})
            </h2>
          </div>
          <div className="p-6">
            {renderUpdateCards(pendingUpdates, 'No pending work items found.')}
          </div>
        </section>
      )}

      {/* VIEW: My Work History (also shown below on emp-dashboard) */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-history') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">My Work History ({filteredHistory.length})</h2>
              <p className="text-xs text-slate-500">Your personal daily work submissions</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="All">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'In Progress' ? 'Ongoing (In Progress)' : s}
                  </option>
                ))}
              </select>
              {(dateFilter || statusFilter !== 'All') && (
                <button
                  onClick={() => {
                    setDateFilter('');
                    setStatusFilter('All');
                  }}
                  className="text-xs text-[#0F294A] font-semibold px-2 py-1 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Task &amp; Work Completed</th>
                  <th className="py-3 px-4 font-semibold">Pending / Tomorrow</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      No work entries found.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item.submissionId} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700">
                        <div>{item.submissionDate}</div>
                        <div className="text-slate-400">{item.submissionTime}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                          {item.workCategory}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 text-xs">{item.taskDescription}</div>
                        <div className="text-xs text-slate-600 mt-1">{item.workCompleted}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs text-xs text-slate-600">
                        {item.workPending && (
                          <div>
                            <span className="font-medium text-slate-800">Pending:</span> {item.workPending}
                          </div>
                        )}
                        {item.tomorrowsPlannedWork && (
                          <div className="mt-1">
                            <span className="font-medium text-slate-800">Next:</span> {item.tomorrowsPlannedWork}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={item.currentStatus} />
                      </td>
                      <td className="py-3.5 px-4 max-w-xs text-xs text-blue-900 whitespace-pre-line">
                        {item.managementComments || <span className="text-slate-400">—</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <DailyWorkFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmitted={fetchAll}
      />
    </div>
  );
}
