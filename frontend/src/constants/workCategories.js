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

export const ROLE_OPTIONS = [
  'Employee',
  'Department Head',
  'PD',
  'Plant Director',
  'JMD',
  'MD',
  'Management',
  'Admin',
];

export const EXECUTIVE_ROLES = [
  'MD',
  'JMD',
  'PD',
  'Plant Director',
  'Management',
  'Admin',
];

export function isExecutiveRole(role) {
  return EXECUTIVE_ROLES.includes(role);
}

export function getTodayDateISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
