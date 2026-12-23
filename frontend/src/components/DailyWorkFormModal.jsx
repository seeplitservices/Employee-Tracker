import React, { useState, useEffect } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  STATUS_OPTIONS,
  getTodayDateISO,
  formatTime12h,
} from '../constants/workCategories';

function getCurrentTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export default function DailyWorkFormModal({ isOpen, onClose, onSubmitted, editingWork = null }) {
  const { user, callApi } = useAuth();

  const [submissionDate, setSubmissionDate] = useState(getTodayDateISO());
  const [workCategory, setWorkCategory] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [workCompleted, setWorkCompleted] = useState('');
  const [workPending, setWorkPending] = useState('');
  const [currentStatus, setCurrentStatus] = useState('In Progress');
  const [remarks, setRemarks] = useState('');
  const [tomorrowsPlannedWork, setTomorrowsPlannedWork] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [updateDate, setUpdateDate] = useState(getTodayDateISO());
  const [updateTime, setUpdateTime] = useState(getCurrentTimeHHMM());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setProgressNote('');
    setUpdateDate(getTodayDateISO());
    setUpdateTime(getCurrentTimeHHMM());
    if (editingWork) {
      setSubmissionDate(editingWork.submissionDate || getTodayDateISO());
      setWorkCategory(editingWork.workCategory || '');
      setTaskDescription(editingWork.taskDescription || '');
      setWorkCompleted(editingWork.workCompleted || '');
      setWorkPending(editingWork.workPending || '');
      setCurrentStatus(editingWork.currentStatus || 'In Progress');
      setRemarks(editingWork.remarks || '');
      setTomorrowsPlannedWork(editingWork.tomorrowsPlannedWork || '');
    } else {
      setSubmissionDate(getTodayDateISO());
      setWorkCategory('');
      setTaskDescription('');
      setWorkCompleted('');
      setWorkPending('');
      setCurrentStatus('In Progress');
      setRemarks('');
      setTomorrowsPlannedWork('');
    }
  }, [isOpen, editingWork]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingWork) {
        await callApi('updateDailyWork', {
          submissionId: editingWork.submissionId,
          submissionDate,
          workCategory,
          taskDescription,
          workCompleted,
          workPending,
          currentStatus,
          remarks,
          tomorrowsPlannedWork,
          progressNote: progressNote.trim(),
          updateDate,
          updateTime,
        });
      } else {
        await callApi('submitDailyWork', {
          submissionDate,
          workCategory,
          taskDescription,
          workCompleted,
          workPending,
          currentStatus,
          remarks,
          tomorrowsPlannedWork,
        });
      }
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save daily work update.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-fade-in">
        <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">
              {editingWork ? 'Edit / Update Daily Work' : 'Submit Daily Work Update'}
            </h2>
            <p className="text-xs text-blue-200">
              {editingWork
                ? `Updating ${editingWork.submissionId} — change status or progress till Completed`
                : 'You can submit multiple work entries per day'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Employee Metadata & Editable Work Date */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs items-center">
            <div>
              <label className="block text-slate-500 font-medium mb-1">Work Date</label>
              <input
                type="date"
                required
                value={submissionDate}
                onChange={(e) => setSubmissionDate(e.target.value)}
                className="w-full px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-900 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>
            <div>
              <div className="text-slate-500 font-medium">Employee Name</div>
              <div className="font-semibold text-slate-900 mt-0.5 truncate">{user?.employeeName}</div>
            </div>
            <div>
              <div className="text-slate-500 font-medium">Employee ID</div>
              <div className="font-semibold text-slate-900 mt-0.5">{user?.employeeId}</div>
            </div>
            <div>
              <div className="text-slate-500 font-medium">Department</div>
              <div className="font-semibold text-slate-900 mt-0.5">{user?.department}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Work Category <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={workCategory}
                onChange={(e) => setWorkCategory(e.target.value)}
                placeholder="e.g. BOQ, Quotation, Material Supply, Panel Testing"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Current Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Task Description <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Brief title or summary of the task"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Work Completed Today <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={workCompleted}
              onChange={(e) => setWorkCompleted(e.target.value)}
              placeholder="Describe the work completed today..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Work Pending
              </label>
              <textarea
                rows={2}
                value={workPending}
                onChange={(e) => setWorkPending(e.target.value)}
                placeholder="Any pending items or blockers"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Tomorrow&apos;s Planned Work
              </label>
              <textarea
                rows={2}
                value={tomorrowsPlannedWork}
                onChange={(e) => setTomorrowsPlannedWork(e.target.value)}
                placeholder="Planned activities for tomorrow"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional notes or dependencies"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
            />
          </div>

          {editingWork && (
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
              <div className="text-xs font-bold text-[#0F294A] uppercase tracking-wider">
                Add New Progress Update (Date &amp; Time)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Update Date
                  </label>
                  <input
                    type="date"
                    value={updateDate}
                    onChange={(e) => setUpdateDate(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Update Time
                  </label>
                  <input
                    type="time"
                    value={updateTime}
                    onChange={(e) => setUpdateTime(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  New Update Note
                </label>
                <textarea
                  rows={2}
                  value={progressNote}
                  onChange={(e) => setProgressNote(e.target.value)}
                  placeholder="Add today's progress or status update (previous updates are preserved)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>

              {editingWork.updateHistory && editingWork.updateHistory.length > 0 && (
                <div className="pt-2 border-t border-blue-200">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase mb-1.5">
                    Previous Updates ({editingWork.updateHistory.length})
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {editingWork.updateHistory.map((h) => (
                      <div key={h.progressId} className="p-2 rounded-lg bg-white border border-blue-100 text-xs">
                        <span className="font-mono font-semibold text-[#0F294A]">
                          {h.updateDate} {formatTime12h(h.updateTime)}:
                        </span>{' '}
                        <span className="text-slate-700">{h.progressDescription}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white text-sm font-semibold shadow-sm"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Saving...' : editingWork ? 'Save Update' : 'Submit Work Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
