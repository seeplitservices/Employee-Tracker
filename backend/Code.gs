/**
 * Saravanan Electricals & Engineering Pvt. Ltd. (SEEPL)
 * Employee Daily Work Tracking Application - Google Apps Script Backend
 *
 * Database: Google Sheets (5 tabs: Employees, Departments, Daily_Updates, Users, ToDo_List)
 * Roles: Admin, Employee (Only two login types)
 * Communication: JSON over HTTP (doGet / doPost with text/plain CORS-safe payload)
 */

const TIMEZONE = 'Asia/Kolkata';

const SHEETS = {
  EMPLOYEES: 'Employees',
  DEPARTMENTS: 'Departments',
  DAILY_UPDATES: 'Daily_Updates',
  USERS: 'Users',
  TODO_LIST: 'ToDo_List',
  DAILY_ACTIVITIES: 'Daily_Activities',
  WORK_PROGRESS_HISTORY: 'Work_Progress_History',
  MOM_REMINDERS: 'MOM_Reminders'
};

const HEADERS = {
  Employees: [
    'Employee ID',
    'Employee Name',
    'Department',
    'Designation',
    'Username',
    'Password Hash',
    'Reporting Manager',
    'Status'
  ],
  Departments: [
    'Department ID',
    'Department Name',
    'Department Head',
    'Status'
  ],
  Daily_Updates: [
    'Submission ID',
    'Submission Date',
    'Submission Time',
    'Employee ID',
    'Employee Name',
    'Department',
    'Work Category',
    'Task Description',
    'Work Completed',
    'Work Pending',
    'Current Status',
    'Remarks',
    "Tomorrow's Planned Work",
    'Management Comments',
    'Daily Updates Log'
  ],
  Users: [
    'User ID',
    'Username',
    'Password Hash',
    'Role',
    'Department',
    'Employee ID',
    'Account Status'
  ],
  ToDo_List: [
    'Todo ID',
    'Created Date',
    'Employee ID',
    'Employee Name',
    'Department',
    'Task Title',
    'Priority',
    'Due Date',
    'Status',
    'Notes',
    'Source Type',
    'Source Main ID',
    'Source FollowUp ID',
    'Source Title',
    'Category',
    'Reminder Date'
  ],
  Daily_Activities: [
    'Activity ID',
    'Employee ID',
    'Employee Name',
    'Department',
    'Work Title',
    'Work Description',
    'Work Status',
    'Start Date',
    'Start Time',
    'End Date',
    'End Time',
    'Total Duration',
    'Last Updated Date',
    'Last Updated Time',
    'Work Category'
  ],
  Work_Progress_History: [
    'Progress ID',
    'Activity ID',
    'Employee ID',
    'Progress Description',
    'Update Date',
    'Update Time'
  ],
  MOM_Reminders: [
    'Reminder ID',
    'MOM ID',
    'Action Point',
    'Assigned Employee ID',
    'Assigned Date',
    'Target Date',
    'Acknowledgement Status',
    'Task Status',
    'Discussion Point',
    'Assigned By'
  ]
};

const DEFAULT_DEPARTMENTS = [
  'Tendering',
  'Design',
  'Project',
  'Fabrication',
  'Powder Coating',
  'Wiring',
  'Assembly',
  'HR',
  'IT'
];

const VALID_STATUSES = ['Completed', 'In Progress', 'Pending'];
const VALID_ROLES = ['Admin', 'Employee'];
const OBSOLETE_DIRECTOR_ROLES = [
  'MD',
  'JMD',
  'PD',
  'Plant Director',
  'Business Development Director',
  'Management'
];

function isAdmin_(user) {
  return user && user['Role'] === 'Admin';
}

/**
 * HTTP GET handler - health check and basic metadata
 */
function doGet(e) {
  try {
    ensureDatabaseInitialized_();
    const action = (e && e.parameter && e.parameter.action) || 'health';
    if (action === 'health') {
      return jsonResponse_({
        success: true,
        message: 'SEEPL Daily Work Tracker API is running (Admin & Employee roles).',
        timestamp: Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX")
      });
    }
    return jsonResponse_({ success: false, error: 'Use POST for API operations.' });
  } catch (err) {
    return jsonResponse_({ success: false, error: err.message || 'Internal server error' });
  }
}

/**
 * HTTP POST handler - main API router
 */
function doPost(e) {
  REQUEST_SHEET_CACHE_ = {};
  try {
    ensureDatabaseInitialized_();

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ success: false, error: 'Empty request body.' });
    }

    let body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse_({ success: false, error: 'Invalid JSON payload.' });
    }

    const action = String(body.action || '').trim();
    if (!action) {
      return jsonResponse_({ success: false, error: 'Missing action parameter.' });
    }

    if (action === 'login') {
      return jsonResponse_(handleLogin_(body));
    }

    const session = verifyToken_(body.token);
    if (!session) {
      return jsonResponse_({ success: false, error: 'Unauthorized: Invalid or expired session.', code: 'UNAUTHORIZED' });
    }

    const activeUser = findUserById_(session.userId);
    if (!activeUser || activeUser['Account Status'] !== 'Active') {
      return jsonResponse_({ success: false, error: 'Account is inactive or not found.', code: 'UNAUTHORIZED' });
    }

    if (VALID_ROLES.indexOf(activeUser['Role']) === -1) {
      return jsonResponse_({ success: false, error: 'Unauthorized role. Only Admin and Employee accounts are permitted.', code: 'UNAUTHORIZED' });
    }

    switch (action) {
      case 'getProfile':
        return jsonResponse_(handleGetProfile_(activeUser));

      case 'getDepartments':
        return jsonResponse_(handleGetDepartments_(activeUser));

      case 'addDepartment':
        return jsonResponse_(handleAddDepartment_(activeUser, body));

      case 'updateDepartment':
        return jsonResponse_(handleUpdateDepartment_(activeUser, body));

      case 'deleteDepartment':
        return jsonResponse_(handleDeleteDepartment_(activeUser, body));

      case 'getEmployees':
        return jsonResponse_(handleGetEmployees_(activeUser, body));

      case 'addEmployee':
        return jsonResponse_(handleAddEmployee_(activeUser, body));

      case 'updateEmployee':
        return jsonResponse_(handleUpdateEmployee_(activeUser, body));

      case 'deleteEmployee':
        return jsonResponse_(handleDeleteEmployee_(activeUser, body));

      case 'submitDailyWork':
        return jsonResponse_(handleSubmitDailyWork_(activeUser, body));

      case 'updateDailyWork':
        return jsonResponse_(handleUpdateDailyWork_(activeUser, body));

      case 'getDailyUpdates':
        return jsonResponse_(handleGetDailyUpdates_(activeUser, body));

      case 'addManagementComment':
        return jsonResponse_(handleAddManagementComment_(activeUser, body));

      case 'getDashboardSummary':
        return jsonResponse_(handleGetDashboardSummary_(activeUser, body));

      case 'getTodos':
        return jsonResponse_(handleGetTodos_(activeUser, body));

      case 'addTodo':
        return jsonResponse_(handleAddTodo_(activeUser, body));

      case 'updateTodo':
        return jsonResponse_(handleUpdateTodo_(activeUser, body));

      case 'deleteTodo':
        return jsonResponse_(handleDeleteTodo_(activeUser, body));

      case 'pushToTodo':
        return jsonResponse_(handlePushToTodo_(activeUser, body));

      case 'getActivities':
        return jsonResponse_(handleGetActivities_(activeUser, body));

      case 'createActivity':
        return jsonResponse_(handleCreateActivity_(activeUser, body));

      case 'startActivity':
        return jsonResponse_(handleStartActivity_(activeUser, body));

      case 'updateActivityProgress':
        return jsonResponse_(handleUpdateActivityProgress_(activeUser, body));

      case 'endActivity':
        return jsonResponse_(handleEndActivity_(activeUser, body));

      case 'getMomReminders':
        return jsonResponse_(handleGetMomReminders_(activeUser, body));

      case 'addMomReminder':
        return jsonResponse_(handleAddMomReminder_(activeUser, body));

      case 'acknowledgeMomReminder':
        return jsonResponse_(handleAcknowledgeMomReminder_(activeUser, body));

      case 'getNotifications':
        return jsonResponse_(handleGetNotifications_(activeUser));

      case 'getDashboardBundle':
        return jsonResponse_(handleGetDashboardBundle_(activeUser));

      case 'deleteDailyUpdate':
        return jsonResponse_(handleDeleteDailyUpdate_(activeUser, body));

      case 'deleteActivity':
        return jsonResponse_(handleDeleteActivity_(activeUser, body));

      case 'deleteMomReminder':
        return jsonResponse_(handleDeleteMomReminder_(activeUser, body));

      default:
        return jsonResponse_({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ success: false, error: err.message || 'Internal server error' });
  }
}

/**
 * Manual setup & migration function - can be run directly from the Apps Script Editor
 */
function setupDatabase() {
  ensureDatabaseInitialized_();
  Logger.log('Database initialized and migrated successfully.');
}

/* ==========================================================================
 * DATABASE INITIALIZATION & ROLE MIGRATION
 * ========================================================================== */

function getSpreadsheet_() {
  const propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (propId) {
    return SpreadsheetApp.openById(propId);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    return active;
  }
  throw new Error('No Spreadsheet bound. Bind script to a Google Sheet or set SPREADSHEET_ID in Script Properties.');
}

function findSheetByName_(ss, targetName) {
  let sheet = ss.getSheetByName(targetName);
  if (sheet) return sheet;
  const lower = targetName.toLowerCase().trim();
  const all = ss.getSheets();
  for (var i = 0; i < all.length; i++) {
    if (all[i].getName().toLowerCase().trim() === lower) {
      return all[i];
    }
  }
  return null;
}

