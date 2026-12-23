import React, { useState } from 'react';
import { X, MessageSquarePlus, AlertCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatTime12h } from '../constants/workCategories';

export default function ReportDetailModal({ report, onClose, onCommentAdded }) {
  const { callApi } = useAuth();
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!report) return null;

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setError('');
    setSaving(true);
    try {
      const res = await callApi('addManagementComment', {
        submissionId: report.submissionId,
        comment: comment.trim(),
      });
      setComment('');
      onCommentAdded(report.submissionId, res.managementComments);
    } catch (err) {
      setError(err.message || 'Failed to add comment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
        <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
          <div>
            <div className="text-xs text-blue-200 font-medium">{report.submissionId}</div>
            <h3 className="text-base font-bold">
              {report.employeeName} ({report.employeeId})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <div className="text-slate-500">Department</div>
              <div className="font-semibold text-slate-900 mt-0.5">{report.department}</div>
            </div>
            <div>
              <div className="text-slate-500">Category</div>
              <div className="font-semibold text-slate-900 mt-0.5">{report.workCategory}</div>
            </div>
            <div>
              <div className="text-slate-500">Submitted</div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {report.submissionDate} {report.submissionTime}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Status</div>
              <div className="mt-0.5">
                <StatusBadge status={report.currentStatus} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Task Description
            </div>
            <div className="mt-1 font-semibold text-slate-900">{report.taskDescription}</div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Work Completed Today
            </div>
            <div className="mt-1 text-slate-700 whitespace-pre-line">{report.workCompleted}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Work Pending
              </div>
              <div className="mt-1 text-slate-700 whitespace-pre-line">
                {report.workPending || 'None'}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tomorrow&apos;s Planned Work
              </div>
              <div className="mt-1 text-slate-700 whitespace-pre-line">
                {report.tomorrowsPlannedWork || 'Not specified'}
              </div>
            </div>
          </div>

          {report.remarks && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Remarks
              </div>
              <div className="mt-1 text-slate-700">{report.remarks}</div>
            </div>
          )}

          {report.updateHistory && report.updateHistory.length > 0 && (
            <div className="pt-3 border-t border-slate-200">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Updates Timeline ({report.updateHistory.length})
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {report.updateHistory.map((h) => (
                  <div key={h.progressId} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-mono font-semibold text-[#0F294A]">
                      {h.updateDate} {formatTime12h(h.updateTime)}:
                    </span>{' '}
                    <span className="text-slate-700">{h.progressDescription}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Management Review Comments
            </div>
            {report.managementComments ? (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 whitespace-pre-line mb-3">
                {report.managementComments}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mb-3">No review comments yet.</p>
            )}

            {error && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs mb-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a review comment..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
              <button
                type="submit"
                disabled={saving || !comment.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-50 text-white text-sm font-semibold"
              >
                <MessageSquarePlus className="w-4 h-4" />
                {saving ? 'Saving...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
