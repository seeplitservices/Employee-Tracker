import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generate and download a corporate PDF report for daily work updates.
 */
export function exportUpdatesToPDF(
  updates,
  title = 'Daily Work Report',
  filenamePrefix = 'SEEPL_Daily_Work_Report'
) {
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
  doc.text(`${title}  |  Generated: ${today}  |  Total Records: ${updates.length}`, 36, 43);

  const head = [[
    'Date & Time',
    'Employee',
    'Department',
    'Category',
    'Task Description',
    'Work Completed',
    'Work Pending',
    'Status',
  ]];

  const body = updates.map((u) => [
    `${u.submissionDate || ''}\n${u.submissionTime || ''}`,
    `${u.employeeName || ''}\n(${u.employeeId || ''})`,
    u.department || '',
    u.workCategory || '',
    u.taskDescription || '',
    u.workCompleted || '',
    u.workPending || '—',
    u.currentStatus === 'In Progress' ? 'Ongoing' : u.currentStatus || '',
  ]);

  autoTable(doc, {
    startY: 72,
    head,
    body,
    styles: { fontSize: 8, cellPadding: 5, overflow: 'linebreak' },
    headStyles: { fillColor: [15, 41, 74], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 36, right: 36 },
  });

  doc.save(`${filenamePrefix}_${today}.pdf`);
}

export function exportWorkByStatusPDF(updates, statusType, scopeLabel = 'Company') {
  const map = {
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
    All: {
      match: null,
      title: `${scopeLabel} — Daily Work Report`,
      prefix: `SEEPL_${scopeLabel}_Work_Report`,
    },
  };
  const cfg = map[statusType] || map.All;
  const filtered = cfg.match ? updates.filter((u) => u.currentStatus === cfg.match) : updates;
  exportUpdatesToPDF(filtered, cfg.title, cfg.prefix.replace(/\s+/g, '_'));
}