function ensureDatabaseInitialized_() {
  const ss = getSpreadsheet_();
  const props = PropertiesService.getScriptProperties();

  // Fast path: if all sheets already exist and AUTH_SECRET is set, skip lock
  const allExist = Object.keys(HEADERS).every(function (name) {
    return Boolean(findSheetByName_(ss, name));
  });
  if (allExist && props.getProperty('AUTH_SECRET')) {
    return;
  }

  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    if (!props.getProperty('AUTH_SECRET')) {
      props.setProperty('AUTH_SECRET', Utilities.getUuid() + '-' + Utilities.getUuid());
    }

    Object.keys(HEADERS).forEach(function (sheetName) {
      let sheet = findSheetByName_(ss, sheetName);
      if (!sheet) {
        try {
          sheet = ss.insertSheet(sheetName);
          SpreadsheetApp.flush();
        } catch (insertErr) {
          sheet = findSheetByName_(ss, sheetName);
          if (!sheet) throw insertErr;
        }
      }
      if (sheet.getLastRow() === 0) {
        const headers = HEADERS[sheetName];
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length)
          .setBackground('#0F294A')
          .setFontColor('#FFFFFF')
          .setFontWeight('bold');
        sheet.setFrozenRows(1);
      }
    });

    // Seed default departments if empty
    const deptSheet = findSheetByName_(ss, SHEETS.DEPARTMENTS);
    if (deptSheet && deptSheet.getLastRow() <= 1) {
      const deptRows = DEFAULT_DEPARTMENTS.map(function (name, idx) {
        const num = String(idx + 1).padStart(3, '0');
        return ['DEPT-' + num, name, '', 'Active'];
      });
      deptSheet.getRange(2, 1, deptRows.length, HEADERS.Departments.length).setValues(deptRows);
    }

    // Seed starter Admin and Employee accounts if Users sheet is empty
    const usersSheet = findSheetByName_(ss, SHEETS.USERS);
    const empSheet = findSheetByName_(ss, SHEETS.EMPLOYEES);
    if (usersSheet && usersSheet.getLastRow() <= 1) {
      const starterAccounts = [
        {
          userId: 'USR-001',
          empId: 'EMP-001',
          name: 'System Administrator',
          dept: 'IT',
          designation: 'Administrator',
          username: 'admin',
          password: 'Admin@123',
          role: 'Admin',
          manager: '-'
        },
        {
          userId: 'USR-002',
          empId: 'EMP-002',
          name: 'Arun Prakash',
          dept: 'Project',
          designation: 'Project Engineer',
          username: 'emp.project1',
          password: 'Emp@1234',
          role: 'Employee',
          manager: 'Admin'
        }
      ];

      const userRows = starterAccounts.map(function (acc) {
        return [
          acc.userId,
          acc.username,
          hashPassword_(acc.username, acc.password),
          acc.role,
          acc.dept,
          acc.empId,
          'Active'
        ];
      });
      usersSheet.getRange(2, 1, userRows.length, HEADERS.Users.length).setValues(userRows);

      if (empSheet && empSheet.getLastRow() <= 1) {
        const empRows = starterAccounts.map(function (acc) {
          return [
            acc.empId,
            acc.name,
            acc.dept,
            acc.designation,
            acc.username,
            hashPassword_(acc.username, acc.password),
            acc.manager,
            'Active'
          ];
        });
        empSheet.getRange(2, 1, empRows.length, HEADERS.Employees.length).setValues(empRows);
      }
    } else {
      migrateObsoleteRoles_(ss);
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Remove obsolete MD / PD / Business Development Director role records from Users
 * and convert Department Head roles to Employee, while preserving Daily_Updates history.
 */
function migrateObsoleteRoles_(ss) {
  const usersSheet = ss.getSheetByName(SHEETS.USERS);
  const empSheet = ss.getSheetByName(SHEETS.EMPLOYEES);
  const users = getSheetObjects_(SHEETS.USERS);
  const removedEmpIds = {};

  // Iterate bottom-up when deleting rows
  for (var i = users.length - 1; i >= 0; i--) {
    var u = users[i];
    var role = String(u['Role'] || '').trim();
    if (OBSOLETE_DIRECTOR_ROLES.indexOf(role) !== -1) {
      removedEmpIds[u['Employee ID']] = true;
      usersSheet.deleteRow(u._row);
    } else if (role === 'Department Head') {
      usersSheet.getRange(u._row, 4).setValue('Employee');
    }
  }

  // Remove only dummy starter MD/PD employee records if their user role was removed
  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  for (var j = employees.length - 1; j >= 0; j--) {
    var e = employees[j];
    var uname = String(e['Username'] || '').trim().toLowerCase();
    if (removedEmpIds[e['Employee ID']] && (uname === 'md' || uname === 'pd')) {
      empSheet.deleteRow(e._row);
    }
  }
}

/* ==========================================================================
 * AUTHENTICATION & SECURITY
 * ========================================================================== */

function hashPassword_(username, password) {
  const secret = PropertiesService.getScriptProperties().getProperty('AUTH_SECRET') || 'saravanan-default-secret';
  const input = String(username).toLowerCase().trim() + ':' + String(password) + ':' + secret;
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return bytesToHex_(digest);
}

function bytesToHex_(bytes) {
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function signToken_(payload) {
  const secret = PropertiesService.getScriptProperties().getProperty('AUTH_SECRET');
  const data = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  const sigBytes = Utilities.computeHmacSha256Signature(data, secret);
  const sig = Utilities.base64EncodeWebSafe(sigBytes);
  return data + '.' + sig;
}

function verifyToken_(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const data = parts[0];
  const sig = parts[1];
  const secret = PropertiesService.getScriptProperties().getProperty('AUTH_SECRET');
  const expectedSig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(data, secret));

  if (sig !== expectedSig) return null;

  try {
    const json = Utilities.newBlob(Utilities.base64DecodeWebSafe(data)).getDataAsString();
    const payload = JSON.parse(json);
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function handleLogin_(body) {
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!username || !password) {
    return { success: false, error: 'Username and password are required.' };
  }

  const users = getSheetObjects_(SHEETS.USERS);
  const user = users.find(function (u) {
    return String(u['Username']).trim().toLowerCase() === username;
  });

  if (!user) {
    return { success: false, error: 'Invalid username or password.' };
  }

  if (VALID_ROLES.indexOf(user['Role']) === -1) {
    return { success: false, error: 'This account role is no longer active. Contact Administrator.' };
  }

  if (user['Account Status'] !== 'Active') {
    return { success: false, error: 'Your account is inactive. Please contact the Administrator.' };
  }

  const expectedHash = hashPassword_(username, password);
  if (user['Password Hash'] !== expectedHash) {
    return { success: false, error: 'Invalid username or password.' };
  }

  const emp = findEmployeeById_(user['Employee ID']);
  const payload = {
    userId: user['User ID'],
    username: user['Username'],
    role: user['Role'],
    department: user['Department'],
    employeeId: user['Employee ID'],
    exp: Date.now() + 12 * 60 * 60 * 1000
  };

  const token = signToken_(payload);

  return {
    success: true,
    token: token,
    user: {
      userId: user['User ID'],
      username: user['Username'],
      role: user['Role'],
      department: user['Department'],
      employeeId: user['Employee ID'],
      employeeName: emp ? emp['Employee Name'] : user['Username'],
      designation: emp ? emp['Designation'] : user['Role'],
      reportingManager: emp ? emp['Reporting Manager'] : ''
    }
  };
}

function handleGetProfile_(user) {
  const emp = findEmployeeById_(user['Employee ID']);
  return {
    success: true,
    user: {
      userId: user['User ID'],
      username: user['Username'],
      role: user['Role'],
      department: user['Department'],
      employeeId: user['Employee ID'],
      employeeName: emp ? emp['Employee Name'] : user['Username'],
      designation: emp ? emp['Designation'] : user['Role'],
      reportingManager: emp ? emp['Reporting Manager'] : ''
    }
  };
}

/* ==========================================================================
 * DEPARTMENTS
 * ========================================================================== */

function handleGetDepartments_(user) {
  const depts = getSheetObjects_(SHEETS.DEPARTMENTS).map(function (d) {
    return {
      departmentId: d['Department ID'],
      departmentName: d['Department Name'],
      departmentHead: d['Department Head'],
      status: d['Status']
    };
  });

  if (!isAdmin_(user)) {
    return {
      success: true,
      departments: depts.filter(function (d) {
        return d.departmentName === user['Department'];
      })
    };
  }

  return { success: true, departments: depts };
}

function handleAddDepartment_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can add departments.' };
  }

  const name = String(body.departmentName || '').trim();
  const head = String(body.departmentHead || '').trim();
  if (!name) {
    return { success: false, error: 'Department Name is required.' };
  }

  const existing = getSheetObjects_(SHEETS.DEPARTMENTS);
  const dup = existing.find(function (d) {
    return String(d['Department Name']).trim().toLowerCase() === name.toLowerCase();
  });
  if (dup) {
    return { success: false, error: 'Department already exists.' };
  }

  const nextNum = String(existing.length + 1).padStart(3, '0');
  const deptId = 'DEPT-' + nextNum;

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DEPARTMENTS);
  sheet.appendRow([deptId, name, head, 'Active']);

  return {
    success: true,
    department: {
      departmentId: deptId,
      departmentName: name,
      departmentHead: head,
      status: 'Active'
    }
  };
}

