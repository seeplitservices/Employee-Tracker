import React, { useState, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTodayDateISO, STATUS_OPTIONS } from '../constants/workCategories';
import { exportUpdatesToCSV } from '../utils/csvExport';
import StatusBadge from './StatusBadge';
import ReportDetailModal from './ReportDetailModal';

export default function ManagementDashboard() {
  const { user, callApi } = useAuth();
  const isExecutive = user?.role === 'MD' || user?.role === 'PD' || user?.role === 'Admin';

  const [selectedDate, setSelectedDate] = useState(getTodayDateISO());
  const [selectedDept, setSelectedDept] = useState(isExecutive ? 'All' : user?.department || '');
  const [selectedEmp, setSelectedEmp] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReport, setActiveReport] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, deptRes, empRes, updRes] = await Promise.all([
        callApi('getDashboardSummary', {
          date: selectedDate || getTodayDateISO(),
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
      ]);

      setSummary(sumRes.summary);
      setDepartments(deptRes.departments || []);
      setEmployees(empRes.employees || []);
      setUpdates(updRes.updates || []);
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
    setUpdates((prev) =>
      prev.map((u) =>
        u.submissionId === submissionId ? { ...u, managementComments: newComments } : u
      )
    );
    setActiveReport((prev) =>
      prev && prev.submissionId === submissionId
        ? { ...prev, managementComments: newComments }
        : prev
    );
  };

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
      label: 'Completed Tasks',
      value: summary?.completedTasks ?? '—',
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'In Progress Tasks',
      value: summary?.inProgressTasks ?? '—',
      icon: Clock3,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Pending Tasks',
      value: summary?.pendingTasks ?? '—',
      icon: AlertTriangle,
      accent: 'text-orange-700 bg-orange-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">
            {isExecutive ? 'Management & Executive Dashboard' : `${user?.department} Department Dashboard`}
          </h2>
          <p className="text-xs text-slate-500">
            Monitor daily submissions, task progress, and employee activity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {isExecutive && (
            <button
              onClick={() => exportUpdatesToCSV(updates)}
              disabled={updates.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-50 text-white text-xs font-semibold shadow-sm"
            >
              <Download className="w-4 h-4" />
              Download CSV (Excel)
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Summary KPI Cards */}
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

      {/* Department-wise Employee Count (MD / PD / Admin) */}
      {isExecutive && summary?.departmentCounts && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Department-wise Employee Count (Click to filter)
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
        </div>
      )}

      {/* Employees Who Have Not Submitted Reports */}
      {summary && summary.notSubmittedEmployees && summary.notSubmittedEmployees.length > 0 && (
        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-600" />
              Employees Who Have Not Submitted Reports ({summary.date}) — {summary.notSubmittedEmployees.length}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.notSubmittedEmployees.map((emp) => (
              <span
                key={emp.employeeId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-medium text-rose-900 shadow-2xs"
              >
                <span className="font-bold">{emp.employeeName}</span>
                <span className="text-rose-500">({emp.department})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Date (Leave empty for all history)</label>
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

        {isExecutive && (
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
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Employee</label>
          <select
            value={selectedEmp}
            onChange={(e) => setSelectedEmp(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white min-w-[180px]"
          >
            <option value="All">All Employees</option>
            {employees.map((emp) => (
              <option key={emp.employeeId} value={emp.employeeId}>
                {emp.employeeName} ({emp.employeeId})
              </option>
            ))}
          </select>
        </div>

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
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Work Updates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F294A]">
            Daily Work Reports ({updates.length})
          </h3>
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

      <ReportDetailModal
        report={activeReport}
        onClose={() => setActiveReport(null)}
        onCommentAdded={handleCommentAdded}
      />
    </div>
  );
}
