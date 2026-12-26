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
  Play,
  Square,
  PenLine,
  BellRing,
  X,
  FileText,
  ArrowRightCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getTodayDateISO,
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  getCategoriesForDepartment,
  formatTime12h,
} from '../constants/workCategories';
import { exportWorkByStatus } from '../utils/csvExport';
import { exportWorkByStatusPDF } from '../utils/pdfExport';
import StatusBadge from './StatusBadge';
import DailyWorkFormModal from './DailyWorkFormModal';

export default function EmployeeDashboard({ activeView = 'emp-dashboard' }) {
  const { user, callApi } = useAuth();
  const categories = getCategoriesForDepartment(user?.department);

  const [updates, setUpdates] = useState([]);
  const [todos, setTodos] = useState([]);
  const [activities, setActivities] = useState([]);
  const [momReminders, setMomReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [sourceViewer, setSourceViewer] = useState(null);
  const [editingWork, setEditingWork] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  // MOM Popup state
  const [momPopupOpen, setMomPopupOpen] = useState(false);
  const [momPopupDismissed, setMomPopupDismissed] = useState(false);

  // New Activity Form state
  const [actFormOpen, setActFormOpen] = useState(false);
  const [actTitle, setActTitle] = useState('');
  const [actDesc, setActDesc] = useState('');
  const [actCategory, setActCategory] = useState(categories[0]);
  const [savingAct, setSavingAct] = useState(false);

  // Update Work modal state
  const [updateTarget, setUpdateTarget] = useState(null);
  const [progressText, setProgressText] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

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
      const res = await callApi('getDashboardBundle', {});
      const b = res.bundle || {};
      setUpdates(b.updates || []);
      setTodos(b.todos || []);
      setActivities(b.activities || []);
      const rems = b.momReminders || [];
      setMomReminders(rems);

      // Show popup automatically if there are unacknowledged, approaching, or overdue reminders
      const hasAlert = rems.some(
        (r) =>
          r.taskStatus !== 'Completed' &&
          (r.acknowledgementStatus !== 'Acknowledged' || r.isOverdue || r.isApproaching)
      );
      if (hasAlert && !momPopupDismissed) {
        setMomPopupOpen(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to load your work data.');
    } finally {
      setLoading(false);
    }
  }, [callApi, momPopupDismissed]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleCreateActivity = async (startImmediately) => {
    if (!actTitle.trim() || !actDesc.trim()) {
      setError('Work Title and Work Description are required.');
      return;
    }
    setError('');
    setSavingAct(true);
    try {
      await callApi('createActivity', {
        workTitle: actTitle.trim(),
        workDescription: actDesc.trim(),
        workCategory: actCategory,
        startImmediately,
      });
      setActTitle('');
      setActDesc('');
      setActFormOpen(false);
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to create activity.');
    } finally {
      setSavingAct(false);
    }
  };

  const handleStartActivity = async (activityId) => {
    setError('');
    try {
      await callApi('startActivity', { activityId });
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to start activity.');
    }
  };

  const handleEndActivity = async (activityId) => {
    setError('');
    try {
      await callApi('endActivity', { activityId });
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to end activity.');
    }
  };

  const handleUpdateActivityProgress = async (e) => {
    e.preventDefault();
    if (!updateTarget || !progressText.trim()) return;
    setError('');
    setSavingProgress(true);
    try {
      await callApi('updateActivityProgress', {
        activityId: updateTarget.activityId,
        progressDescription: progressText.trim(),
      });
      setProgressText('');
      setUpdateTarget(null);
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to update activity progress.');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleMomAction = async (reminderId, acknowledgementStatus, taskStatus) => {
    setError('');
    try {
      await callApi('acknowledgeMomReminder', {
        reminderId,
        acknowledgementStatus,
        taskStatus,
      });
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to update MOM reminder.');
    }
  };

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

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const findLinkedTodo = (mainId, followUpId = '') => {
    return todos.find(
      (t) =>
        String(t.sourceMainId || '') === String(mainId || '') &&
        String(t.sourceFollowUpId || '') === String(followUpId || '')
    );
  };

  const handlePushToTodo = async (payload) => {
    setError('');
    try {
      const res = await callApi('pushToTodo', payload);
      if (res.todo) {
        setTodos((prev) => {
          const exists = prev.some((t) => t.todoId === res.todo.todoId);
          return exists
            ? prev.map((t) => (t.todoId === res.todo.todoId ? res.todo : t))
            : [res.todo, ...prev];
        });
      }
      showToast(res.updated ? 'Updated existing To-Do item.' : 'Pushed to My To-Do List.');
    } catch (err) {
      setError(err.message || 'Failed to push to To-Do List.');
    }
  };

  const handleTodoStatusChange = async (todo, nextStatus) => {
    setError('');
    let confirmSourceCompletion = false;
    if (nextStatus === 'Completed' && todo.sourceMainId) {
      confirmSourceCompletion = window.confirm(
        `Mark linked source work "${todo.sourceTitle || todo.taskTitle}" as Completed too?`
      );
    }
    try {
      await callApi('updateTodo', {
        todoId: todo.todoId,
        status: nextStatus,
        confirmSourceCompletion,
      });
      setTodos((prev) =>
        prev.map((t) => (t.todoId === todo.todoId ? { ...t, status: nextStatus } : t))
      );
      if (confirmSourceCompletion) {
        await fetchAll();
      }
    } catch (err) {
      setError(err.message || 'Failed to update To-Do status.');
    }
  };

  const handleTodoFieldChange = async (todoId, field, value) => {
    setError('');
    try {
      await callApi('updateTodo', { todoId, [field]: value });
      setTodos((prev) =>
        prev.map((t) => (t.todoId === todoId ? { ...t, [field]: value } : t))
      );
    } catch (err) {
      setError(err.message || 'Failed to update To-Do item.');
    }
  };

  const handleOpenSourceWork = (todo) => {
    const act = activities.find((a) => a.activityId === todo.sourceMainId);
    if (act) {
      setSourceViewer({ type: 'activity', item: act, followUpId: todo.sourceFollowUpId });
      return;
    }
    const upd = updates.find((u) => u.submissionId === todo.sourceMainId);
    if (upd) {
      setSourceViewer({ type: 'update', item: upd, followUpId: todo.sourceFollowUpId });
      return;
    }
    setError('Original source work record was not found (it may have been deleted).');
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

  const handleDeleteActivity = async (activityId) => {
    if (!window.confirm('Delete this work activity and its timeline?')) return;
    setError('');
    try {
      await callApi('deleteActivity', { activityId });
      setActivities((prev) => prev.filter((a) => a.activityId !== activityId));
    } catch (err) {
      setError(err.message || 'Failed to delete activity.');
    }
  };

  const handleDeleteUpdate = async (submissionId) => {
    if (!window.confirm('Delete this daily work entry?')) return;
    setError('');
    try {
      await callApi('deleteDailyUpdate', { submissionId });
      setUpdates((prev) => prev.filter((u) => u.submissionId !== submissionId));
    } catch (err) {
      setError(err.message || 'Failed to delete work entry.');
    }
  };

  const activeMomReminders = momReminders.filter(
    (r) => r.taskStatus !== 'Completed' || r.acknowledgementStatus !== 'Acknowledged'
  );

  const todaysUpdates = updates.filter((u) => u.submissionDate === today);
  const ongoingUpdates = updates.filter((u) => u.currentStatus === 'In Progress');
  const completedUpdates = updates.filter((u) => u.currentStatus === 'Completed');
  const pendingUpdates = updates.filter((u) => u.currentStatus === 'Pending');

  const ongoingActivities = activities.filter((a) => a.workStatus === 'In Progress');
  const completedActivities = activities.filter((a) => a.workStatus === 'Completed');
  const pendingActivities = activities.filter((a) => a.workStatus === 'Pending');

  const filteredHistory = updates.filter((u) => {
    if (dateFilter && u.submissionDate !== dateFilter) return false;
    if (statusFilter !== 'All' && u.currentStatus !== statusFilter) return false;
    return true;
  });

  const renderActivityCards = (list, emptyMsg) => {
    if (loading) {
      return <div className="text-sm text-slate-500 py-6 text-center">Loading activities...</div>;
    }
    if (list.length === 0) {
      return <div className="text-sm text-slate-500 py-6 text-center">{emptyMsg}</div>;
    }
    return (
      <div className="space-y-4">
        {list.map((act) => (
          <div
            key={act.activityId}
            className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#0F294A]/10 text-[#0F294A] text-xs font-semibold">
                  {act.workCategory}
                </span>
                <span className="text-xs font-mono text-slate-500">{act.activityId}</span>
                <StatusBadge status={act.workStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {act.workStatus === 'Pending' && !act.startTime && (
                  <button
                    onClick={() => handleStartActivity(act.activityId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Work
                  </button>
                )}
                {act.workStatus !== 'Completed' && (
                  <button
                    onClick={() => {
                      setUpdateTarget(act);
                      setProgressText('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#163A66] text-white text-xs font-semibold"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    Update Work
                  </button>
                )}
                {act.workStatus === 'In Progress' && (
                  <button
                    onClick={() => handleEndActivity(act.activityId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                  >
                    <Square className="w-3.5 h-3.5" />
                    End Work
                  </button>
                )}
                <button
                  onClick={() =>
                    handlePushToTodo({
                      sourceType: 'MainWork',
                      sourceMainId: act.activityId,
                      sourceFollowUpId: '',
                      sourceTitle: act.workTitle,
                      taskTitle: act.workTitle,
                      category: act.workCategory,
                      notes: act.workDescription,
                      dueDate: act.endDate || act.startDate || today,
                    })
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                    findLinkedTodo(act.activityId)
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  <ArrowRightCircle className="w-3.5 h-3.5" />
                  {findLinkedTodo(act.activityId) ? 'Update To-Do' : 'Push to To-Do'}
                </button>
                <button
                  onClick={() => handleDeleteActivity(act.activityId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                  title="Delete Activity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">{act.workTitle}</h3>
              <p className="text-xs text-slate-600 mt-0.5">{act.workDescription}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-white border border-slate-200 text-xs">
              <div>
                <div className="text-slate-400">Started</div>
                <div className="font-semibold text-slate-800">
                  {act.startDate ? `${act.startDate} ${formatTime12h(act.startTime)}` : 'Not started'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Last Updated</div>
                <div className="font-semibold text-slate-800">
                  {act.lastUpdatedDate
                    ? `${act.lastUpdatedDate} ${formatTime12h(act.lastUpdatedTime)}`
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Ended</div>
                <div className="font-semibold text-slate-800">
                  {act.endDate ? `${act.endDate} ${formatTime12h(act.endTime)}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Total Duration</div>
                <div className="font-bold text-[#0F294A]">
                  {act.totalDuration || (act.workStatus === 'In Progress' ? 'Running...' : '—')}
                </div>
              </div>
            </div>

            {/* Timestamped Progress History */}
            {act.progressHistory && act.progressHistory.length > 0 && (
              <div className="pt-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Activity Timeline
                </div>
                <div className="space-y-1.5 border-l-2 border-[#0F294A]/25 pl-3">
                  {act.progressHistory.map((p) => {
                    const linkedFollowUp = findLinkedTodo(act.activityId, p.progressId);
                    return (
                      <div key={p.progressId} className="text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#0F294A]">
                            {p.updateDate} {formatTime12h(p.updateTime)}
                          </span>
                          <span className="text-slate-700">{p.progressDescription}</span>
                        </div>
                        <button
                          onClick={() =>
                            handlePushToTodo({
                              sourceType: 'FollowUp',
                              sourceMainId: act.activityId,
                              sourceFollowUpId: p.progressId,
                              sourceTitle: act.workTitle,
                              taskTitle: p.progressDescription,
                              category: act.workCategory,
                              notes: `Follow-up from ${act.workTitle}`,
                              dueDate: p.updateDate || today,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            linkedFollowUp
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                          }`}
                        >
                          <ArrowRightCircle className="w-3 h-3" />
                          {linkedFollowUp ? 'Update To-Do' : 'Push to To-Do'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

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
                  {item.submissionDate} • {formatTime12h(item.submissionTime)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.currentStatus} />
                <button
                  onClick={() => {
                    setEditingWork(item);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold"
                  title="Edit / Update Status"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  {item.currentStatus === 'Completed' ? 'Edit' : 'Update Status'}
                </button>
                <button
                  onClick={() =>
                    handlePushToTodo({
                      sourceType: 'MainWork',
                      sourceMainId: item.submissionId,
                      sourceFollowUpId: '',
                      sourceTitle: item.taskDescription,
                      taskTitle: item.taskDescription,
                      category: item.workCategory,
                      notes: item.workPending || item.workCompleted,
                      dueDate: item.submissionDate || today,
                    })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-semibold ${
                    findLinkedTodo(item.submissionId)
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  <ArrowRightCircle className="w-3.5 h-3.5" />
                  {findLinkedTodo(item.submissionId) ? 'Update To-Do' : 'Push to To-Do'}
                </button>
                <button
                  onClick={() => handleDeleteUpdate(item.submissionId)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                  title="Delete Entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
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
            {item.updateHistory && item.updateHistory.length > 0 && (
              <div className="pt-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Updates Timeline ({item.updateHistory.length})
                </div>
                <div className="space-y-1 border-l-2 border-[#0F294A]/25 pl-3">
                  {item.updateHistory.map((h) => (
                    <div key={h.progressId} className="text-xs flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#0F294A]">
                        {h.updateDate} {formatTime12h(h.updateTime)}
                      </span>
                      <span className="text-slate-700">{h.progressDescription}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
      {/* Employee Header Card & Action Buttons */}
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

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => setActFormOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Add / Start Activity
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163A66] text-white font-semibold text-sm shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Submit Daily Work
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Active MOM Reminders Banner (visible until acknowledged & completed) */}
      {activeView === 'emp-dashboard' && activeMomReminders.length > 0 && (
        <section className="bg-amber-50/80 rounded-2xl border border-amber-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-700" />
              MOM Action Point Reminders ({activeMomReminders.length})
            </h2>
          </div>
          <div className="space-y-3">
            {activeMomReminders.map((rem) => (
              <div
                key={rem.reminderId}
                className={`p-4 rounded-xl border bg-white space-y-2 ${
                  rem.isOverdue
                    ? 'border-rose-300 ring-1 ring-rose-200'
                    : rem.isApproaching
                    ? 'border-amber-300'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-[#0F294A]">
                      {rem.momId}
                    </span>
                    {rem.isOverdue && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                        OVERDUE
                      </span>
                    )}
                    {!rem.isOverdue && rem.isApproaching && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        DEADLINE APPROACHING
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                      Ack: {rem.acknowledgementStatus}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Target Date: {rem.targetDate || '—'}
                  </span>
                </div>

                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">MOM Discussion:</span>{' '}
                  {rem.discussionPoint}
                </div>
                <div className="text-sm font-bold text-slate-900">{rem.actionPoint}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-500">
                    Assigned By: <span className="font-semibold text-slate-700">{rem.assignedBy}</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {rem.acknowledgementStatus !== 'Acknowledged' && (
                      <button
                        onClick={() =>
                          handleMomAction(rem.reminderId, 'Acknowledged', rem.taskStatus)
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#163A66] text-white text-xs font-semibold"
                      >
                        Acknowledge
                      </button>
                    )}
                    {rem.taskStatus !== 'Completed' && (
                      <button
                        onClick={() =>
                          handleMomAction(rem.reminderId, 'Acknowledged', 'Completed')
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Personal Summary KPIs on My Dashboard */}
      {activeView === 'emp-dashboard' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Ongoing Activities</span>
              <Clock3 className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{ongoingActivities.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Completed Activities</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {completedActivities.length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pending Activities</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{pendingActivities.length}</div>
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

      {/* Daily Work Activities (Time-Tracked) on Dashboard & Daily Work Updates */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-updates') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">
                My Daily Work Activities ({activities.length})
              </h2>
              <p className="text-xs text-slate-500">
                Automatic IST time tracking — Start, Update, and End multiple activities independently
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActFormOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <Play className="w-3.5 h-3.5" />
                New Activity
              </button>
              <button
                onClick={fetchAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          <div className="p-6">
            {renderActivityCards(
              activities,
              'No timed activities yet. Click "New Activity" to start tracking work.'
            )}
          </div>
        </section>
      )}

      {/* Personal Report Downloads Bar */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-history') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#0F294A]">
            Download My Work Reports (Excel CSV / PDF):
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportWorkByStatus(updates, 'All', user?.employeeId || 'My', activities)}
              disabled={updates.length + activities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              All Works CSV ({updates.length + activities.length})
            </button>
            <button
              onClick={() => exportWorkByStatusPDF(updates, 'All', user?.employeeId || 'My', activities)}
              disabled={updates.length + activities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              All Works PDF
            </button>
            <button
              onClick={() => exportWorkByStatus(updates, 'Completed', user?.employeeId || 'My', activities)}
              disabled={completedUpdates.length + completedActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Completed CSV ({completedUpdates.length + completedActivities.length})
            </button>
            <button
              onClick={() => exportWorkByStatusPDF(updates, 'Completed', user?.employeeId || 'My', activities)}
              disabled={completedUpdates.length + completedActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              Completed PDF
            </button>
            <button
              onClick={() => exportWorkByStatus(updates, 'Ongoing', user?.employeeId || 'My', activities)}
              disabled={ongoingUpdates.length + ongoingActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Ongoing CSV ({ongoingUpdates.length + ongoingActivities.length})
            </button>
            <button
              onClick={() => exportWorkByStatusPDF(updates, 'Ongoing', user?.employeeId || 'My', activities)}
              disabled={ongoingUpdates.length + ongoingActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              Ongoing PDF
            </button>
            <button
              onClick={() => exportWorkByStatus(updates, 'Pending', user?.employeeId || 'My', activities)}
              disabled={pendingUpdates.length + pendingActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Pending CSV ({pendingUpdates.length + pendingActivities.length})
            </button>
            <button
              onClick={() => exportWorkByStatusPDF(updates, 'Pending', user?.employeeId || 'My', activities)}
              disabled={pendingUpdates.length + pendingActivities.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              Pending PDF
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
                    <th className="py-3 px-4 font-semibold">Task &amp; Source Work</th>
                    <th className="py-3 px-4 font-semibold">Priority</th>
                    <th className="py-3 px-4 font-semibold">Target Date</th>
                    <th className="py-3 px-4 font-semibold">Reminder Date</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No To-Do items yet.
                      </td>
                    </tr>
                  ) : (
                    todos.map((t) => (
                      <tr key={t.todoId} className="hover:bg-slate-50">
                        <td className="py-3 px-4 max-w-xs">
                          {t.sourceTitle && (
                            <div className="mb-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 text-[10px] font-semibold">
                              {t.sourceType === 'FollowUp' ? 'Follow-up from: ' : 'Main Work: '}
                              {t.sourceTitle}
                            </div>
                          )}
                          <div className="font-semibold text-slate-900 text-xs">{t.taskTitle}</div>
                          {t.notes && <div className="text-[11px] text-slate-500 mt-0.5">{t.notes}</div>}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-700">{t.priority}</td>
                        <td className="py-3 px-4 text-xs">
                          <input
                            type="date"
                            value={t.dueDate || ''}
                            onChange={(e) => handleTodoFieldChange(t.todoId, 'dueDate', e.target.value)}
                            className="px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                          />
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <input
                            type="date"
                            value={t.reminderDate || ''}
                            onChange={(e) => handleTodoFieldChange(t.todoId, 'reminderDate', e.target.value)}
                            className="px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                          />
                        </td>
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
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {t.sourceMainId && (
                            <button
                              onClick={() => handleOpenSourceWork(t)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-[#0F294A] hover:bg-blue-100"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Source
                            </button>
                          )}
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

      {/* VIEW: Today's Daily Work Updates */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-updates') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0F294A]">
              Today&apos;s Daily Work Submissions ({todaysUpdates.length})
            </h2>
            <p className="text-xs text-slate-500">Entries submitted for {today}</p>
          </div>
          <div className="p-6">
            {renderUpdateCards(
              todaysUpdates,
              "You haven't submitted any daily work summaries today."
            )}
          </div>
        </section>
      )}

      {/* VIEW: Ongoing Work */}
      {activeView === 'emp-ongoing' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Ongoing Timed Activities ({ongoingActivities.length})
              </h2>
            </div>
            <div className="p-6">
              {renderActivityCards(ongoingActivities, 'No ongoing timed activities.')}
            </div>
          </section>
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Ongoing Work Updates ({ongoingUpdates.length})
              </h2>
            </div>
            <div className="p-6">
              {renderUpdateCards(ongoingUpdates, 'No ongoing work updates found.')}
            </div>
          </section>
        </div>
      )}

      {/* VIEW: Completed Work */}
      {activeView === 'emp-completed' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Completed Timed Activities ({completedActivities.length})
              </h2>
            </div>
            <div className="p-6">
              {renderActivityCards(completedActivities, 'No completed timed activities.')}
            </div>
          </section>
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Completed Work Updates ({completedUpdates.length})
              </h2>
            </div>
            <div className="p-6">
              {renderUpdateCards(completedUpdates, 'No completed work updates found.')}
            </div>
          </section>
        </div>
      )}

      {/* VIEW: Pending Work */}
      {activeView === 'emp-pending' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Pending Timed Activities ({pendingActivities.length})
              </h2>
            </div>
            <div className="p-6">
              {renderActivityCards(pendingActivities, 'No pending timed activities.')}
            </div>
          </section>
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0F294A]">
                Pending Work Updates ({pendingUpdates.length})
              </h2>
            </div>
            <div className="p-6">
              {renderUpdateCards(pendingUpdates, 'No pending work updates found.')}
            </div>
          </section>
        </div>
      )}

      {/* VIEW: My Work History */}
      {(activeView === 'emp-dashboard' || activeView === 'emp-history') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">
                My Work History ({filteredHistory.length})
              </h2>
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
                  <th className="py-3 px-4 font-semibold text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                      No work entries found.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item.submissionId} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700">
                        <div>{item.submissionDate}</div>
                        <div className="text-slate-400">{formatTime12h(item.submissionTime)}</div>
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
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => {
                            setEditingWork(item);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <PenLine className="w-3.5 h-3.5" />
                          {item.currentStatus === 'Completed' ? 'Edit' : 'Update'}
                        </button>
                        <button
                          onClick={() => handleDeleteUpdate(item.submissionId)}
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
        </section>
      )}

      {/* New Activity Modal */}
      {actFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">New Work Activity</h3>
                <p className="text-xs text-blue-200">
                  Start time is recorded automatically in IST
                </p>
              </div>
              <button
                onClick={() => setActFormOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Title *
                </label>
                <input
                  type="text"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="e.g. BOQ Preparation"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Category *
                </label>
                <select
                  value={actCategory}
                  onChange={(e) => setActCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Work Description *
                </label>
                <textarea
                  rows={3}
                  value={actDesc}
                  onChange={(e) => setActDesc(e.target.value)}
                  placeholder="Describe the activity you are starting..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="pt-2 flex flex-wrap justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setActFormOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingAct}
                  onClick={() => handleCreateActivity(false)}
                  className="px-4 py-2 rounded-lg border border-[#0F294A] text-[#0F294A] text-xs font-semibold hover:bg-slate-50"
                >
                  Save as Pending
                </button>
                <button
                  type="button"
                  disabled={savingAct}
                  onClick={() => handleCreateActivity(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5" />
                  {savingAct ? 'Starting...' : 'Start Work Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Update Work Progress Modal */}
      {updateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Update Work Progress</h3>
                <p className="text-xs text-blue-200 truncate">{updateTarget.workTitle}</p>
              </div>
              <button
                onClick={() => setUpdateTarget(null)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateActivityProgress} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Latest Progress Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={progressText}
                  onChange={(e) => setProgressText(e.target.value)}
                  placeholder="Enter what you have completed so far (timestamp recorded automatically)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUpdateTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProgress}
                  className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] text-white text-xs font-semibold"
                >
                  {savingProgress ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOM Notification Popup Modal */}
      {momPopupOpen && activeMomReminders.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="text-base font-bold">MOM Action Point Reminders</h3>
                  <p className="text-xs text-blue-200">
                    You have {activeMomReminders.length} assigned meeting action item(s)
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setMomPopupOpen(false);
                  setMomPopupDismissed(true);
                }}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 max-h-[65vh] overflow-y-auto space-y-3">
              {activeMomReminders.map((rem) => (
                <div
                  key={rem.reminderId}
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    rem.isOverdue
                      ? 'bg-rose-50 border-rose-200'
                      : rem.isApproaching
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#0F294A]">{rem.momId}</span>
                    <span className="font-semibold text-slate-700">
                      Target: {rem.targetDate || '—'}
                    </span>
                  </div>
                  <div className="text-slate-600">Discussion: {rem.discussionPoint}</div>
                  <div className="font-bold text-slate-900 text-sm">{rem.actionPoint}</div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500">Assigned By: {rem.assignedBy}</span>
                    {rem.acknowledgementStatus !== 'Acknowledged' && (
                      <button
                        onClick={() =>
                          handleMomAction(rem.reminderId, 'Acknowledged', rem.taskStatus)
                        }
                        className="px-3 py-1 rounded-lg bg-[#0F294A] text-white font-semibold"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => {
                  setMomPopupOpen(false);
                  setMomPopupDismissed(true);
                }}
                className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <DailyWorkFormModal
        isOpen={modalOpen}
        editingWork={editingWork}
        onClose={() => {
          setModalOpen(false);
          setEditingWork(null);
        }}
        onSubmitted={fetchAll}
      />

      {/* Source Work Viewer Modal (opened from To-Do List) */}
      {sourceViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {sourceViewer.type === 'activity'
                    ? sourceViewer.item.workTitle
                    : sourceViewer.item.taskDescription}
                </h3>
                <p className="text-xs text-blue-200">
                  Original {sourceViewer.type === 'activity' ? 'Timed Activity' : 'Daily Work Update'}
                </p>
              </div>
              <button
                onClick={() => setSourceViewer(null)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
              {sourceViewer.type === 'activity' ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-slate-500">{sourceViewer.item.activityId}</span>
                    <StatusBadge status={sourceViewer.item.workStatus} />
                  </div>
                  <div className="text-slate-700">{sourceViewer.item.workDescription}</div>
                  {sourceViewer.item.progressHistory?.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <div className="font-semibold text-slate-600 uppercase text-[11px]">
                        Activity Timeline
                      </div>
                      {sourceViewer.item.progressHistory.map((p) => (
                        <div
                          key={p.progressId}
                          className={`p-2 rounded-lg border ${
                            p.progressId === sourceViewer.followUpId
                              ? 'bg-indigo-50 border-indigo-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <span className="font-mono font-semibold text-[#0F294A]">
                            {p.updateDate} {formatTime12h(p.updateTime)}:
                          </span>{' '}
                          {p.progressDescription}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-slate-500">{sourceViewer.item.submissionId}</span>
                    <StatusBadge status={sourceViewer.item.currentStatus} />
                  </div>
                  <div>
                    <span className="font-semibold">Completed:</span> {sourceViewer.item.workCompleted}
                  </div>
                  {sourceViewer.item.workPending && (
                    <div>
                      <span className="font-semibold">Pending:</span> {sourceViewer.item.workPending}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