function handleUpdateDepartment_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can update departments.' };
  }

  const departmentId = String(body.departmentId || '').trim();
  if (!departmentId) {
    return { success: false, error: 'Department ID is required.' };
  }

  const ss = getSpreadsheet_();
  const deptSheet = ss.getSheetByName(SHEETS.DEPARTMENTS);
  const depts = getSheetObjects_(SHEETS.DEPARTMENTS);
  const target = depts.find(function (d) { return d['Department ID'] === departmentId; });
  if (!target) {
    return { success: false, error: 'Department not found.' };
  }

  const oldName = String(target['Department Name'] || '').trim();
  const newName = body.departmentName !== undefined ? String(body.departmentName).trim() : oldName;
  const newHead = body.departmentHead !== undefined ? String(body.departmentHead).trim() : String(target['Department Head'] || '');
  const newStatus = body.status !== undefined ? String(body.status).trim() : String(target['Status'] || 'Active');

  if (!newName) {
    return { success: false, error: 'Department Name cannot be empty.' };
  }

  if (newName.toLowerCase() !== oldName.toLowerCase()) {
    const dup = depts.find(function (d) {
      return d['Department ID'] !== departmentId &&
        String(d['Department Name']).trim().toLowerCase() === newName.toLowerCase();
    });
    if (dup) {
      return { success: false, error: 'Another department with this name already exists.' };
    }
  }

  deptSheet.getRange(target._row, 2).setValue(newName);
  deptSheet.getRange(target._row, 3).setValue(newHead);
  deptSheet.getRange(target._row, 4).setValue(newStatus);

  if (newName !== oldName) {
    const empSheet = ss.getSheetByName(SHEETS.EMPLOYEES);
    getSheetObjects_(SHEETS.EMPLOYEES).forEach(function (e) {
      if (String(e['Department']).trim() === oldName) {
        empSheet.getRange(e._row, 3).setValue(newName);
      }
    });

    const usersSheet = ss.getSheetByName(SHEETS.USERS);
    getSheetObjects_(SHEETS.USERS).forEach(function (u) {
      if (String(u['Department']).trim() === oldName) {
        usersSheet.getRange(u._row, 5).setValue(newName);
      }
    });

    const updatesSheet = ss.getSheetByName(SHEETS.DAILY_UPDATES);
    getSheetObjects_(SHEETS.DAILY_UPDATES).forEach(function (r) {
      if (String(r['Department']).trim() === oldName) {
        updatesSheet.getRange(r._row, 6).setValue(newName);
      }
    });

    const todoSheet = ss.getSheetByName(SHEETS.TODO_LIST);
    getSheetObjects_(SHEETS.TODO_LIST).forEach(function (t) {
      if (String(t['Department']).trim() === oldName) {
        todoSheet.getRange(t._row, 5).setValue(newName);
      }
    });
  }

  return {
    success: true,
    department: {
      departmentId: departmentId,
      departmentName: newName,
      departmentHead: newHead,
      status: newStatus
    }
  };
}

function handleDeleteDepartment_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can delete departments.' };
  }

  const departmentId = String(body.departmentId || '').trim();
  if (!departmentId) {
    return { success: false, error: 'Department ID is required.' };
  }

  const ss = getSpreadsheet_();
  const deptSheet = ss.getSheetByName(SHEETS.DEPARTMENTS);
  const depts = getSheetObjects_(SHEETS.DEPARTMENTS);
  const target = depts.find(function (d) { return d['Department ID'] === departmentId; });
  if (!target) {
    return { success: false, error: 'Department not found.' };
  }

  const deptName = String(target['Department Name'] || '').trim();
  const assignedEmployees = getSheetObjects_(SHEETS.EMPLOYEES).filter(function (e) {
    return String(e['Department']).trim() === deptName;
  });
  if (assignedEmployees.length > 0) {
    return {
      success: false,
      error: 'Cannot delete "' + deptName + '" because ' + assignedEmployees.length + ' employee(s) are assigned to it. Reassign or delete those employees first.'
    };
  }

  deptSheet.deleteRow(target._row);
  return { success: true, message: 'Department deleted successfully.' };
}

/* ==========================================================================
 * EMPLOYEES
 * ========================================================================== */

function handleGetEmployees_(user, body) {
  const filterDept = String((body && body.department) || '').trim();

  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  const users = getSheetObjects_(SHEETS.USERS);
  const userRoleMap = {};
  users.forEach(function (u) {
    userRoleMap[u['Employee ID']] = u['Role'];
  });

  let filtered = employees.map(function (e) {
    return {
      employeeId: e['Employee ID'],
      employeeName: e['Employee Name'],
      department: e['Department'],
      designation: e['Designation'],
      username: e['Username'],
      reportingManager: e['Reporting Manager'],
      status: e['Status'],
      role: userRoleMap[e['Employee ID']] || 'Employee'
    };
  });

  if (!isAdmin_(user)) {
    filtered = filtered.filter(function (e) {
      return e.employeeId === user['Employee ID'];
    });
  } else if (filterDept && filterDept !== 'All') {
    filtered = filtered.filter(function (e) {
      return e.department === filterDept;
    });
  }

  return { success: true, employees: filtered };
}

function handleAddEmployee_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can add employees.' };
  }

  const employeeName = String(body.employeeName || '').trim();
  const department = String(body.department || '').trim();
  const designation = String(body.designation || '').trim();
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  const reportingManager = String(body.reportingManager || '').trim();
  const role = String(body.role || 'Employee').trim();

  if (!employeeName || !department || !designation || !username || !password) {
    return { success: false, error: 'Employee Name, Department, Designation, Username, and Password are required.' };
  }
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }
  if (VALID_ROLES.indexOf(role) === -1) {
    return { success: false, error: 'Invalid role. Only Admin and Employee are allowed.' };
  }

  const users = getSheetObjects_(SHEETS.USERS);
  const employees = getSheetObjects_(SHEETS.EMPLOYEES);

  const dupUser = users.find(function (u) {
    return String(u['Username']).trim().toLowerCase() === username;
  });
  if (dupUser) {
    return { success: false, error: 'Username already exists.' };
  }

  const empId = 'EMP-' + String(employees.length + 1).padStart(3, '0');
  const userId = 'USR-' + String(users.length + 1).padStart(3, '0');
  const pwHash = hashPassword_(username, password);

  const ss = getSpreadsheet_();
  ss.getSheetByName(SHEETS.EMPLOYEES).appendRow([
    empId,
    employeeName,
    department,
    designation,
    username,
    pwHash,
    reportingManager,
    'Active'
  ]);

  ss.getSheetByName(SHEETS.USERS).appendRow([
    userId,
    username,
    pwHash,
    role,
    department,
    empId,
    'Active'
  ]);

  return {
    success: true,
    employee: {
      employeeId: empId,
      employeeName: employeeName,
      department: department,
      designation: designation,
      username: username,
      reportingManager: reportingManager,
      status: 'Active',
      role: role
    }
  };
}

function handleUpdateEmployee_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can update employees.' };
  }

  const employeeId = String(body.employeeId || '').trim();
  if (!employeeId) {
    return { success: false, error: 'Employee ID is required.' };
  }

  const ss = getSpreadsheet_();
  const empSheet = ss.getSheetByName(SHEETS.EMPLOYEES);
  const usersSheet = ss.getSheetByName(SHEETS.USERS);

  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  const emp = employees.find(function (e) { return e['Employee ID'] === employeeId; });
  if (!emp) {
    return { success: false, error: 'Employee not found.' };
  }

  const users = getSheetObjects_(SHEETS.USERS);
  const usr = users.find(function (u) { return u['Employee ID'] === employeeId; });

  const oldUsername = String(emp['Username'] || '').trim().toLowerCase();
  const newUsername = body.username !== undefined ? String(body.username).trim().toLowerCase() : oldUsername;
  if (!newUsername) {
    return { success: false, error: 'Username cannot be empty.' };
  }

  const usernameChanged = newUsername !== oldUsername;
  if (usernameChanged) {
    const dupUser = users.find(function (u) {
      return String(u['Username']).trim().toLowerCase() === newUsername && u['Employee ID'] !== employeeId;
    });
    if (dupUser) {
      return { success: false, error: 'Username already exists.' };
    }
    if (!body.newPassword || String(body.newPassword).length < 6) {
      return { success: false, error: 'Please enter a new password (min 6 characters) when changing username.' };
    }
  }

  if (body.newPassword && String(body.newPassword).length < 6) {
    return { success: false, error: 'New password must be at least 6 characters.' };
  }

  if (body.role && VALID_ROLES.indexOf(body.role) === -1) {
    return { success: false, error: 'Invalid role. Only Admin and Employee are allowed.' };
  }

  const newName = body.employeeName !== undefined ? String(body.employeeName).trim() : emp['Employee Name'];
  const newDept = body.department !== undefined ? String(body.department).trim() : emp['Department'];
  const newDesig = body.designation !== undefined ? String(body.designation).trim() : emp['Designation'];
  const newManager = body.reportingManager !== undefined ? String(body.reportingManager).trim() : emp['Reporting Manager'];
  const newStatus = body.status !== undefined ? String(body.status).trim() : emp['Status'];

  empSheet.getRange(emp._row, 2).setValue(newName);
  empSheet.getRange(emp._row, 3).setValue(newDept);
  empSheet.getRange(emp._row, 4).setValue(newDesig);
  empSheet.getRange(emp._row, 5).setValue(newUsername);
  empSheet.getRange(emp._row, 7).setValue(newManager);
  empSheet.getRange(emp._row, 8).setValue(newStatus);

  if (usr) {
    usersSheet.getRange(usr._row, 2).setValue(newUsername);
    if (body.role && VALID_ROLES.indexOf(body.role) !== -1) {
      usersSheet.getRange(usr._row, 4).setValue(body.role);
    }
    usersSheet.getRange(usr._row, 5).setValue(newDept);
    usersSheet.getRange(usr._row, 7).setValue(newStatus);

    if (body.newPassword && String(body.newPassword).length >= 6) {
      const pwHash = hashPassword_(newUsername, String(body.newPassword));
      usersSheet.getRange(usr._row, 3).setValue(pwHash);
      empSheet.getRange(emp._row, 6).setValue(pwHash);
    }
  }

  return { success: true, message: 'Employee updated successfully.' };
}

