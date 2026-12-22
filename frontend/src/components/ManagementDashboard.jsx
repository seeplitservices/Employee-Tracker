import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  FileCheck2,
  UserX,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Download,
  RefreshCw,
  MessageSquare,
  Building2,
  History,
  X,
  ListTodo,
  BellRing,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTodayDateISO, STATUS_OPTIONS, formatTime12h } from '../constants/workCategories';
import { exportWorkByStatus } from '../utils/csvExport';
import StatusBadge from './StatusBadge';
import ReportDetailModal from './ReportDetailModal';

export default function ManagementDashboard({ activeView = 'admin-dashboard' }) {
  const { callApi } = useAuth();

  const [selectedDate, setSelectedDate] = useState(
    activeView === 'admin-dashboard' ? getTodayDateISO() : ''
  );
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedEmp, setSelectedEmp] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [allUpdatesForDept, setAllUpdatesForDept] = useState([]);
  const [todos, setTodos] = useState([]);
  const [activities, setActivities] = useState([]);
  const [momReminders, setMomReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [historyEmployee, setHistoryEmployee] = useState(null);
  const [activeTimeline, setActiveTimeline] = useState(null);
  const [momModalOpen, setMomModalOpen] = useState(false);
  const [momForm, setMomForm] = useState({
    momId: '',
    discussionPoint: '',
    actionPoint: '',
    assignedEmployeeId: '',
    targetDate: getTodayDateISO(),
  });
  const [savingMom, setSavingMom] = useState(false);

  // Sync status filter with sidebar view
  useEffect(() => {
    if (activeView === 'admin-ongoing') setSelectedStatus('In Progress');
    else if (activeView === 'admin-completed') setSelectedStatus('Completed');
    else if (activeView === 'admin-pending') setSelectedStatus('Pending');
    else setSelectedStatus('All');

    if (activeView === 'admin-dashboard') {
      setSelectedDate(getTodayDateISO());
    } else {
      setSelectedDate('');
    }
  }, [activeView]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const targetDate = selectedDate || getTodayDateISO();
      const [sumRes, deptRes, empRes, updRes, allUpdRes, todoRes, actRes, momRes] = await Promise.all([
        callApi('getDashboardSummary', {
          date: targetDate,
          department: selectedDept,
        }),
        callApi('getDepartments', {}),
        callApi('getEmployees', { department: selectedDept }),
        callApi('getDailyUpdates', {
          date: selectedDate,
          department: selectedDept,
          employeeId: selectedEmp,
          status: selectedStatus,
        }),
        callApi('getDailyUpdates', {
          department: selectedDept,
        }),
        callApi('getTodos', {
          department: selectedDept,
          employeeId: selectedEmp,
        }),
        callApi('getActivities', {
          date: selectedDate,
          department: selectedDept,
          employeeId: selectedEmp,
          status: selectedStatus,
        }),
        callApi('getMomReminders', {
          employeeId: selectedEmp,
        }),
      ]);

      setSummary(sumRes.summary);
      setDepartments(deptRes.departments || []);
      setEmployees(empRes.employees || []);
      setUpdates(updRes.updates || []);
      setAllUpdatesForDept(allUpdRes.updates || []);
      setTodos(todoRes.todos || []);
      setActivities(actRes.activities || []);
      setMomReminders(momRes.reminders || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [callApi, selectedDate, selectedDept, selectedEmp, selectedStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCommentAdded = (submissionId, newComments) => {
    const patch = (list) =>
      list.map((u) =>
        u.submissionId === submissionId ? { ...u, managementComments: newComments } : u
      );
    setUpdates(patch);
    setAllUpdatesForDept(patch);
    setActiveReport((prev) =>
      prev && prev.submissionId === submissionId
        ? { ...prev, managementComments: newComments }
        : prev
    );
  };

  const handleAssignMom = async (e) => {
    e.preventDefault();
    setError('');
    setSavingMom(true);
    try {
      await callApi('addMomReminder', momForm);
      setMomModalOpen(false);
      setMomForm({
        momId: '',
        discussionPoint: '',
        actionPoint: '',
        assignedEmployeeId: '',
        targetDate: getTodayDateISO(),
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to assign MOM reminder.');
    } finally {
      setSavingMom(false);
    }
  };

  // Department-wise employee breakdown when a department is selected
  const selectedDeptEmployees = useMemo(() => {
    if (selectedDept === 'All') return [];
    const checkDate = selectedDate || getTodayDateISO();
    const reportingEmps = employees.filter(
      (e) => e.department === selectedDept && e.role !== 'Admin'
    );

    return reportingEmps.map((emp) => {
      const empUpdates = allUpdatesForDept.filter((u) => u.employeeId === emp.employeeId);
      const submittedOnDate = empUpdates.some((u) => u.submissionDate === checkDate);
      return {
        ...emp,
        submittedToday: submittedOnDate,
        completedCount: empUpdates.filter((u) => u.currentStatus === 'Completed').length,
        ongoingCount: empUpdates.filter((u) => u.currentStatus === 'In Progress').length,
        pendingCount: empUpdates.filter((u) => u.currentStatus === 'Pending').length,
        history: empUpdates,
      };
    });
  }, [selectedDept, employees, allUpdatesForDept, selectedDate]);

  const completedCount = updates.filter((u) => u.currentStatus === 'Completed').length;
  const ongoingCount = updates.filter((u) => u.currentStatus === 'In Progress').length;
  const pendingCount = updates.filter((u) => u.currentStatus === 'Pending').length;

  const statCards = [
    {
      label: 'Total Employees',
      value: summary?.totalEmployees ?? '—',
      icon: Users,
      accent: 'text-[#0F294A] bg-blue-50',
    },
    {
      label: "Today's Submissions",
      value: summary?.todaySubmissions ?? '—',
      icon: FileCheck2,
      accent: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Not Submitted',
      value: summary?.notSubmittedCount ?? '—',
      icon: UserX,
      accent: 'text-rose-700 bg-rose-50',
    },
    {
      label: 'Completed Work',
      value: summary?.completedTasks ?? '—',
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Ongoing Work',
      value: summary?.inProgressTasks ?? '—',
      icon: Clock3,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Pending Work',
      value: summary?.pendingTasks ?? '—',
      icon: AlertTriangle,
      accent: 'text-orange-700 bg-orange-50',
    },
  ];

  const viewTitles = {
    'admin-dashboard': 'Central Admin Dashboard',
    'admin-updates': 'All Daily Work Updates',
    'admin-todos': 'Company-Wide To-Do List Overview',
    'admin-ongoing': 'Ongoing Work (All Employees)',
    'admin-completed': 'Completed Work (All Employees)',
    'admin-pending': 'Pending Work (All Employees)',
    'admin-reports': 'Download Work Reports',
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">
            {viewTitles[activeView] || 'Central Admin Dashboard'}
          </h2>
          <p className="text-xs text-slate-500">
            Saravanan Electricals &amp; Engineering Pvt. Ltd. — Complete Company Overview
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards on main dashboard */}
      {activeView === 'admin-dashboard' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{card.label}</span>
                  <span className={`p-1.5 rounded-lg ${card.accent}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-bold text-slate-900">{card.value}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Department-Wise Selector & Employee View */}
      {activeView === 'admin-dashboard' && summary?.departmentCounts && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Departments (Select a department to view employees &amp; work counts)
            </h3>
            {selectedDept !== 'All' && (
              <button
                onClick={() => {
                  setSelectedDept('All');
                  setSelectedEmp('All');
                }}
                className="text-xs font-semibold text-[#0F294A] hover:underline"
              >
                Show All Departments
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2.5">
            {departments.map((d) => {
              const count = summary.departmentCounts[d.departmentName] || 0;
              const active = selectedDept === d.departmentName;
              return (
                <button
                  key={d.departmentId}
                  onClick={() => {
                    setSelectedDept(active ? 'All' : d.departmentName);
                    setSelectedEmp('All');
                  }}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-[#0F294A] text-white border-[#0F294A] shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className={`text-xs font-medium truncate ${active ? 'text-blue-200' : 'text-slate-500'}`}>
                    {d.departmentName}
                  </div>
                  <div className="text-lg font-bold mt-0.5">{count}</div>
                </button>
              );
            })}
          </div>

          {/* Selected Department Employee Breakdown */}
          {selectedDept !== 'All' && (
            <div className="pt-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h4 className="text-sm font-bold text-[#0F294A]">
                    {selectedDept} Department — {selectedDeptEmployees.length} Employee(s)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Click any employee to view their complete daily work history
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-3 font-semibold">Employee ID</th>
                      <th className="py-2.5 px-3 font-semibold">Employee Name</th>
                      <th className="py-2.5 px-3 font-semibold">Designation</th>
                      <th className="py-2.5 px-3 font-semibold">Submission Status ({selectedDate || getTodayDateISO()})</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Completed</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Ongoing</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Pending</th>
                      <th className="py-2.5 px-3 font-semibold text-right">History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedDeptEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-500">
                          No employees assigned to {selectedDept}.
                        </td>
                      </tr>
                    ) : (
                      selectedDeptEmployees.map((emp) => (
                        <tr key={emp.employeeId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono text-slate-600">{emp.employeeId}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{emp.employeeName}</td>
                          <td className="py-2.5 px-3 text-slate-600">{emp.designation}</td>
                          <td className="py-2.5 px-3">
                            {emp.submittedToday ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                Submitted
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                                Not Submitted
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-700">{emp.completedCount}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-amber-700">{emp.ongoingCount}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-rose-700">{emp.pendingCount}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => setHistoryEmployee(emp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F294A]/10 hover:bg-[#0F294A] text-[#0F294A] hover:text-white font-semibold transition-colors"
                            >
                              <History className="w-3.5 h-3.5" />
                              View History
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Not Submitted Alert */}
      {activeView === 'admin-dashboard' &&
        summary?.notSubmittedEmployees &&
        summary.notSubmittedEmployees.length > 0 && (
          <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-5">
            <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2 mb-3">
              <UserX className="w-4 h-4 text-rose-600" />
              Employees Who Have Not Submitted Reports ({summary.date}) — {summary.notSubmittedEmployees.length}
            </h3>
            <div className="flex flex-wrap gap-2">
              {summary.notSubmittedEmployees.map((emp) => (
                <span
                  key={emp.employeeId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-medium text-rose-900"
                >
                  <span className="font-bold">{emp.employeeName}</span>
                  <span className="text-rose-500">({emp.department})</span>
                </span>
              ))}
            </div>
          </div>
        )}

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end gap-4">
        {activeView !== 'admin-todos' && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Date (Leave empty for all history)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
              />
              {selectedDate && (
                <button
                  onClick={() => setSelectedDate('')}
                  className="px-2 py-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F294A]"
                >
                  All Dates
                </button>
              )}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setSelectedEmp('All');
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white min-w-[160px]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentName}>
                {d.departmentName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Employee</label>
          <select
            value={selectedEmp}
            onChange={(e) => setSelectedEmp(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white min-w-[180px]"
          >
            <option value="All">All Employees</option>
            {employees
              .filter((e) => e.role !== 'Admin')
              .map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeName} ({emp.employeeId})
                </option>
              ))}
          </select>
        </div>

        {(activeView === 'admin-dashboard' || activeView === 'admin-updates') && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white min-w-[140px]"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === 'In Progress' ? 'Ongoing (In Progress)' : s}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Download Reports Dedicated Section */}
      {activeView === 'admin-reports' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-emerald-900">Completed Work</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {completedCount} record(s) matching current filters
              </p>
            </div>
            <button
              onClick={() => exportWorkByStatus(updates, 'Completed', selectedDept === 'All' ? 'Company' : selectedDept)}
              disabled={completedCount === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Download Completed Work
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-amber-900">Ongoing Work</span>
                <Clock3 className="w-5 h-5 text-amber-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {ongoingCount} record(s) matching current filters
              </p>
            </div>
            <button
              onClick={() => exportWorkByStatus(updates, 'Ongoing', selectedDept === 'All' ? 'Company' : selectedDept)}
              disabled={ongoingCount === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Download Ongoing Work
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-rose-900">Pending Work</span>
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {pendingCount} record(s) matching current filters
              </p>
            </div>
            <button
              onClick={() => exportWorkByStatus(updates, 'Pending', selectedDept === 'All' ? 'Company' : selectedDept)}
              disabled={pendingCount === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Download Pending Work
            </button>
          </div>
        </div>
      )}

      {/* To-Do List Overview */}
      {activeView === 'admin-todos' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-[#0F294A]" />
            <h3 className="text-base font-bold text-[#0F294A]">
              Employee To-Do Items ({todos.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Task Title</th>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Due Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">Loading...</td>
                  </tr>
                ) : todos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">No To-Do items found.</td>
                  </tr>
                ) : (
                  todos.map((t) => (
                    <tr key={t.todoId} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 text-xs">{t.employeeName}</div>
                        <div className="text-[11px] text-slate-500">{t.employeeId}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{t.department}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 text-xs">{t.taskTitle}</div>
                        {t.notes && <div className="text-[11px] text-slate-500 mt-0.5">{t.notes}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700">{t.priority}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.dueDate || '—'}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={t.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Work Updates Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#0F294A]">
              Work Updates ({updates.length})
            </h3>
            {activeView !== 'admin-reports' && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => exportWorkByStatus(updates, 'Completed', selectedDept === 'All' ? 'Company' : selectedDept)}
                  disabled={completedCount === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Completed ({completedCount})
                </button>
                <button
                  onClick={() => exportWorkByStatus(updates, 'Ongoing', selectedDept === 'All' ? 'Company' : selectedDept)}
                  disabled={ongoingCount === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Ongoing ({ongoingCount})
                </button>
                <button
                  onClick={() => exportWorkByStatus(updates, 'Pending', selectedDept === 'All' ? 'Company' : selectedDept)}
                  disabled={pendingCount === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Pending ({pendingCount})
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Task &amp; Work Completed</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Loading reports...
                    </td>
                  </tr>
                ) : updates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No work updates match the selected filters.
                    </td>
                  </tr>
                ) : (
                  updates.map((u) => (
                    <tr key={u.submissionId} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        <div className="font-semibold text-slate-800">{u.submissionDate}</div>
                        <div className="text-slate-400">{u.submissionTime}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 text-xs">{u.employeeName}</div>
                        <div className="text-[11px] text-slate-500">{u.employeeId}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700">
                        {u.department}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                          {u.workCategory}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-sm">
                        <div className="font-semibold text-slate-900 text-xs">{u.taskDescription}</div>
                        <div className="text-xs text-slate-600 mt-1 line-clamp-2">{u.workCompleted}</div>
                        {u.managementComments && (
                          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-blue-700">
                            <MessageSquare className="w-3 h-3" />
                            Has review comment
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={u.currentStatus} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => setActiveReport(u)}
                          className="px-3 py-1.5 rounded-lg bg-[#0F294A]/10 hover:bg-[#0F294A] text-[#0F294A] hover:text-white text-xs font-semibold transition-colors"
                        >
                          View / Comment
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employee History Modal (from Department-wise Employee View) */}
      {historyEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {historyEmployee.employeeName} ({historyEmployee.employeeId})
                </h3>
                <p className="text-xs text-blue-200">
                  {historyEmployee.department} • {historyEmployee.designation} — Complete Work History
                </p>
              </div>
              <button
                onClick={() => setHistoryEmployee(null)}
                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {historyEmployee.history.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No daily work updates submitted yet.
                </p>
              ) : (
                historyEmployee.history.map((item) => (
                  <div
                    key={item.submissionId}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700">
                        {item.submissionDate} • {item.submissionTime} ({item.workCategory})
                      </span>
                      <StatusBadge status={item.currentStatus} />
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{item.taskDescription}</div>
                    <div className="text-slate-700">
                      <span className="font-semibold">Completed:</span> {item.workCompleted}
                    </div>
                    {item.workPending && (
                      <div className="text-slate-700">
                        <span className="font-semibold">Pending:</span> {item.workPending}
                      </div>
                    )}
                    {item.tomorrowsPlannedWork && (
                      <div className="text-slate-700">
                        <span className="font-semibold">Tomorrow&apos;s Plan:</span> {item.tomorrowsPlannedWork}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ReportDetailModal
        report={activeReport}
        onClose={() => setActiveReport(null)}
        onCommentAdded={handleCommentAdded}
      />

      {/* Employee Timed Activities & Duration Monitoring */}
      {(activeView === 'admin-dashboard' ||
        activeView === 'admin-ongoing' ||
        activeView === 'admin-completed' ||
        activeView === 'admin-pending') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0F294A]">
                Employee Timed Work Activities ({activities.length})
              </h3>
              <p className="text-xs text-slate-500">
                Automatic IST start, update, end timestamps and total duration
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Work Title &amp; Description</th>
                  <th className="py-3 px-4 font-semibold">Start</th>
                  <th className="py-3 px-4 font-semibold">End</th>
                  <th className="py-3 px-4 font-semibold">Last Updated</th>
                  <th className="py-3 px-4 font-semibold">Duration</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-slate-500">
                      No timed activities match the selected filters.
                    </td>
                  </tr>
                ) : (
                  activities.map((a) => (
                    <tr key={a.activityId} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{a.employeeName}</div>
                        <div className="text-[11px] text-slate-500">{a.employeeId}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">{a.department}</td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900">{a.workTitle}</div>
                        <div className="text-slate-500 line-clamp-1">{a.workDescription}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {a.startDate ? `${a.startDate} ${formatTime12h(a.startTime)}` : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {a.endDate ? `${a.endDate} ${formatTime12h(a.endTime)}` : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {a.lastUpdatedDate
                          ? `${a.lastUpdatedDate} ${formatTime12h(a.lastUpdatedTime)}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-bold text-[#0F294A]">
                        {a.totalDuration || (a.workStatus === 'In Progress' ? 'Running' : '—')}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={a.workStatus} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setActiveTimeline(a)}
                          className="px-2.5 py-1 rounded-lg bg-[#0F294A]/10 hover:bg-[#0F294A] text-[#0F294A] hover:text-white font-semibold transition-colors"
                        >
                          Timeline ({a.progressHistory?.length || 0})
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MOM Reminders & Acknowledgement Status */}
      {activeView === 'admin-dashboard' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
                <BellRing className="w-4 h-4" />
                MOM Reminders &amp; Acknowledgement Status ({momReminders.length})
              </h3>
              <p className="text-xs text-slate-500">
                Track meeting action points assigned to employees and their acknowledgement status
              </p>
            </div>
            <button
              onClick={() => {
                const firstEmp = employees.find((e) => e.role !== 'Admin');
                setMomForm((f) => ({ ...f, assignedEmployeeId: firstEmp?.employeeId || '' }));
                setMomModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] text-white text-xs font-semibold"
            >
              <PlusCircle className="w-4 h-4" />
              Assign MOM Action Point
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">MOM ID</th>
                  <th className="py-3 px-4 font-semibold">Assigned To</th>
                  <th className="py-3 px-4 font-semibold">Discussion &amp; Action Point</th>
                  <th className="py-3 px-4 font-semibold">Target Date</th>
                  <th className="py-3 px-4 font-semibold">Acknowledgement</th>
                  <th className="py-3 px-4 font-semibold">Task Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {momReminders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No MOM reminders assigned yet.
                    </td>
                  </tr>
                ) : (
                  momReminders.map((m) => (
                    <tr key={m.reminderId} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">{m.momId}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{m.assignedEmployeeName}</div>
                        <div className="text-[11px] text-slate-500">{m.department || m.assignedEmployeeId}</div>
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-semibold text-slate-900">{m.actionPoint}</div>
                        <div className="text-slate-500 mt-0.5">{m.discussionPoint}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={m.isOverdue ? 'text-rose-700 font-bold' : 'text-slate-700'}>
                          {m.targetDate}
                        </span>
                        {m.isOverdue && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                            OVERDUE
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            m.acknowledgementStatus === 'Acknowledged'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {m.acknowledgementStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={m.taskStatus} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Activity Timeline Modal */}
      {activeTimeline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">{activeTimeline.workTitle}</h3>
                <p className="text-xs text-blue-200">
                  {activeTimeline.employeeName} • {activeTimeline.totalDuration || activeTimeline.workStatus}
                </p>
              </div>
              <button
                onClick={() => setActiveTimeline(null)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[65vh] overflow-y-auto space-y-2.5">
              {(activeTimeline.progressHistory || []).length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No progress updates yet.</p>
              ) : (
                activeTimeline.progressHistory.map((p) => (
                  <div key={p.progressId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-mono font-semibold text-[#0F294A]">
                      {p.updateDate} • {formatTime12h(p.updateTime)}
                    </div>
                    <div className="text-slate-800 mt-0.5">{p.progressDescription}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assign MOM Reminder Modal */}
      {momModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Assign MOM Action Point</h3>
              <button
                onClick={() => setMomModalOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignMom} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">MOM ID</label>
                  <input
                    type="text"
                    value={momForm.momId}
                    onChange={(e) => setMomForm({ ...momForm, momId: e.target.value })}
                    placeholder="e.g. MOM-2026-01"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Target Date *</label>
                  <input
                    type="date"
                    required
                    value={momForm.targetDate}
                    onChange={(e) => setMomForm({ ...momForm, targetDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Assign to Employee *</label>
                <select
                  required
                  value={momForm.assignedEmployeeId}
                  onChange={(e) => setMomForm({ ...momForm, assignedEmployeeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="">Select Employee</option>
                  {employees
                    .filter((e) => e.role !== 'Admin')
                    .map((emp) => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.employeeName} ({emp.department})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">MOM Discussion Point</label>
                <input
                  type="text"
                  value={momForm.discussionPoint}
                  onChange={(e) => setMomForm({ ...momForm, discussionPoint: e.target.value })}
                  placeholder="Meeting topic discussed"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Assigned Action Point *</label>
                <textarea
                  rows={2}
                  required
                  value={momForm.actionPoint}
                  onChange={(e) => setMomForm({ ...momForm, actionPoint: e.target.value })}
                  placeholder="Action item for the employee"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMomModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMom}
                  className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                >
                  {savingMom ? 'Assigning...' : 'Assign Reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
