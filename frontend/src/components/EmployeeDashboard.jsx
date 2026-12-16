import React, { useState, useEffect, useCallback } from 'react';
import {
  PlusCircle,
  Calendar,
  Briefcase,
  UserCheck,
  Clock,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTodayDateISO, STATUS_OPTIONS } from '../constants/workCategories';
import StatusBadge from './StatusBadge';
import DailyWorkFormModal from './DailyWorkFormModal';

export default function EmployeeDashboard() {
  const { user, callApi } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const today = getTodayDateISO();

  const fetchUpdates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await callApi('getDailyUpdates', {});
      setUpdates(res.updates || []);
    } catch (err) {
      setError(err.message || 'Failed to load work updates.');
    } finally {
      setLoading(false);
    }
  }, [callApi]);

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  const todaysUpdates = updates.filter((u) => u.submissionDate === today);
  const previousUpdates = updates.filter((u) => {
    if (u.submissionDate === today) return false;
    if (dateFilter && u.submissionDate !== dateFilter) return false;
    if (statusFilter !== 'All' && u.currentStatus !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Employee Header Card & Prominent CTA */}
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

      {/* Today's Work Updates */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F294A]">
              Today&apos;s Work Updates ({todaysUpdates.length})
            </h2>
            <p className="text-xs text-slate-500">Entries submitted for {today}</p>
          </div>
          <button
            onClick={fetchUpdates}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-sm text-slate-500 py-6 text-center">Loading updates...</div>
          ) : todaysUpdates.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-600 font-medium">
                You haven&apos;t submitted any work updates today.
              </p>
              <button
                onClick={() => setModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F294A] hover:underline"
              >
                <PlusCircle className="w-4 h-4" />
                Submit your first entry for today
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {todaysUpdates.map((item) => (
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
                        {item.submissionTime}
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
                        Management Comments
                      </div>
                      {item.managementComments}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Previous Work History */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F294A]">Previous Work History</h2>
            <p className="text-xs text-slate-500">Your earlier daily work submissions</p>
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
                  {s}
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
              {previousUpdates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No previous work entries found.
                  </td>
                </tr>
              ) : (
                previousUpdates.map((item) => (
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

      <DailyWorkFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmitted={fetchUpdates}
      />
    </div>
  );
}