function handleDeleteEmployee_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can delete employees.' };
  }

  const employeeId = String(body.employeeId || '').trim();
  if (!employeeId) {
    return { success: false, error: 'Employee ID is required.' };
  }
  if (employeeId === user['Employee ID']) {
    return { success: false, error: 'You cannot delete your own active Admin account.' };
  }

  const ss = getSpreadsheet_();
  const empSheet = ss.getSheetByName(SHEETS.EMPLOYEES);
  const usersSheet = ss.getSheetByName(SHEETS.USERS);

  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  const emp = employees.find(function (e) { return e['Employee ID'] === employeeId; });
  if (!emp) {
    return { success: false, error: 'Employee not found.' };
  }

  empSheet.deleteRow(emp._row);

  const users = getSheetObjects_(SHEETS.USERS);
  const usr = users.find(function (u) { return u['Employee ID'] === employeeId; });
  if (usr) {
    usersSheet.deleteRow(usr._row);
  }

  return { success: true, message: 'Employee deleted successfully.' };
}

/* ==========================================================================
 * DAILY WORK UPDATES
 * ========================================================================== */

function ensureDailyUpdatesHeaders_(ss) {
  const sheet = findSheetByName_(ss, SHEETS.DAILY_UPDATES);
  if (!sheet) return;
  const expected = HEADERS.Daily_Updates;
  const lastCol = sheet.getLastColumn();
  if (lastCol > 0 && lastCol < expected.length) {
    const missing = expected.slice(lastCol);
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing])
      .setBackground('#0F294A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
  }
}

function handleSubmitDailyWork_(user, body) {
  if (isAdmin_(user)) {
    return {
      success: false,
      error: 'Admin accounts do not submit employee daily work updates.'
    };
  }
  const emp = findEmployeeById_(user['Employee ID']);
  const empName = emp ? emp['Employee Name'] : user['Username'];
  const department = user['Department'];

  const workCategory = String(body.workCategory || '').trim();
  const taskDescription = String(body.taskDescription || '').trim();
  const workCompleted = String(body.workCompleted || '').trim();
  const workPending = String(body.workPending || '').trim();
  const currentStatus = String(body.currentStatus || '').trim();
  const remarks = String(body.remarks || '').trim();
  const tomorrowPlan = String(body.tomorrowsPlannedWork || '').trim();

  if (!workCategory || !taskDescription || !workCompleted || !currentStatus) {
    return {
      success: false,
      error: 'Work Category, Task Description, Work Completed Today, and Current Status are required.'
    };
  }
  if (VALID_STATUSES.indexOf(currentStatus) === -1) {
    return { success: false, error: 'Current Status must be Completed, In Progress, or Pending.' };
  }

  const now = new Date();
  const customDate = String(body.submissionDate || '').trim();
  const subDate = /^\d{4}-\d{2}-\d{2}$/.test(customDate)
    ? customDate
    : Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const subTime = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
  const subId = 'SUB-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  const ss = getSpreadsheet_();
  ensureDailyUpdatesHeaders_(ss);
  const sheet = findSheetByName_(ss, SHEETS.DAILY_UPDATES);
  const initialLogLine = '[' + subDate + ' ' + subTime + '] [' + currentStatus + '] ' + workCompleted;
  sheet.appendRow([
    subId,
    subDate,
    subTime,
    user['Employee ID'],
    empName,
    department,
    workCategory,
    taskDescription,
    workCompleted,
    workPending,
    currentStatus,
    remarks,
    tomorrowPlan,
    '',
    initialLogLine
  ]);

  const initialEntry = appendProgressHistory_(
    subId,
    user['Employee ID'],
    '[' + currentStatus + '] ' + workCompleted,
    subDate,
    subTime
  );
  REQUEST_SHEET_CACHE_ = {};

  return {
    success: true,
    submission: {
      submissionId: subId,
      submissionDate: subDate,
      submissionTime: subTime,
      employeeId: user['Employee ID'],
      employeeName: empName,
      department: department,
      workCategory: workCategory,
      taskDescription: taskDescription,
      workCompleted: workCompleted,
      workPending: workPending,
      currentStatus: currentStatus,
      remarks: remarks,
      tomorrowsPlannedWork: tomorrowPlan,
      managementComments: '',
      updateHistory: [initialEntry]
    }
  };
}

function handleUpdateDailyWork_(user, body) {
  const submissionId = String(body.submissionId || '').trim();
  if (!submissionId) {
    return { success: false, error: 'Submission ID is required.' };
  }

  const ss = getSpreadsheet_();
  const sheet = findSheetByName_(ss, SHEETS.DAILY_UPDATES);
  const rows = getSheetObjects_(SHEETS.DAILY_UPDATES);
  const target = rows.find(function (r) { return r['Submission ID'] === submissionId; });
  if (!target) {
    return { success: false, error: 'Daily work update not found.' };
  }

  if (!isAdmin_(user) && target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only update your own work entries.' };
  }

  const workCategory = body.workCategory !== undefined ? String(body.workCategory).trim() : String(target['Work Category'] || '');
  const taskDescription = body.taskDescription !== undefined ? String(body.taskDescription).trim() : String(target['Task Description'] || '');
  const workCompleted = body.workCompleted !== undefined ? String(body.workCompleted).trim() : String(target['Work Completed'] || '');
  const workPending = body.workPending !== undefined ? String(body.workPending).trim() : String(target['Work Pending'] || '');
  const currentStatus = body.currentStatus !== undefined ? String(body.currentStatus).trim() : String(target['Current Status'] || '');
  const remarks = body.remarks !== undefined ? String(body.remarks).trim() : String(target['Remarks'] || '');
  const tomorrowPlan = body.tomorrowsPlannedWork !== undefined ? String(body.tomorrowsPlannedWork).trim() : String(target["Tomorrow's Planned Work"] || '');

  if (!workCategory || !taskDescription || !workCompleted || !currentStatus) {
    return { success: false, error: 'Work Category, Task Description, Work Completed Today, and Current Status are required.' };
  }
  if (VALID_STATUSES.indexOf(currentStatus) === -1) {
    return { success: false, error: 'Current Status must be Completed, In Progress, or Pending.' };
  }

  const now = new Date();
  const customDate = String(body.submissionDate || '').trim();
  const subDate = /^\d{4}-\d{2}-\d{2}$/.test(customDate)
    ? customDate
    : formatDateCell_(target['Submission Date']);
  const subTime = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');

  sheet.getRange(target._row, 2).setValue(subDate);
  sheet.getRange(target._row, 3).setValue(subTime);
  sheet.getRange(target._row, 7).setValue(workCategory);
  sheet.getRange(target._row, 8).setValue(taskDescription);
  sheet.getRange(target._row, 9).setValue(workCompleted);
  sheet.getRange(target._row, 10).setValue(workPending);
  sheet.getRange(target._row, 11).setValue(currentStatus);
  sheet.getRange(target._row, 12).setValue(remarks);
  sheet.getRange(target._row, 13).setValue(tomorrowPlan);

  const progressNote = String(body.progressNote || '').trim();
  const updDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.updateDate || '').trim())
    ? String(body.updateDate).trim()
    : Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const updTime = /^\d{2}:\d{2}(:\d{2})?$/.test(String(body.updateTime || '').trim())
    ? (String(body.updateTime).trim().length === 5 ? String(body.updateTime).trim() + ':00' : String(body.updateTime).trim())
    : subTime;
  const logDesc = '[' + currentStatus + '] ' + (progressNote || workCompleted);
  appendProgressHistory_(submissionId, target['Employee ID'], logDesc, updDate, updTime);

  ensureDailyUpdatesHeaders_(ss);
  const newLogLine = '[' + updDate + ' ' + updTime + '] ' + logDesc;
  const existingLog = String(target['Daily Updates Log'] || '').trim();
  const combinedLog = existingLog ? existingLog + '\n' + newLogLine : newLogLine;
  sheet.getRange(target._row, 15).setValue(combinedLog);

  if (currentStatus === 'Completed') {
    const todoSheet = findSheetByName_(ss, SHEETS.TODO_LIST);
    if (todoSheet) {
      getSheetObjects_(SHEETS.TODO_LIST).forEach(function (t) {
        if (String(t['Source Main ID'] || '') === submissionId && t['Status'] !== 'Completed') {
          todoSheet.getRange(t._row, 9).setValue('Completed');
        }
      });
    }
  }

  REQUEST_SHEET_CACHE_ = {};

  return {
    success: true,
    submission: {
      submissionId: submissionId,
      submissionDate: subDate,
      submissionTime: subTime,
      employeeId: target['Employee ID'],
      employeeName: target['Employee Name'],
      department: target['Department'],
      workCategory: workCategory,
      taskDescription: taskDescription,
      workCompleted: workCompleted,
      workPending: workPending,
      currentStatus: currentStatus,
      remarks: remarks,
      tomorrowsPlannedWork: tomorrowPlan,
      managementComments: target['Management Comments'] || ''
    }
  };
}

