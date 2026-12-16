/**
 * Saravanan Electricals & Engineering Pvt. Ltd.
 * Employee Daily Work Tracking Application - Google Apps Script Backend
 *
 * Database: Google Sheets (4 tabs: Employees, Departments, Daily_Updates, Users)
 * Communication: JSON over HTTP (doGet / doPost with text/plain CORS-safe payload)
 */

const TIMEZONE = 'Asia/Kolkata';

const SHEETS = {
  EMPLOYEES: 'Employees',
  DEPARTMENTS: 'Departments',
  DAILY_UPDATES: 'Daily_Updates',
  USERS: 'Users'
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
    'Management Comments'
  ],
  Users: [
    'User ID',
    'Username',
    'Password Hash',
    'Role',
    'Department',
    'Employee ID',
    'Account Status'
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
const EXECUTIVE_ROLES = ['MD', 'JMD', 'PD', 'Plant Director', 'Management', 'Admin'];
const VALID_ROLES = ['Employee', 'Department Head', 'PD', 'Plant Director', 'JMD', 'MD', 'Management', 'Admin'];

function isExecutiveRole_(role) {
  return EXECUTIVE_ROLES.indexOf(role) !== -1;
}

function isExemptFromDailyWork_(role, designation) {
  if (isExecutiveRole_(role)) return true;
  const desig = String(designation || '').trim().toLowerCase();
  return (
    desig === 'managing director' ||
    desig === 'joint managing director' ||
    desig === 'plant director' ||
    desig === 'project director' ||
    desig === 'management' ||
    desig === 'administrator'
  );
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
        message: 'Saravanan Electricals & Engineering Work Tracker API is running.',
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
 * Accepts Content-Type: text/plain;charset=utf-8 (avoids CORS preflight) or application/json
 */
function doPost(e) {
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

    // Public endpoints
    if (action === 'login') {
      return jsonResponse_(handleLogin_(body));
    }

    // Protected endpoints require valid bearer/session token
    const session = verifyToken_(body.token);
    if (!session) {
      return jsonResponse_({ success: false, error: 'Unauthorized: Invalid or expired session.', code: 'UNAUTHORIZED' });
    }

    // Verify user is still active in Users sheet
    const activeUser = findUserById_(session.userId);
    if (!activeUser || activeUser['Account Status'] !== 'Active') {
      return jsonResponse_({ success: false, error: 'Account is inactive or not found.', code: 'UNAUTHORIZED' });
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

      case 'getDailyUpdates':
        return jsonResponse_(handleGetDailyUpdates_(activeUser, body));

      case 'addManagementComment':
        return jsonResponse_(handleAddManagementComment_(activeUser, body));

      case 'getDashboardSummary':
        return jsonResponse_(handleGetDashboardSummary_(activeUser, body));

      default:
        return jsonResponse_({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ success: false, error: err.message || 'Internal server error' });
  }
}

/**
 * Manual setup function - can also be run directly from the Apps Script Editor
 */
function setupDatabase() {
  ensureDatabaseInitialized_();
  Logger.log('Database initialized successfully.');
}

/* ==========================================================================
 * DATABASE INITIALIZATION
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

function ensureDatabaseInitialized_() {
  const ss = getSpreadsheet_();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('AUTH_SECRET')) {
    props.setProperty('AUTH_SECRET', Utilities.getUuid() + '-' + Utilities.getUuid());
  }

  Object.keys(HEADERS).forEach(function (sheetName) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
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
  const deptSheet = ss.getSheetByName(SHEETS.DEPARTMENTS);
  if (deptSheet.getLastRow() <= 1) {
    const deptRows = DEFAULT_DEPARTMENTS.map(function (name, idx) {
      const num = String(idx + 1).padStart(3, '0');
      return ['DEPT-' + num, name, '', 'Active'];
    });
    deptSheet.getRange(2, 1, deptRows.length, HEADERS.Departments.length).setValues(deptRows);
  }

  // Seed starter users & employees if Users sheet is empty
  const usersSheet = ss.getSheetByName(SHEETS.USERS);
  const empSheet = ss.getSheetByName(SHEETS.EMPLOYEES);
  if (usersSheet.getLastRow() <= 1) {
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
        manager: 'MD'
      },
      {
        userId: 'USR-002',
        empId: 'EMP-002',
        name: 'Saravanan (Managing Director)',
        dept: 'Project',
        designation: 'Managing Director',
        username: 'md',
        password: 'Md@12345',
        role: 'MD',
        manager: '-'
      },
      {
        userId: 'USR-003',
        empId: 'EMP-003',
        name: 'Project Director',
        dept: 'Project',
        designation: 'Project Director',
        username: 'pd',
        password: 'Pd@12345',
        role: 'PD',
        manager: 'MD'
      },
      {
        userId: 'USR-004',
        empId: 'EMP-004',
        name: 'Ramesh Kumar',
        dept: 'Project',
        designation: 'Project Head',
        username: 'project.head',
        password: 'Head@123',
        role: 'Department Head',
        manager: 'PD'
      },
      {
        userId: 'USR-005',
        empId: 'EMP-005',
        name: 'Arun Prakash',
        dept: 'Project',
        designation: 'Project Engineer',
        username: 'emp.project1',
        password: 'Emp@1234',
        role: 'Employee',
        manager: 'Ramesh Kumar'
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

    if (empSheet.getLastRow() <= 1) {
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

    // Set Ramesh Kumar as Department Head for Project
    const deptData = getSheetObjects_(SHEETS.DEPARTMENTS);
    for (var i = 0; i < deptData.length; i++) {
      if (deptData[i]['Department Name'] === 'Project' && !deptData[i]['Department Head']) {
        deptSheet.getRange(deptData[i]._row, 3).setValue('Ramesh Kumar');
        break;
      }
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
    exp: Date.now() + 12 * 60 * 60 * 1000 // 12 hours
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

  if (user['Role'] === 'Department Head' || user['Role'] === 'Employee') {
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
  if (user['Role'] !== 'Admin' && user['Role'] !== 'MD') {
    return { success: false, error: 'Forbidden: Only Admin or MD can add departments.' };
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
  if (user['Role'] !== 'Admin' && user['Role'] !== 'MD') {
    return { success: false, error: 'Forbidden: Only Admin or MD can update departments.' };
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

  // Cascade rename across Employees, Users, and Daily_Updates if name changed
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
  if (user['Role'] !== 'Admin' && user['Role'] !== 'MD') {
    return { success: false, error: 'Forbidden: Only Admin or MD can delete departments.' };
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
  const role = user['Role'];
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

  if (role === 'Employee') {
    filtered = filtered.filter(function (e) {
      return e.employeeId === user['Employee ID'];
    });
  } else if (role === 'Department Head') {
    filtered = filtered.filter(function (e) {
      return e.department === user['Department'];
    });
  } else if (filterDept && filterDept !== 'All') {
    filtered = filtered.filter(function (e) {
      return e.department === filterDept;
    });
  }

  return { success: true, employees: filtered };
}

function handleAddEmployee_(user, body) {
  if (user['Role'] !== 'Admin') {
    return { success: false, error: 'Forbidden: Only Administrator can add employees.' };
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
    return { success: false, error: 'Invalid role.' };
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

  // If role is Department Head, also update Department Head in Departments sheet if empty
  if (role === 'Department Head') {
    const deptSheet = ss.getSheetByName(SHEETS.DEPARTMENTS);
    const depts = getSheetObjects_(SHEETS.DEPARTMENTS);
    for (var i = 0; i < depts.length; i++) {
      if (depts[i]['Department Name'] === department) {
        deptSheet.getRange(depts[i]._row, 3).setValue(employeeName);
        break;
      }
    }
  }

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
  if (user['Role'] !== 'Admin') {
    return { success: false, error: 'Forbidden: Only Administrator can update employees.' };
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
  if (user['Role'] !== 'Admin') {
    return { success: false, error: 'Forbidden: Only Administrator can delete employees.' };
  }

  const employeeId = String(body.employeeId || '').trim();
  if (!employeeId) {
    return { success: false, error: 'Employee ID is required.' };
  }
  if (employeeId === user['Employee ID']) {
    return { success: false, error: 'You cannot delete your own active Administrator account.' };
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

function handleSubmitDailyWork_(user, body) {
  if (isExecutiveRole_(user['Role'])) {
    return {
      success: false,
      error: 'Management and Administrator levels do not need to submit daily work reports.'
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
  const subDate = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const subTime = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
  const subId = 'SUB-' + Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd-HHmmss') + '-' +
    Math.floor(100 + Math.random() * 900);

  const sheet = getSpreadsheet_().getSheetByName(SHEETS.DAILY_UPDATES);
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
    ''
  ]);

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
      managementComments: ''
    }
  };
}

function handleGetDailyUpdates_(user, body) {
  const role = user['Role'];
  const filterDate = String((body && body.date) || '').trim();
  const filterDept = String((body && body.department) || '').trim();
  const filterEmpId = String((body && body.employeeId) || '').trim();
  const filterStatus = String((body && body.status) || '').trim();

  const rows = getSheetObjects_(SHEETS.DAILY_UPDATES);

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
      managementComments: r['Management Comments']
    };
  });

  // Enforce RBAC
  if (role === 'Employee') {
    mapped = mapped.filter(function (r) {
      return r.employeeId === user['Employee ID'];
    });
  } else if (role === 'Department Head') {
    mapped = mapped.filter(function (r) {
      return r.department === user['Department'];
    });
  }

  // Optional filters
  if (filterDate) {
    mapped = mapped.filter(function (r) {
      return r.submissionDate === filterDate;
    });
  }
  if (filterDept && filterDept !== 'All' && isExecutiveRole_(role)) {
    mapped = mapped.filter(function (r) {
      return r.department === filterDept;
    });
  }
  if (filterEmpId && filterEmpId !== 'All' && role !== 'Employee') {
    mapped = mapped.filter(function (r) {
      return r.employeeId === filterEmpId;
    });
  }
  if (filterStatus && filterStatus !== 'All') {
    mapped = mapped.filter(function (r) {
      return r.currentStatus === filterStatus;
    });
  }

  // Sort newest first
  mapped.sort(function (a, b) {
    const keyA = a.submissionDate + ' ' + a.submissionTime;
    const keyB = b.submissionDate + ' ' + b.submissionTime;
    return keyB.localeCompare(keyA);
  });

  return { success: true, updates: mapped };
}

function handleAddManagementComment_(user, body) {
  const role = user['Role'];
  if (!isExecutiveRole_(role) && role !== 'Department Head') {
    return { success: false, error: 'Forbidden: Only Management or Department Heads can add comments.' };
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

  if (role === 'Department Head' && target['Department'] !== user['Department']) {
    return { success: false, error: 'Forbidden: You can only comment on reports in your own department.' };
  }

  const emp = findEmployeeById_(user['Employee ID']);
  const authorName = emp ? emp['Employee Name'] : user['Username'];
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm');
  const formattedComment = '[' + role + ' - ' + authorName + ' (' + stamp + ')]: ' + comment;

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
  const role = user['Role'];
  const targetDate = String((body && body.date) || '').trim() ||
    Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const filterDept = String((body && body.department) || '').trim();

  const users = getSheetObjects_(SHEETS.USERS);
  const userRoleMap = {};
  users.forEach(function (u) {
    userRoleMap[u['Employee ID']] = u['Role'];
  });

  // Exclude MD, Joint Managing Director, Plant Director, PD, Management, and Admin from daily work reporting
  const allEmployees = getSheetObjects_(SHEETS.EMPLOYEES).filter(function (e) {
    if (e['Status'] !== 'Active') return false;
    const empRole = userRoleMap[e['Employee ID']] || 'Employee';
    return !isExemptFromDailyWork_(empRole, e['Designation']);
  });
  const allUpdates = getSheetObjects_(SHEETS.DAILY_UPDATES);

  let scopedEmployees = allEmployees;
  if (role === 'Department Head') {
    scopedEmployees = allEmployees.filter(function (e) {
      return e['Department'] === user['Department'];
    });
  } else if (role === 'Employee') {
    scopedEmployees = allEmployees.filter(function (e) {
      return e['Employee ID'] === user['Employee ID'];
    });
  } else if (filterDept && filterDept !== 'All') {
    scopedEmployees = allEmployees.filter(function (e) {
      return e['Department'] === filterDept;
    });
  }

  const dateUpdates = allUpdates.filter(function (u) {
    const d = formatDateCell_(u['Submission Date']);
    if (d !== targetDate) return false;
    if (role === 'Department Head') return u['Department'] === user['Department'];
    if (role === 'Employee') return u['Employee ID'] === user['Employee ID'];
    if (filterDept && filterDept !== 'All') return u['Department'] === filterDept;
    return true;
  });

  const submittedEmpIds = {};
  let completed = 0;
  let inProgress = 0;
  let pending = 0;

  dateUpdates.forEach(function (u) {
    submittedEmpIds[u['Employee ID']] = true;
    if (u['Current Status'] === 'Completed') completed++;
    else if (u['Current Status'] === 'In Progress') inProgress++;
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

  // Department-wise employee counts
  const deptCounts = {};
  const deptBase = (role === 'Department Head')
    ? allEmployees.filter(function (e) { return e['Department'] === user['Department']; })
    : allEmployees;

  deptBase.forEach(function (e) {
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
      inProgressTasks: inProgress,
      pendingTasks: pending,
      departmentCounts: deptCounts
    }
  };
}

/* ==========================================================================
 * HELPERS
 * ========================================================================== */

function getSheetObjects_(sheetName) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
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
