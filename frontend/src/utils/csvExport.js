/**
 * Export daily work updates to an Excel-compatible CSV file (UTF-8 with BOM).
 */
export function exportUpdatesToCSV(updates, filenamePrefix = 'Saravanan_Daily_Work_Report') {
  const headers = [
    'Submission ID',
    'Submission Date',
    'Submission Time',
    'Employee ID',
    'Employee Name',
    'Department',
    'Work Category',
    'Task Description',
    'Work Completed Today',
    'Work Pending',
    'Current Status',
    'Remarks',
    "Tomorrow's Planned Work",
    'Management Comments',
  ];

  const escapeCell = (value) => {
    const str = String(value ?? '').replace(/\r?\n/g, ' | ');
    if (/[",]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = updates.map((u) => [
    u.submissionId,
    u.submissionDate,
    u.submissionTime,
    u.employeeId,
    u.employeeName,
    u.department,
    u.workCategory,
    u.taskDescription,
    u.workCompleted,
    u.workPending,
    u.currentStatus,
    u.remarks,
    u.tomorrowsPlannedWork,
    u.managementComments,
  ].map(escapeCell).join(','));

  const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