function handleGetDailyUpdates_(user, body) {
  const filterDate = String((body && body.date) || '').trim();
  const filterDept = String((body && body.department) || '').trim();
  const filterEmpId = String((body && body.employeeId) || '').trim();
  const filterStatus = String((body && body.status) || '').trim();

  const rows = getSheetObjects_(SHEETS.DAILY_UPDATES);
  const historyRows = getSheetObjects_(SHEETS.WORK_PROGRESS_HISTORY);
  const historyMap = {};
  historyRows.forEach(function (h) {
    const refId = h['Activity ID'];
    if (!historyMap[refId]) historyMap[refId] = [];
    historyMap[refId].push({
      progressId: h['Progress ID'],
      activityId: refId,
      employeeId: h['Employee ID'],
      progressDescription: h['Progress Description'],
      updateDate: formatDateCell_(h['Update Date']),
      updateTime: formatTimeCell_(h['Update Time'])
    });
  });

  let mapped = rows.map(function (r) {
    return {
      submissionId: r['Submission ID'],
      submissionDate: formatDateCell_(r['Submission Date']),
      submissionTime: formatTimeCell_(r['Submission Time']),
      employeeId: r['Employee ID'],
      employeeName: r['Employee Name'],
      department: r['Department'],
      workCategory: r['Work Category'],
      taskDescription: r['Task Description'],
      workCompleted: r['Work Completed'],
      workPending: r['Work Pending'],
      currentStatus: r['Current Status'],
      remarks: r['Remarks'],
      tomorrowsPlannedWork: r["Tomorrow's Planned Work"],
      managementComments: r['Management Comments'],
      updateHistory: historyMap[r['Submission ID']] || []
    };
  });

  if (!isAdmin_(user)) {
    mapped = mapped.filter(function (r) {
      return r.employeeId === user['Employee ID'];
    });
  } else {
    if (filterDept && filterDept !== 'All') {
      mapped = mapped.filter(function (r) {
        return r.department === filterDept;
      });
    }
    if (filterEmpId && filterEmpId !== 'All') {
      mapped = mapped.filter(function (r) {
        return r.employeeId === filterEmpId;
      });
    }
  }

  if (filterDate) {
    mapped = mapped.filter(function (r) {
      return r.submissionDate === filterDate;
    });
  }
  if (filterStatus && filterStatus !== 'All') {
    mapped = mapped.filter(function (r) {
      return r.currentStatus === filterStatus;
    });
  }

  mapped.sort(function (a, b) {
    const keyA = a.submissionDate + ' ' + a.submissionTime;
    const keyB = b.submissionDate + ' ' + b.submissionTime;
    return keyB.localeCompare(keyA);
  });

  return { success: true, updates: mapped };
}

function handleAddManagementComment_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can add review comments.' };
  }

  const submissionId = String(body.submissionId || '').trim();
  const comment = String(body.comment || '').trim();
  if (!submissionId || !comment) {
    return { success: false, error: 'Submission ID and comment are required.' };
  }

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_UPDATES);
  const rows = getSheetObjects_(SHEETS.DAILY_UPDATES);
  const target = rows.find(function (r) {
    return r['Submission ID'] === submissionId;
  });

  if (!target) {
    return { success: false, error: 'Submission not found.' };
  }

  const emp = findEmployeeById_(user['Employee ID']);
  const authorName = emp ? emp['Employee Name'] : user['Username'];
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm');
  const formattedComment = '[Admin - ' + authorName + ' (' + stamp + ')]: ' + comment;

  const existing = String(target['Management Comments'] || '').trim();
  const combined = existing ? existing + '\n' + formattedComment : formattedComment;

  sheet.getRange(target._row, 14).setValue(combined);

  return {
    success: true,
    submissionId: submissionId,
    managementComments: combined
  };
}

function handleGetDashboardSummary_(user, body) {
  const targetDate = String((body && body.date) || '').trim() ||
    Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const filterDept = String((body && body.department) || '').trim();

  const users = getSheetObjects_(SHEETS.USERS);
  const userRoleMap = {};
  users.forEach(function (u) {
    userRoleMap[u['Employee ID']] = u['Role'];
  });

  const activeReportingEmployees = getSheetObjects_(SHEETS.EMPLOYEES).filter(function (e) {
    if (e['Status'] !== 'Active') return false;
    return (userRoleMap[e['Employee ID']] || 'Employee') === 'Employee';
  });

  const allUpdates = getSheetObjects_(SHEETS.DAILY_UPDATES);

  let scopedEmployees = activeReportingEmployees;
  if (!isAdmin_(user)) {
    scopedEmployees = activeReportingEmployees.filter(function (e) {
      return e['Employee ID'] === user['Employee ID'];
    });
  } else if (filterDept && filterDept !== 'All') {
    scopedEmployees = activeReportingEmployees.filter(function (e) {
      return e['Department'] === filterDept;
    });
  }

  const dateUpdates = allUpdates.filter(function (u) {
    const d = formatDateCell_(u['Submission Date']);
    if (d !== targetDate) return false;
    if (!isAdmin_(user)) return u['Employee ID'] === user['Employee ID'];
    if (filterDept && filterDept !== 'All') return u['Department'] === filterDept;
    return true;
  });

  const submittedEmpIds = {};
  let completed = 0;
  let ongoing = 0;
  let pending = 0;

  dateUpdates.forEach(function (u) {
    submittedEmpIds[u['Employee ID']] = true;
    if (u['Current Status'] === 'Completed') completed++;
    else if (u['Current Status'] === 'In Progress') ongoing++;
    else if (u['Current Status'] === 'Pending') pending++;
  });

  const notSubmittedEmployees = scopedEmployees
    .filter(function (e) {
      return !submittedEmpIds[e['Employee ID']];
    })
    .map(function (e) {
      return {
        employeeId: e['Employee ID'],
        employeeName: e['Employee Name'],
        department: e['Department'],
        designation: e['Designation']
      };
    });

  const deptCounts = {};
  activeReportingEmployees.forEach(function (e) {
    const dept = e['Department'] || 'Unassigned';
    deptCounts[dept] = (deptCounts[dept] || 0) + 1;
  });

  return {
    success: true,
    summary: {
      date: targetDate,
      totalEmployees: scopedEmployees.length,
      todaySubmissions: dateUpdates.length,
      submittedEmployeesCount: Object.keys(submittedEmpIds).length,
      notSubmittedCount: notSubmittedEmployees.length,
      notSubmittedEmployees: notSubmittedEmployees,
      completedTasks: completed,
      inProgressTasks: ongoing,
      pendingTasks: pending,
      departmentCounts: deptCounts
    }
  };
}

/* ==========================================================================
 * TO-DO LIST
 * ========================================================================== */

function ensureToDoHeaders_(ss) {
  const sheet = findSheetByName_(ss, SHEETS.TODO_LIST);
  if (!sheet) return;
  const expected = HEADERS.ToDo_List;
  const lastCol = sheet.getLastColumn();
  if (lastCol > 0 && lastCol < expected.length) {
    const missing = expected.slice(lastCol);
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing])
      .setBackground('#0F294A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
  }
}

function handleGetTodos_(user, body) {
  const filterDept = String((body && body.department) || '').trim();
  const filterEmpId = String((body && body.employeeId) || '').trim();
  const filterStatus = String((body && body.status) || '').trim();

  const rows = getSheetObjects_(SHEETS.TODO_LIST);
  let mapped = rows.map(function (r) {
    return {
      todoId: r['Todo ID'],
      createdDate: formatDateCell_(r['Created Date']),
      employeeId: r['Employee ID'],
      employeeName: r['Employee Name'],
      department: r['Department'],
      taskTitle: r['Task Title'],
      priority: r['Priority'] || 'Medium',
      dueDate: formatDateCell_(r['Due Date']),
      status: r['Status'] || 'Pending',
      notes: r['Notes'] || '',
      sourceType: String(r['Source Type'] || 'Manual'),
      sourceMainId: String(r['Source Main ID'] || ''),
      sourceFollowUpId: String(r['Source FollowUp ID'] || ''),
      sourceTitle: String(r['Source Title'] || ''),
      category: String(r['Category'] || ''),
      reminderDate: formatDateCell_(r['Reminder Date'])
    };
  });

  if (!isAdmin_(user)) {
    mapped = mapped.filter(function (t) {
      return t.employeeId === user['Employee ID'];
    });
  } else {
    if (filterDept && filterDept !== 'All') {
      mapped = mapped.filter(function (t) { return t.department === filterDept; });
    }
    if (filterEmpId && filterEmpId !== 'All') {
      mapped = mapped.filter(function (t) { return t.employeeId === filterEmpId; });
    }
  }

  if (filterStatus && filterStatus !== 'All') {
    mapped = mapped.filter(function (t) { return t.status === filterStatus; });
  }

  mapped.reverse();
  return { success: true, todos: mapped };
}

function handleAddTodo_(user, body) {
  const taskTitle = String(body.taskTitle || '').trim();
  if (!taskTitle) {
    return { success: false, error: 'Task Title is required.' };
  }

  const ss = getSpreadsheet_();
  ensureToDoHeaders_(ss);
  const priority = String(body.priority || 'Medium').trim();
  const dueDate = String(body.dueDate || '').trim();
  const status = String(body.status || 'Pending').trim();
  const notes = String(body.notes || '').trim();
  const reminderDate = String(body.reminderDate || '').trim();
  const category = String(body.category || '').trim();

  const emp = findEmployeeById_(user['Employee ID']);
  const empName = emp ? emp['Employee Name'] : user['Username'];
  const now = new Date();
  const createdDate = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const todoId = 'TODO-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  const sheet = findSheetByName_(ss, SHEETS.TODO_LIST);
  sheet.appendRow([
    todoId,
    createdDate,
    user['Employee ID'],
    empName,
    user['Department'],
    taskTitle,
    priority,
    dueDate,
    status,
    notes,
    'Manual',
    '',
    '',
    '',
    category,
    reminderDate
  ]);
  REQUEST_SHEET_CACHE_ = {};

  return {
    success: true,
    todo: {
      todoId: todoId,
      createdDate: createdDate,
      employeeId: user['Employee ID'],
      employeeName: empName,
      department: user['Department'],
      taskTitle: taskTitle,
      priority: priority,
      dueDate: dueDate,
      status: status,
      notes: notes,
      sourceType: 'Manual',
      sourceMainId: '',
      sourceFollowUpId: '',
      sourceTitle: '',
      category: category,
      reminderDate: reminderDate
    }
  };
}

