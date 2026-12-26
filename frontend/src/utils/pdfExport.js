import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { combineWorksForExport } from './csvExport';

/**
 * Generate and download a corporate PDF report for daily work updates & activities.
 */
export function exportUpdatesToPDF(
  updates,
  title = 'Daily Work Report',
  filenamePrefix = 'SEEPL_Daily_Work_Report',
  activities = []
) {
  const combined = combineWorksForExport(updates, activities);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const today = new Date().toISOString().slice(0, 10);

  // Header Banner
  doc.setFillColor(15, 41, 74); // #0F294A
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 56, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Saravanan Electricals & Engineering Pvt. Ltd.', 36, 26);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${title}  |  Generated: ${today}  |  Total Records: ${combined.length}`, 36, 43);

  const head = [[
    'Date & Time',
    'Employee',
    'Department',
    'Category',
    'Task / Work Title',
    'Work Completed / Details',
    'Daily Updates Log',
    'Status',
  ]];

  const body = combined.map((r) => [
    `${r.date || ''}\n${r.time || ''}`,
    `${r.employeeName || ''}\n(${r.employeeId || ''})`,
    r.department || '',
    r.category || '',
    r.title || '',
    r.workCompleted || '',
    r.updatesLog || '—',
    r.status === 'In Progress' ? 'Ongoing' : r.status || '',
  ]);

  autoTable(doc, {
    startY: 72,
    head,
    body,
    styles: { fontSize: 7.5, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: [15, 41, 74], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 28, right: 28 },
  });

  doc.save(`${filenamePrefix}_${today}.pdf`);
}

export function exportWorkByStatusPDF(updates, statusType, scopeLabel = 'Company', activities = []) {
  const map = {
    All: {
      match: null,
      title: `${scopeLabel} — All Works Report`,
      prefix: `SEEPL_${scopeLabel}_All_Works`,
    },
    Completed: {
      match: 'Completed',
      title: `${scopeLabel} — Completed Work Report`,
      prefix: `SEEPL_${scopeLabel}_Completed_Work`,
    },
    Ongoing: {
      match: 'In Progress',
      title: `${scopeLabel} — Ongoing Work Report`,
      prefix: `SEEPL_${scopeLabel}_Ongoing_Work`,
    },
    Pending: {
      match: 'Pending',
      title: `${scopeLabel} — Pending Work Report`,
      prefix: `SEEPL_${scopeLabel}_Pending_Work`,
    },
  };
  const cfg = map[statusType] || map.All;
  const filteredUpdates = cfg.match ? updates.filter((u) => u.currentStatus === cfg.match) : updates;
  const filteredActivities = cfg.match ? activities.filter((a) => a.workStatus === cfg.match) : activities;
  exportUpdatesToPDF(filteredUpdates, cfg.title, cfg.prefix.replace(/\s+/g, '_'), filteredActivities);
}
