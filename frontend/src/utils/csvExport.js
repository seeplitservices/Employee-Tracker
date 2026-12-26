/**
 * Format timestamped updates timeline for export.
 */
function formatUpdatesTimeline(entries) {
  if (!entries || entries.length === 0) return '';
  return entries
    .map((e) => `[${e.updateDate || ''} ${e.updateTime || ''}] ${e.progressDescription || ''}`.trim())
    .join(' | ');
}

/**
 * Normalize Daily_Updates and Daily_Activities into a unified export list.
 */
export function combineWorksForExport(updates = [], activities = []) {
  const normalizedUpdates = updates.map((u) => ({
    id: u.submissionId,
    type: 'Daily Work',
    date: u.submissionDate,
    time: u.submissionTime,
    employeeId: u.employeeId,
    employeeName: u.employeeName,
    department: u.department,
    category: u.workCategory,
    title: u.taskDescription,
    workCompleted: u.workCompleted,
    workPending: u.workPending,
    status: u.currentStatus,
    remarks: u.remarks,
    tomorrowPlan: u.tomorrowsPlannedWork,
    managementComments: u.managementComments,
    duration: '',
    updatesLog: formatUpdatesTimeline(u.updateHistory),
  }));

  const normalizedActivities = activities.map((a) => ({
    id: a.activityId,
    type: 'Timed Activity',
    date: a.startDate || a.lastUpdatedDate,
    time: a.startTime || a.lastUpdatedTime,
    employeeId: a.employeeId,
    employeeName: a.employeeName,
    department: a.department,
    category: a.workCategory,
    title: a.workTitle,
    workCompleted: a.workDescription,
    workPending: a.endTime ? '' : 'Ongoing',
    status: a.workStatus,
    remarks: a.startTime ? `Start: ${a.startDate} ${a.startTime}${a.endTime ? ` | End: ${a.endDate} ${a.endTime}` : ''}` : '',
    tomorrowPlan: '',
    managementComments: '',
    duration: a.totalDuration || '',
    updatesLog: formatUpdatesTimeline(a.progressHistory),
  }));

  return [...normalizedUpdates, ...normalizedActivities].sort((a, b) =>
    `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`)
  );
}

/**
 * Export daily work updates & activities to an Excel-compatible CSV file (UTF-8 with BOM).
 */
export function exportUpdatesToCSV(updates, filenamePrefix = 'SEEPL_Daily_Work_Report', activities = []) {
  const combined = combineWorksForExport(updates, activities);

  const headers = [
    'ID',
    'Record Type',
    'Date',
    'Time',
    'Employee ID',
    'Employee Name',
    'Department',
    'Work Category',
    'Work Title / Task',
    'Work Completed / Description',
    'Work Pending',
    'Current Status',
    'Duration',
    'Daily Updates Log (Timeline)',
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

  const rows = combined.map((r) =>
    [
      r.id,
      r.type,
      r.date,
      r.time,
      r.employeeId,
      r.employeeName,
      r.department,
      r.category,
      r.title,
      r.workCompleted,
      r.workPending,
      r.status === 'In Progress' ? 'Ongoing (In Progress)' : r.status,
      r.duration,
      r.updatesLog,
      r.remarks,
      r.tomorrowPlan,
      r.managementComments,
    ]
      .map(escapeCell)
      .join(',')
  );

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

export function exportWorkByStatus(updates, statusType, scopeLabel = 'Company', activities = []) {
  const map = {
    All: { match: null, prefix: `SEEPL_${scopeLabel}_All_Works` },
    Completed: { match: 'Completed', prefix: `SEEPL_${scopeLabel}_Completed_Work` },
    Ongoing: { match: 'In Progress', prefix: `SEEPL_${scopeLabel}_Ongoing_Work` },
    Pending: { match: 'Pending', prefix: `SEEPL_${scopeLabel}_Pending_Work` },
  };
  const cfg = map[statusType];
  if (!cfg) return;
  const filteredUpdates = cfg.match ? updates.filter((u) => u.currentStatus === cfg.match) : updates;
  const filteredActivities = cfg.match ? activities.filter((a) => a.workStatus === cfg.match) : activities;
  exportUpdatesToCSV(filteredUpdates, cfg.prefix.replace(/\s+/g, '_'), filteredActivities);
}