function handlePushToTodo_(user, body) {
  const sourceType = String(body.sourceType || 'MainWork').trim(); // 'MainWork' | 'FollowUp'
  const sourceMainId = String(body.sourceMainId || '').trim();
  const sourceFollowUpId = String(body.sourceFollowUpId || '').trim();
  const sourceTitle = String(body.sourceTitle || '').trim();
  const taskTitle = String(body.taskTitle || sourceTitle || '').trim();
  const category = String(body.category || '').trim();
  const notes = String(body.notes || '').trim();
  const dueDate = String(body.dueDate || Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd')).trim();
  const priority = String(body.priority || 'Medium').trim();
  const status = String(body.status || 'Pending').trim();
  const reminderDate = String(body.reminderDate || '').trim();

  if (!sourceMainId || !taskTitle) {
    return { success: false, error: 'Source work ID and title are required to push to To-Do.' };
  }

  const ss = getSpreadsheet_();
  ensureToDoHeaders_(ss);
  const sheet = findSheetByName_(ss, SHEETS.TODO_LIST);
  const rows = getSheetObjects_(SHEETS.TODO_LIST);

  // Prevent duplicates: check existing To-Do for same employee + main ID + follow-up ID
  const existing = rows.find(function (r) {
    return (
      String(r['Employee ID']) === user['Employee ID'] &&
      String(r['Source Main ID'] || '') === sourceMainId &&
      String(r['Source FollowUp ID'] || '') === sourceFollowUpId
    );
  });

  if (existing) {
    sheet.getRange(existing._row, 6).setValue(taskTitle);
    sheet.getRange(existing._row, 8).setValue(dueDate);
    sheet.getRange(existing._row, 10).setValue(notes);
    sheet.getRange(existing._row, 14).setValue(sourceTitle);
    sheet.getRange(existing._row, 15).setValue(category);
    if (reminderDate) sheet.getRange(existing._row, 16).setValue(reminderDate);
    REQUEST_SHEET_CACHE_ = {};

    return {
      success: true,
      updated: true,
      todo: {
        todoId: existing['Todo ID'],
        createdDate: formatDateCell_(existing['Created Date']),
        employeeId: existing['Employee ID'],
        employeeName: existing['Employee Name'],
        department: existing['Department'],
        taskTitle: taskTitle,
        priority: existing['Priority'] || 'Medium',
        dueDate: dueDate,
        status: existing['Status'] || 'Pending',
        notes: notes,
        sourceType: sourceType,
        sourceMainId: sourceMainId,
        sourceFollowUpId: sourceFollowUpId,
        sourceTitle: sourceTitle,
        category: category,
        reminderDate: reminderDate || formatDateCell_(existing['Reminder Date'])
      }
    };
  }

  const emp = findEmployeeById_(user['Employee ID']);
  const empName = emp ? emp['Employee Name'] : user['Username'];
  const now = new Date();
  const createdDate = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const todoId = 'TODO-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  sheet.appendRow([
    todoId,
    createdDate,
    user['Employee ID'],
    empName,
    user['Department'],
    taskTitle,
    priority,
    dueDate,
    status,
    notes,
    sourceType,
    sourceMainId,
    sourceFollowUpId,
    sourceTitle,
    category,
    reminderDate
  ]);
  REQUEST_SHEET_CACHE_ = {};

  return {
    success: true,
    created: true,
    todo: {
      todoId: todoId,
      createdDate: createdDate,
      employeeId: user['Employee ID'],
      employeeName: empName,
      department: user['Department'],
      taskTitle: taskTitle,
      priority: priority,
      dueDate: dueDate,
      status: status,
      notes: notes,
      sourceType: sourceType,
      sourceMainId: sourceMainId,
      sourceFollowUpId: sourceFollowUpId,
      sourceTitle: sourceTitle,
      category: category,
      reminderDate: reminderDate
    }
  };
}

function handleUpdateTodo_(user, body) {
  const todoId = String(body.todoId || '').trim();
  if (!todoId) return { success: false, error: 'Todo ID is required.' };

  const ss = getSpreadsheet_();
  ensureToDoHeaders_(ss);
  const sheet = findSheetByName_(ss, SHEETS.TODO_LIST);
  const rows = getSheetObjects_(SHEETS.TODO_LIST);
  const target = rows.find(function (r) { return r['Todo ID'] === todoId; });
  if (!target) return { success: false, error: 'To-Do item not found.' };

  if (!isAdmin_(user) && target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only update your own To-Do items.' };
  }

  if (body.taskTitle !== undefined) sheet.getRange(target._row, 6).setValue(String(body.taskTitle).trim());
  if (body.priority !== undefined) sheet.getRange(target._row, 7).setValue(String(body.priority).trim());
  if (body.dueDate !== undefined) sheet.getRange(target._row, 8).setValue(String(body.dueDate).trim());
  if (body.status !== undefined) sheet.getRange(target._row, 9).setValue(String(body.status).trim());
  if (body.notes !== undefined) sheet.getRange(target._row, 10).setValue(String(body.notes).trim());
  if (body.reminderDate !== undefined) sheet.getRange(target._row, 16).setValue(String(body.reminderDate).trim());

  // Two-way sync: only update linked Main Work status when employee explicitly confirms completion
  if (body.status === 'Completed' && body.confirmSourceCompletion === true) {
    const mainId = String(target['Source Main ID'] || '').trim();
    if (mainId && mainId.indexOf('ACT-') === 0) {
      const actSheet = findSheetByName_(ss, SHEETS.DAILY_ACTIVITIES);
      const actRows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
      const act = actRows.find(function (a) { return a['Activity ID'] === mainId; });
      if (act && act['Work Status'] !== 'Completed') {
        const now = new Date();
        const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
        const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
        const sDate = formatDateCell_(act['Start Date']) || dateStr;
        const sTime = formatTimeCell_(act['Start Time']) || timeStr;
        const duration = formatDuration_(sDate, sTime, dateStr, timeStr);
        actSheet.getRange(act._row, 7).setValue('Completed');
        if (!act['Start Date']) actSheet.getRange(act._row, 8).setValue(sDate);
        if (!act['Start Time']) actSheet.getRange(act._row, 9).setValue(sTime);
        actSheet.getRange(act._row, 10).setValue(dateStr);
        actSheet.getRange(act._row, 11).setValue(timeStr);
        actSheet.getRange(act._row, 12).setValue(duration);
        actSheet.getRange(act._row, 13).setValue(dateStr);
        actSheet.getRange(act._row, 14).setValue(timeStr);
        appendProgressHistory_(mainId, user['Employee ID'], 'Completed via To-Do List (' + duration + ')', dateStr, timeStr);
      }
    } else if (mainId && mainId.indexOf('SUB-') === 0) {
      const updSheet = findSheetByName_(ss, SHEETS.DAILY_UPDATES);
      const updRows = getSheetObjects_(SHEETS.DAILY_UPDATES);
      const upd = updRows.find(function (u) { return u['Submission ID'] === mainId; });
      if (upd) {
        updSheet.getRange(upd._row, 11).setValue('Completed');
      }
    }
  }

  REQUEST_SHEET_CACHE_ = {};
  return { success: true, message: 'To-Do item updated.' };
}

function handleDeleteTodo_(user, body) {
  const todoId = String(body.todoId || '').trim();
  if (!todoId) return { success: false, error: 'Todo ID is required.' };

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.TODO_LIST);
  const rows = getSheetObjects_(SHEETS.TODO_LIST);
  const target = rows.find(function (r) { return r['Todo ID'] === todoId; });
  if (!target) return { success: false, error: 'To-Do item not found.' };

  if (!isAdmin_(user) && target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only delete your own To-Do items.' };
  }

  sheet.deleteRow(target._row);
  return { success: true, message: 'To-Do item deleted.' };
}

/* ==========================================================================
 * DAILY ACTIVITIES & AUTOMATIC TIME TRACKING (IST)
 * ========================================================================== */

function formatDuration_(startDateStr, startTimeStr, endDateStr, endTimeStr) {
  if (!startDateStr || !startTimeStr || !endDateStr || !endTimeStr) return '';
  try {
    const startDt = new Date(startDateStr + 'T' + startTimeStr + '+05:30');
    const endDt = new Date(endDateStr + 'T' + endTimeStr + '+05:30');
    const diffMs = Math.max(0, endDt.getTime() - startDt.getTime());
    const totalMins = Math.round(diffMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs === 0) return mins + (mins === 1 ? ' Min' : ' Mins');
    if (mins === 0) return hrs + (hrs === 1 ? ' Hour' : ' Hours');
    return hrs + (hrs === 1 ? ' Hour ' : ' Hours ') + mins + (mins === 1 ? ' Min' : ' Mins');
  } catch (e) {
    return '';
  }
}

function appendProgressHistory_(activityId, employeeId, description, dateStr, timeStr) {
  const sheet = getSpreadsheet_().getSheetByName(SHEETS.WORK_PROGRESS_HISTORY);
  const progId = 'PRG-' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);
  sheet.appendRow([progId, activityId, employeeId, description, dateStr, timeStr]);
  return {
    progressId: progId,
    activityId: activityId,
    employeeId: employeeId,
    progressDescription: description,
    updateDate: dateStr,
    updateTime: timeStr
  };
}

