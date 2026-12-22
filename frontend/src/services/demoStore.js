/**
 * Local in-memory / localStorage demo store that mirrors the Google Apps Script backend.
 * Used ONLY when VITE_APPS_SCRIPT_URL is not configured or VITE_USE_DEMO_MODE=true.
 * Only two login types exist: Admin and Employee.
 */

const DEMO_DB_KEY = 'saravanan_demo_db_v2';

const DEFAULT_DEPTS = [
  'Tendering',
  'Design',
  'Project',
  'Fabrication',
  'Powder Coating',
  'Wiring',
  'Assembly',
  'HR',
  'IT',
];

function createInitialDb() {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const departments = DEFAULT_DEPTS.map((name, i) => ({
    departmentId: `DEPT-${String(i + 1).padStart(3, '0')}`,
    departmentName: name,
    departmentHead: '',
    status: 'Active',
  }));

  const employees = [
    {
      employeeId: 'EMP-001',
      employeeName: 'System Administrator',
      department: 'IT',
      designation: 'Administrator',
      username: 'admin',
      password: 'Admin@123',
      reportingManager: '-',
      status: 'Active',
      role: 'Admin',
    },
    {
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      designation: 'Project Engineer',
      username: 'emp.project1',
      password: 'Emp@1234',
      reportingManager: 'Admin',
      status: 'Active',
      role: 'Employee',
    },
    {
      employeeId: 'EMP-003',
      employeeName: 'Karthik S',
      department: 'Design',
      designation: 'Design Engineer',
      username: 'karthik.design',
      password: 'Emp@1234',
      reportingManager: 'Admin',
      status: 'Active',
      role: 'Employee',
    },
    {
      employeeId: 'EMP-004',
      employeeName: 'Suresh Kumar',
      department: 'Tendering',
      designation: 'Tendering Engineer',
      username: 'suresh.tender',
      password: 'Emp@1234',
      reportingManager: 'Admin',
      status: 'Active',
      role: 'Employee',
    },
  ];

  const updates = [
    {
      submissionId: 'SUB-DEMO-001',
      submissionDate: today,
      submissionTime: '17:30:00',
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      workCategory: 'BOQ',
      taskDescription: 'LT Panel BOQ verification for Chennai Metro Substation',
      workCompleted: 'Verified 42 switchgear line items and updated busbar ratings.',
      workPending: 'Final cross-check of cable gland quantities.',
      currentStatus: 'In Progress',
      remarks: 'Awaiting vendor confirmation on 1250A ACB.',
      tomorrowsPlannedWork: 'Complete BOQ sign-off and share with Tendering team.',
      managementComments: '',
    },
    {
      submissionId: 'SUB-DEMO-002',
      submissionDate: yesterday,
      submissionTime: '18:05:00',
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      workCategory: 'Material Supply',
      taskDescription: 'PCC Panel copper busbar dispatch coordination',
      workCompleted: 'Coordinated dispatch of 1200kg electrolytic copper busbars to site.',
      workPending: 'None',
      currentStatus: 'Completed',
      remarks: 'E-way bill and LR shared with client.',
      tomorrowsPlannedWork: 'Start LT Panel BOQ verification.',
      managementComments: '[Admin - System Administrator (' + yesterday + ' 18:30)]: Good turnaround on dispatch.',
    },
    {
      submissionId: 'SUB-DEMO-003',
      submissionDate: today,
      submissionTime: '16:45:00',
      employeeId: 'EMP-003',
      employeeName: 'Karthik S',
      department: 'Design',
      workCategory: 'Documentation',
      taskDescription: 'GA Drawing revision for 11kV VCB Panel',
      workCompleted: 'Updated dimensional layout and relay cutout details.',
      workPending: 'Customer approval sign-off.',
      currentStatus: 'Pending',
      remarks: 'Sent drawing Rev-02 to client.',
      tomorrowsPlannedWork: 'Follow up for GA approval.',
      managementComments: '',
    },
  ];

  const todos = [
    {
      todoId: 'TODO-DEMO-001',
      createdDate: today,
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      taskTitle: 'Confirm 1250A ACB delivery schedule with vendor',
      priority: 'High',
      dueDate: today,
      status: 'In Progress',
      notes: 'Required for Chennai Metro LT Panel BOQ.',
    },
    {
      todoId: 'TODO-DEMO-002',
      createdDate: today,
      employeeId: 'EMP-003',
      employeeName: 'Karthik S',
      department: 'Design',
      taskTitle: 'Prepare wiring schematic for MCC Feeder 4',
      priority: 'Medium',
      dueDate: today,
      status: 'Pending',
      notes: 'Check terminal block numbering.',
    },
  ];

  return { departments, employees, updates, todos };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const initial = createInitialDb();
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveDb(db) {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

export async function demoRequest(action, payload = {}, token = null) {
  await new Promise((r) => setTimeout(r, 120));
  const db = loadDb();

  if (action === 'login') {
    const uname = String(payload.username || '').trim().toLowerCase();
    const pwd = String(payload.password || '');
    const emp = db.employees.find((e) => e.username.toLowerCase() === uname);
    if (!emp || emp.password !== pwd) {
      throw new Error('Invalid username or password.');
    }
    if (emp.status !== 'Active') {
      throw new Error('Account is inactive. Please contact the Administrator.');
    }
    if (emp.role !== 'Admin' && emp.role !== 'Employee') {
      throw new Error('Unauthorized role.');
    }
    return {
      success: true,
      token: `demo-token:${emp.employeeId}`,
      user: {
        userId: `USR-${emp.employeeId.split('-')[1]}`,
        username: emp.username,
        role: emp.role,
        department: emp.department,
        employeeId: emp.employeeId,
        employeeName: emp.employeeName,
        designation: emp.designation,
        reportingManager: emp.reportingManager,
      },
    };
  }

  const empId = token && token.startsWith('demo-token:') ? token.split(':')[1] : null;
  const currentUser = db.employees.find((e) => e.employeeId === empId);
  if (!currentUser || currentUser.status !== 'Active') {
    const err = new Error('Unauthorized: Invalid or expired session.');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
  const isAdmin = currentUser.role === 'Admin';

  switch (action) {
    case 'getDepartments': {
      const depts = isAdmin
        ? db.departments
        : db.departments.filter((d) => d.departmentName === currentUser.department);
      return { success: true, departments: depts };
    }

    case 'addDepartment': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can add departments.');
      const name = String(payload.departmentName || '').trim();
      if (!name) throw new Error('Department Name is required.');
      if (db.departments.some((d) => d.departmentName.toLowerCase() === name.toLowerCase())) {
        throw new Error('Department already exists.');
      }
      const dept = {
        departmentId: `DEPT-${String(db.departments.length + 1).padStart(3, '0')}`,
        departmentName: name,
        departmentHead: String(payload.departmentHead || '').trim(),
        status: 'Active',
      };
      db.departments.push(dept);
      saveDb(db);
      return { success: true, department: dept };
    }

    case 'updateDepartment': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can update departments.');
      const idx = db.departments.findIndex((d) => d.departmentId === payload.departmentId);
      if (idx === -1) throw new Error('Department not found.');
      const target = db.departments[idx];
      const oldName = target.departmentName;
      const newName = payload.departmentName !== undefined ? String(payload.departmentName).trim() : oldName;
      if (!newName) throw new Error('Department Name cannot be empty.');
      if (
        newName.toLowerCase() !== oldName.toLowerCase() &&
        db.departments.some((d) => d.departmentId !== payload.departmentId && d.departmentName.toLowerCase() === newName.toLowerCase())
      ) {
        throw new Error('Another department with this name already exists.');
      }
      db.departments[idx] = {
        ...target,
        departmentName: newName,
        departmentHead: payload.departmentHead !== undefined ? String(payload.departmentHead).trim() : target.departmentHead,
        status: payload.status ?? target.status,
      };
      if (newName !== oldName) {
        db.employees.forEach((e) => {
          if (e.department === oldName) e.department = newName;
        });
        db.updates.forEach((u) => {
          if (u.department === oldName) u.department = newName;
        });
        (db.todos || []).forEach((t) => {
          if (t.department === oldName) t.department = newName;
        });
      }
      saveDb(db);
      return { success: true, department: db.departments[idx] };
    }

    case 'deleteDepartment': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can delete departments.');
      const idx = db.departments.findIndex((d) => d.departmentId === payload.departmentId);
      if (idx === -1) throw new Error('Department not found.');
      const deptName = db.departments[idx].departmentName;
      const assigned = db.employees.filter((e) => e.department === deptName);
      if (assigned.length > 0) {
        throw new Error(`Cannot delete "${deptName}" because ${assigned.length} employee(s) are assigned to it.`);
      }
      db.departments.splice(idx, 1);
      saveDb(db);
      return { success: true, message: 'Department deleted successfully.' };
    }

    case 'getEmployees': {
      let list = db.employees.map(({ password: _p, ...rest }) => rest);
      if (!isAdmin) {
        list = list.filter((e) => e.employeeId === currentUser.employeeId);
      } else if (payload.department && payload.department !== 'All') {
        list = list.filter((e) => e.department === payload.department);
      }
      return { success: true, employees: list };
    }

    case 'addEmployee': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can add employees.');
      const uname = String(payload.username || '').trim().toLowerCase();
      if (db.employees.some((e) => e.username.toLowerCase() === uname)) {
        throw new Error('Username already exists.');
      }
      const role = payload.role === 'Admin' ? 'Admin' : 'Employee';
      const newEmp = {
        employeeId: `EMP-${String(db.employees.length + 1).padStart(3, '0')}`,
        employeeName: String(payload.employeeName || '').trim(),
        department: String(payload.department || '').trim(),
        designation: String(payload.designation || '').trim(),
        username: uname,
        password: String(payload.password || ''),
        reportingManager: String(payload.reportingManager || '').trim(),
        status: 'Active',
        role,
      };
      db.employees.push(newEmp);
      saveDb(db);
      const { password: _p, ...safeEmp } = newEmp;
      return { success: true, employee: safeEmp };
    }

    case 'updateEmployee': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can update employees.');
      const idx = db.employees.findIndex((e) => e.employeeId === payload.employeeId);
      if (idx === -1) throw new Error('Employee not found.');
      const target = db.employees[idx];
      const newUname = payload.username !== undefined
        ? String(payload.username).trim().toLowerCase()
        : target.username;
      if (!newUname) throw new Error('Username cannot be empty.');
      if (newUname !== target.username) {
        if (db.employees.some((e) => e.username.toLowerCase() === newUname && e.employeeId !== payload.employeeId)) {
          throw new Error('Username already exists.');
        }
        if (!payload.newPassword || payload.newPassword.length < 6) {
          throw new Error('Please enter a new password (min 6 characters) when changing username.');
        }
      }
      db.employees[idx] = {
        ...target,
        employeeName: payload.employeeName ?? target.employeeName,
        department: payload.department ?? target.department,
        designation: payload.designation ?? target.designation,
        username: newUname,
        reportingManager: payload.reportingManager ?? target.reportingManager,
        status: payload.status ?? target.status,
        role: payload.role === 'Admin' ? 'Admin' : 'Employee',
        password: payload.newPassword && payload.newPassword.length >= 6 ? payload.newPassword : target.password,
      };
      saveDb(db);
      return { success: true, message: 'Employee updated successfully.' };
    }

    case 'deleteEmployee': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can delete employees.');
      if (payload.employeeId === currentUser.employeeId) {
        throw new Error('You cannot delete your own active Admin account.');
      }
      const idx = db.employees.findIndex((e) => e.employeeId === payload.employeeId);
      if (idx === -1) throw new Error('Employee not found.');
      db.employees.splice(idx, 1);
      saveDb(db);
      return { success: true, message: 'Employee deleted successfully.' };
    }

    case 'submitDailyWork': {
      if (isAdmin) {
        throw new Error('Admin accounts do not submit employee daily work updates.');
      }
      const now = new Date();
      const sub = {
        submissionId: `SUB-${Date.now().toString().slice(-6)}`,
        submissionDate: now.toISOString().slice(0, 10),
        submissionTime: now.toTimeString().slice(0, 8),
        employeeId: currentUser.employeeId,
        employeeName: currentUser.employeeName,
        department: currentUser.department,
        workCategory: payload.workCategory,
        taskDescription: payload.taskDescription,
        workCompleted: payload.workCompleted,
        workPending: payload.workPending || '',
        currentStatus: payload.currentStatus,
        remarks: payload.remarks || '',
        tomorrowsPlannedWork: payload.tomorrowsPlannedWork || '',
        managementComments: '',
      };
      db.updates.unshift(sub);
      saveDb(db);
      return { success: true, submission: sub };
    }

    case 'getDailyUpdates': {
      let list = [...db.updates];
      if (!isAdmin) {
        list = list.filter((u) => u.employeeId === currentUser.employeeId);
      } else {
        if (payload.department && payload.department !== 'All') {
          list = list.filter((u) => u.department === payload.department);
        }
        if (payload.employeeId && payload.employeeId !== 'All') {
          list = list.filter((u) => u.employeeId === payload.employeeId);
        }
      }
      if (payload.date) list = list.filter((u) => u.submissionDate === payload.date);
      if (payload.status && payload.status !== 'All') {
        list = list.filter((u) => u.currentStatus === payload.status);
      }
      return { success: true, updates: list };
    }

    case 'addManagementComment': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can add review comments.');
      const idx = db.updates.findIndex((u) => u.submissionId === payload.submissionId);
      if (idx === -1) throw new Error('Submission not found.');
      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const line = `[Admin - ${currentUser.employeeName} (${stamp})]: ${payload.comment}`;
      db.updates[idx].managementComments = db.updates[idx].managementComments
        ? `${db.updates[idx].managementComments}\n${line}`
        : line;
      saveDb(db);
      return { success: true, managementComments: db.updates[idx].managementComments };
    }

    case 'getDashboardSummary': {
      const targetDate = payload.date || new Date().toISOString().slice(0, 10);
      const activeEmps = db.employees.filter((e) => e.status === 'Active' && e.role === 'Employee');
      let scopedEmps = activeEmps;
      if (!isAdmin) {
        scopedEmps = activeEmps.filter((e) => e.employeeId === currentUser.employeeId);
      } else if (payload.department && payload.department !== 'All') {
        scopedEmps = activeEmps.filter((e) => e.department === payload.department);
      }

      const dateUpdates = db.updates.filter((u) => {
        if (u.submissionDate !== targetDate) return false;
        if (!isAdmin) return u.employeeId === currentUser.employeeId;
        if (payload.department && payload.department !== 'All') return u.department === payload.department;
        return true;
      });

      const submittedIds = new Set(dateUpdates.map((u) => u.employeeId));
      const notSubmittedEmployees = scopedEmps
        .filter((e) => !submittedIds.has(e.employeeId))
        .map((e) => ({
          employeeId: e.employeeId,
          employeeName: e.employeeName,
          department: e.department,
          designation: e.designation,
        }));

      const deptCounts = {};
      activeEmps.forEach((e) => {
        deptCounts[e.department] = (deptCounts[e.department] || 0) + 1;
      });

      return {
        success: true,
        summary: {
          date: targetDate,
          totalEmployees: scopedEmps.length,
          todaySubmissions: dateUpdates.length,
          submittedEmployeesCount: submittedIds.size,
          notSubmittedCount: notSubmittedEmployees.length,
          notSubmittedEmployees,
          completedTasks: dateUpdates.filter((u) => u.currentStatus === 'Completed').length,
          inProgressTasks: dateUpdates.filter((u) => u.currentStatus === 'In Progress').length,
          pendingTasks: dateUpdates.filter((u) => u.currentStatus === 'Pending').length,
          departmentCounts: deptCounts,
        },
      };
    }

    case 'getTodos': {
      let list = [...(db.todos || [])];
      if (!isAdmin) {
        list = list.filter((t) => t.employeeId === currentUser.employeeId);
      } else {
        if (payload.department && payload.department !== 'All') {
          list = list.filter((t) => t.department === payload.department);
        }
        if (payload.employeeId && payload.employeeId !== 'All') {
          list = list.filter((t) => t.employeeId === payload.employeeId);
        }
      }
      if (payload.status && payload.status !== 'All') {
        list = list.filter((t) => t.status === payload.status);
      }
      return { success: true, todos: list };
    }

    case 'addTodo': {
      const todo = {
        todoId: `TODO-${Date.now().toString().slice(-6)}`,
        createdDate: new Date().toISOString().slice(0, 10),
        employeeId: currentUser.employeeId,
        employeeName: currentUser.employeeName,
        department: currentUser.department,
        taskTitle: String(payload.taskTitle || '').trim(),
        priority: payload.priority || 'Medium',
        dueDate: payload.dueDate || '',
        status: payload.status || 'Pending',
        notes: String(payload.notes || '').trim(),
      };
      db.todos = db.todos || [];
      db.todos.unshift(todo);
      saveDb(db);
      return { success: true, todo };
    }

    case 'updateTodo': {
      db.todos = db.todos || [];
      const idx = db.todos.findIndex((t) => t.todoId === payload.todoId);
      if (idx === -1) throw new Error('To-Do item not found.');
      if (!isAdmin && db.todos[idx].employeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      db.todos[idx] = {
        ...db.todos[idx],
        taskTitle: payload.taskTitle ?? db.todos[idx].taskTitle,
        priority: payload.priority ?? db.todos[idx].priority,
        dueDate: payload.dueDate ?? db.todos[idx].dueDate,
        status: payload.status ?? db.todos[idx].status,
        notes: payload.notes ?? db.todos[idx].notes,
      };
      saveDb(db);
      return { success: true };
    }

    case 'deleteTodo': {
      db.todos = db.todos || [];
      const idx = db.todos.findIndex((t) => t.todoId === payload.todoId);
      if (idx === -1) throw new Error('To-Do item not found.');
      if (!isAdmin && db.todos[idx].employeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      db.todos.splice(idx, 1);
      saveDb(db);
      return { success: true };
    }

    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
