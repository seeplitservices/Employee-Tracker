export const PROJECT_CATEGORIES = [
  'BOQ',
  'Quotation',
  'Material Supply',
  'Other',
];

export const GENERAL_CATEGORIES = [
  'Execution / Operations',
  'Planning & Coordination',
  'Quality & Testing',
  'Maintenance',
  'Documentation',
  'Client / Vendor Follow-up',
  'Other',
];

export function getCategoriesForDepartment(department) {
  if (String(department || '').trim().toLowerCase() === 'project') {
    return PROJECT_CATEGORIES;
  }
  return GENERAL_CATEGORIES;
}

export const STATUS_OPTIONS = ['Completed', 'In Progress', 'Pending'];

export const ROLE_OPTIONS = ['Employee', 'Admin'];

export const PRIORITY_OPTIONS = ['High', 'Medium', 'Low'];

export function isAdminRole(role) {
  return role === 'Admin';
}

export function getTodayDateISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '—';
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return timeStr;
  let h = parseInt(parts[0], 10);
  const m = parts[1];
  if (Number.isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}