function handleGetActivities_(user, body) {
  const filterDept = String((body && body.department) || '').trim();
  const filterEmpId = String((body && body.employeeId) || '').trim();
  const filterStatus = String((body && body.status) || '').trim();
  const filterDate = String((body && body.date) || '').trim();

  const rows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
  const historyRows = getSheetObjects_(SHEETS.WORK_PROGRESS_HISTORY);

  const historyMap = {};
  historyRows.forEach(function (h) {
    const actId = h['Activity ID'];
    if (!historyMap[actId]) historyMap[actId] = [];
    historyMap[actId].push({
      progressId: h['Progress ID'],
      activityId: actId,
      employeeId: h['Employee ID'],
      progressDescription: h['Progress Description'],
      updateDate: formatDateCell_(h['Update Date']),
      updateTime: formatTimeCell_(h['Update Time'])
    });
  });

  let mapped = rows.map(function (r) {
    const actId = r['Activity ID'];
    return {
      activityId: actId,
      employeeId: r['Employee ID'],
      employeeName: r['Employee Name'],
      department: r['Department'],
      workTitle: r['Work Title'],
      workDescription: r['Work Description'],
      workCategory: r['Work Category'] || 'Other',
      workStatus: r['Work Status'] || 'Pending',
      startDate: formatDateCell_(r['Start Date']),
      startTime: formatTimeCell_(r['Start Time']),
      endDate: formatDateCell_(r['End Date']),
      endTime: formatTimeCell_(r['End Time']),
      totalDuration: String(r['Total Duration'] || ''),
      lastUpdatedDate: formatDateCell_(r['Last Updated Date']),
      lastUpdatedTime: formatTimeCell_(r['Last Updated Time']),
      progressHistory: historyMap[actId] || []
    };
  });

  if (!isAdmin_(user)) {
    mapped = mapped.filter(function (a) { return a.employeeId === user['Employee ID']; });
  } else {
    if (filterDept && filterDept !== 'All') {
      mapped = mapped.filter(function (a) { return a.department === filterDept; });
    }
    if (filterEmpId && filterEmpId !== 'All') {
      mapped = mapped.filter(function (a) { return a.employeeId === filterEmpId; });
    }
  }

  if (filterStatus && filterStatus !== 'All') {
    mapped = mapped.filter(function (a) { return a.workStatus === filterStatus; });
  }
  if (filterDate) {
    mapped = mapped.filter(function (a) {
      return a.startDate === filterDate || a.lastUpdatedDate === filterDate;
    });
  }

  mapped.reverse();
  return { success: true, activities: mapped };
}

function handleCreateActivity_(user, body) {
  if (isAdmin_(user)) {
    return { success: false, error: 'Admin accounts do not create employee work activities.' };
  }

  const workTitle = String(body.workTitle || '').trim();
  const workDescription = String(body.workDescription || '').trim();
  const workCategory = String(body.workCategory || 'Other').trim();
  const startImmediately = Boolean(body.startImmediately);

  if (!workTitle || !workDescription) {
    return { success: false, error: 'Work Title and Work Description are required.' };
  }

  const emp = findEmployeeById_(user['Employee ID']);
  const empName = emp ? emp['Employee Name'] : user['Username'];
  const now = new Date();
  const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
  const actId = 'ACT-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  const status = startImmediately ? 'In Progress' : 'Pending';
  const startDate = startImmediately ? dateStr : '';
  const startTime = startImmediately ? timeStr : '';

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_ACTIVITIES);
  sheet.appendRow([
    actId,
    user['Employee ID'],
    empName,
    user['Department'],
    workTitle,
    workDescription,
    status,
    startDate,
    startTime,
    '',
    '',
    '',
    dateStr,
    timeStr,
    workCategory
  ]);

  const progressHistory = [];
  if (startImmediately) {
    progressHistory.push(appendProgressHistory_(actId, user['Employee ID'], 'Work Started', dateStr, timeStr));
  }

  return {
    success: true,
    activity: {
      activityId: actId,
      employeeId: user['Employee ID'],
      employeeName: empName,
      department: user['Department'],
      workTitle: workTitle,
      workDescription: workDescription,
      workCategory: workCategory,
      workStatus: status,
      startDate: startDate,
      startTime: startTime,
      endDate: '',
      endTime: '',
      totalDuration: '',
      lastUpdatedDate: dateStr,
      lastUpdatedTime: timeStr,
      progressHistory: progressHistory
    }
  };
}

function handleStartActivity_(user, body) {
  const actId = String(body.activityId || '').trim();
  if (!actId) return { success: false, error: 'Activity ID is required.' };

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_ACTIVITIES);
  const rows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
  const target = rows.find(function (r) { return r['Activity ID'] === actId; });
  if (!target) return { success: false, error: 'Activity not found.' };

  if (target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only start your own activity.' };
  }

  // Prevent duplicate start records
  if (target['Start Date'] && target['Start Time']) {
    return { success: false, error: 'Activity has already been started.' };
  }
  if (target['Work Status'] === 'In Progress' || target['Work Status'] === 'Completed') {
    return { success: false, error: 'Activity is already ' + target['Work Status'] + '.' };
  }

  const now = new Date();
  const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');

  sheet.getRange(target._row, 7).setValue('In Progress');
  sheet.getRange(target._row, 8).setValue(dateStr);
  sheet.getRange(target._row, 9).setValue(timeStr);
  sheet.getRange(target._row, 13).setValue(dateStr);
  sheet.getRange(target._row, 14).setValue(timeStr);

  appendProgressHistory_(actId, user['Employee ID'], 'Work Started', dateStr, timeStr);

  return { success: true, startDate: dateStr, startTime: timeStr };
}

function handleUpdateActivityProgress_(user, body) {
  const actId = String(body.activityId || '').trim();
  const description = String(body.progressDescription || '').trim();
  if (!actId || !description) {
    return { success: false, error: 'Activity ID and progress description are required.' };
  }

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_ACTIVITIES);
  const rows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
  const target = rows.find(function (r) { return r['Activity ID'] === actId; });
  if (!target) return { success: false, error: 'Activity not found.' };

  if (target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only update your own activity.' };
  }
  if (target['Work Status'] === 'Completed') {
    return { success: false, error: 'Completed activities cannot be updated.' };
  }

  const now = new Date();
  const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');

  // If activity was Pending and updated directly, auto-record start time too
  if (!target['Start Date'] || !target['Start Time']) {
    sheet.getRange(target._row, 7).setValue('In Progress');
    sheet.getRange(target._row, 8).setValue(dateStr);
    sheet.getRange(target._row, 9).setValue(timeStr);
  }

  sheet.getRange(target._row, 13).setValue(dateStr);
  sheet.getRange(target._row, 14).setValue(timeStr);

  const entry = appendProgressHistory_(actId, user['Employee ID'], description, dateStr, timeStr);

  return { success: true, progress: entry, lastUpdatedDate: dateStr, lastUpdatedTime: timeStr };
}

function handleEndActivity_(user, body) {
  const actId = String(body.activityId || '').trim();
  if (!actId) return { success: false, error: 'Activity ID is required.' };

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_ACTIVITIES);
  const rows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
  const target = rows.find(function (r) { return r['Activity ID'] === actId; });
  if (!target) return { success: false, error: 'Activity not found.' };

  if (target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only end your own activity.' };
  }
  if (target['Work Status'] === 'Completed') {
    return { success: false, error: 'Activity is already completed.' };
  }

  const now = new Date();
  const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');

  const startDate = formatDateCell_(target['Start Date']) || dateStr;
  const startTime = formatTimeCell_(target['Start Time']) || timeStr;
  if (!target['Start Date'] || !target['Start Time']) {
    sheet.getRange(target._row, 8).setValue(startDate);
    sheet.getRange(target._row, 9).setValue(startTime);
  }

  const duration = formatDuration_(startDate, startTime, dateStr, timeStr);

  sheet.getRange(target._row, 7).setValue('Completed');
  sheet.getRange(target._row, 10).setValue(dateStr);
  sheet.getRange(target._row, 11).setValue(timeStr);
  sheet.getRange(target._row, 12).setValue(duration);
  sheet.getRange(target._row, 13).setValue(dateStr);
  sheet.getRange(target._row, 14).setValue(timeStr);

  const note = body.finalNotes ? 'Work Ended: ' + String(body.finalNotes).trim() : 'Work Ended (' + duration + ')';
  appendProgressHistory_(actId, user['Employee ID'], note, dateStr, timeStr);

  // Sync linked To-Do items to Completed when main activity ends
  const todoSheet = findSheetByName_(getSpreadsheet_(), SHEETS.TODO_LIST);
  if (todoSheet) {
    getSheetObjects_(SHEETS.TODO_LIST).forEach(function (t) {
      if (String(t['Source Main ID'] || '') === actId && t['Status'] !== 'Completed') {
        todoSheet.getRange(t._row, 9).setValue('Completed');
      }
    });
  }
  REQUEST_SHEET_CACHE_ = {};

  return {
    success: true,
    endDate: dateStr,
    endTime: timeStr,
    totalDuration: duration
  };
}

/* ==========================================================================
 * MOM REMINDERS & NOTIFICATIONS
 * ========================================================================== */

function enrichMomReminder_(r, todayStr) {
  const targetDate = formatDateCell_(r['Target Date']);
  const taskStatus = String(r['Task Status'] || 'Pending').trim();
  const ackStatus = String(r['Acknowledgement Status'] || 'Pending').trim();

  let isOverdue = false;
  let isApproaching = false;
  if (targetDate && taskStatus !== 'Completed') {
    const tMs = new Date(targetDate + 'T00:00:00+05:30').getTime();
    const todayMs = new Date(todayStr + 'T00:00:00+05:30').getTime();
    const diffDays = Math.round((tMs - todayMs) / 86400000);
    if (diffDays < 0) isOverdue = true;
    else if (diffDays <= 2) isApproaching = true;
  }

  return {
    reminderId: r['Reminder ID'],
    momId: r['MOM ID'],
    discussionPoint: r['Discussion Point'] || r['Action Point'],
    actionPoint: r['Action Point'],
    assignedBy: r['Assigned By'] || 'Admin',
    assignedEmployeeId: r['Assigned Employee ID'],
    assignedDate: formatDateCell_(r['Assigned Date']),
    targetDate: targetDate,
    acknowledgementStatus: ackStatus,
    taskStatus: taskStatus,
    isOverdue: isOverdue,
    isApproaching: isApproaching
  };
}

function handleGetMomReminders_(user, body) {
  const todayStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const filterEmpId = String((body && body.employeeId) || '').trim();
  const rows = getSheetObjects_(SHEETS.MOM_REMINDERS);

  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  const empMap = {};
  employees.forEach(function (e) { empMap[e['Employee ID']] = e; });

  let mapped = rows.map(function (r) {
    const item = enrichMomReminder_(r, todayStr);
    const emp = empMap[item.assignedEmployeeId];
    item.assignedEmployeeName = emp ? emp['Employee Name'] : item.assignedEmployeeId;
    item.department = emp ? emp['Department'] : '';
    return item;
  });

  if (!isAdmin_(user)) {
    mapped = mapped.filter(function (m) {
      return m.assignedEmployeeId === user['Employee ID'];
    });
  } else if (filterEmpId && filterEmpId !== 'All') {
    mapped = mapped.filter(function (m) {
      return m.assignedEmployeeId === filterEmpId;
    });
  }

  mapped.reverse();
  return { success: true, reminders: mapped };
}

function handleAddMomReminder_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can assign MOM reminders.' };
  }

  const momId = String(body.momId || '').trim() || ('MOM-' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMdd'));
  const discussionPoint = String(body.discussionPoint || '').trim();
  const actionPoint = String(body.actionPoint || '').trim();
  const assignedEmployeeId = String(body.assignedEmployeeId || '').trim();
  const targetDate = String(body.targetDate || '').trim();
  const assignedBy = String(body.assignedBy || 'Admin').trim();

  if (!actionPoint || !assignedEmployeeId || !targetDate) {
    return { success: false, error: 'Action Point, Assigned Employee, and Target Date are required.' };
  }

  const now = new Date();
  const assignedDate = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const reminderId = 'REM-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.MOM_REMINDERS);
  sheet.appendRow([
    reminderId,
    momId,
    actionPoint,
    assignedEmployeeId,
    assignedDate,
    targetDate,
    'Pending',
    'Pending',
    discussionPoint || actionPoint,
    assignedBy
  ]);

  return {
    success: true,
    reminder: {
      reminderId: reminderId,
      momId: momId,
      discussionPoint: discussionPoint || actionPoint,
      actionPoint: actionPoint,
      assignedBy: assignedBy,
      assignedEmployeeId: assignedEmployeeId,
      assignedDate: assignedDate,
      targetDate: targetDate,
      acknowledgementStatus: 'Pending',
      taskStatus: 'Pending'
    }
  };
}

function handleAcknowledgeMomReminder_(user, body) {
  const reminderId = String(body.reminderId || '').trim();
  if (!reminderId) return { success: false, error: 'Reminder ID is required.' };

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.MOM_REMINDERS);
  const rows = getSheetObjects_(SHEETS.MOM_REMINDERS);
  const target = rows.find(function (r) { return r['Reminder ID'] === reminderId; });
  if (!target) return { success: false, error: 'MOM Reminder not found.' };

  if (!isAdmin_(user) && target['Assigned Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only acknowledge your own reminders.' };
  }

  if (body.acknowledgementStatus !== undefined) {
    sheet.getRange(target._row, 7).setValue(String(body.acknowledgementStatus).trim());
  } else {
    sheet.getRange(target._row, 7).setValue('Acknowledged');
  }

  if (body.taskStatus !== undefined) {
    sheet.getRange(target._row, 8).setValue(String(body.taskStatus).trim());
  }

  return { success: true, message: 'MOM Reminder updated.' };
}

function handleGetNotifications_(user) {
  const todayStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const rows = getSheetObjects_(SHEETS.MOM_REMINDERS);
  const notifications = [];

  rows.forEach(function (r) {
    const item = enrichMomReminder_(r, todayStr);
    if (!isAdmin_(user) && item.assignedEmployeeId !== user['Employee ID']) return;
    if (item.taskStatus === 'Completed') return;

    if (item.isOverdue) {
      notifications.push({
        id: 'NOTIF-OVR-' + item.reminderId,
        type: 'overdue',
        title: 'Overdue MOM Action Point',
        message: item.actionPoint + ' (Target: ' + item.targetDate + ')',
        reminder: item
      });
    } else if (item.isApproaching) {
      notifications.push({
        id: 'NOTIF-APP-' + item.reminderId,
        type: 'approaching',
        title: 'Upcoming Task Deadline',
        message: item.actionPoint + ' (Due: ' + item.targetDate + ')',
        reminder: item
      });
    }

    if (item.acknowledgementStatus !== 'Acknowledged') {
      notifications.push({
        id: 'NOTIF-ACK-' + item.reminderId,
        type: 'acknowledgement',
        title: 'New MOM Action Point Awaiting Acknowledgement',
        message: item.actionPoint,
        reminder: item
      });
    }
  });

  return {
    success: true,
    unreadCount: notifications.length,
    notifications: notifications
  };
}

/* ==========================================================================
 * FAST SINGLE-CALL DASHBOARD BUNDLE & DELETE HANDLERS
 * ========================================================================== */

function handleGetDashboardBundle_(user) {
  const depts = handleGetDepartments_(user).departments || [];
  const emps = handleGetEmployees_(user, {}).employees || [];
  const updates = handleGetDailyUpdates_(user, {}).updates || [];
  const todos = handleGetTodos_(user, {}).todos || [];
  const activities = handleGetActivities_(user, {}).activities || [];
  const reminders = handleGetMomReminders_(user, {}).reminders || [];
  const notifs = handleGetNotifications_(user).notifications || [];

  return {
    success: true,
    bundle: {
      departments: depts,
      employees: emps,
      updates: updates,
      todos: todos,
      activities: activities,
      momReminders: reminders,
      notifications: notifs
    }
  };
}

function handleDeleteDailyUpdate_(user, body) {
  const submissionId = String(body.submissionId || '').trim();
  if (!submissionId) return { success: false, error: 'Submission ID is required.' };

  const sheet = findSheetByName_(getSpreadsheet_(), SHEETS.DAILY_UPDATES);
  const rows = getSheetObjects_(SHEETS.DAILY_UPDATES);
  const target = rows.find(function (r) { return r['Submission ID'] === submissionId; });
  if (!target) return { success: false, error: 'Work update not found.' };

  if (!isAdmin_(user) && target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only delete your own work updates.' };
  }

  sheet.deleteRow(target._row);
  REQUEST_SHEET_CACHE_ = {};
  return { success: true, message: 'Work update deleted.' };
}

function handleDeleteActivity_(user, body) {
  const activityId = String(body.activityId || '').trim();
  if (!activityId) return { success: false, error: 'Activity ID is required.' };

  const ss = getSpreadsheet_();
  const actSheet = findSheetByName_(ss, SHEETS.DAILY_ACTIVITIES);
  const rows = getSheetObjects_(SHEETS.DAILY_ACTIVITIES);
  const target = rows.find(function (r) { return r['Activity ID'] === activityId; });
  if (!target) return { success: false, error: 'Activity not found.' };

  if (!isAdmin_(user) && target['Employee ID'] !== user['Employee ID']) {
    return { success: false, error: 'Forbidden: You can only delete your own activities.' };
  }

  actSheet.deleteRow(target._row);

  // Also remove matching Work_Progress_History rows bottom-up
  const histSheet = findSheetByName_(ss, SHEETS.WORK_PROGRESS_HISTORY);
  const histRows = getSheetObjects_(SHEETS.WORK_PROGRESS_HISTORY);
  for (var i = histRows.length - 1; i >= 0; i--) {
    if (histRows[i]['Activity ID'] === activityId) {
      histSheet.deleteRow(histRows[i]._row);
    }
  }

  REQUEST_SHEET_CACHE_ = {};
  return { success: true, message: 'Activity deleted.' };
}

function handleDeleteMomReminder_(user, body) {
  if (!isAdmin_(user)) {
    return { success: false, error: 'Forbidden: Only Admin can delete MOM reminders.' };
  }
  const reminderId = String(body.reminderId || '').trim();
  if (!reminderId) return { success: false, error: 'Reminder ID is required.' };

  const sheet = findSheetByName_(getSpreadsheet_(), SHEETS.MOM_REMINDERS);
  const rows = getSheetObjects_(SHEETS.MOM_REMINDERS);
  const target = rows.find(function (r) { return r['Reminder ID'] === reminderId; });
  if (!target) return { success: false, error: 'MOM Reminder not found.' };

  sheet.deleteRow(target._row);
  REQUEST_SHEET_CACHE_ = {};
  return { success: true, message: 'MOM Reminder deleted.' };
}

/* ==========================================================================
 * HELPERS
 * ========================================================================== */

let REQUEST_SHEET_CACHE_ = {};

function getSheetObjects_(sheetName) {
  if (REQUEST_SHEET_CACHE_[sheetName]) {
    return REQUEST_SHEET_CACHE_[sheetName];
  }
  const sheet = findSheetByName_(getSpreadsheet_(), sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = [];
  for (var i = 1; i < data.length; i++) {
    const obj = { _row: i + 1 };
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = data[i][j];
    }
    rows.push(obj);
  }
  REQUEST_SHEET_CACHE_[sheetName] = rows;
  return rows;
}

function findUserById_(userId) {
  const users = getSheetObjects_(SHEETS.USERS);
  return users.find(function (u) {
    return u['User ID'] === userId;
  }) || null;
}

function findEmployeeById_(empId) {
  const employees = getSheetObjects_(SHEETS.EMPLOYEES);
  return employees.find(function (e) {
    return e['Employee ID'] === empId;
  }) || null;
}

function formatDateCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val || '').trim();
}

function formatTimeCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, TIMEZONE, 'HH:mm:ss');
  }
  return String(val || '').trim();
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
