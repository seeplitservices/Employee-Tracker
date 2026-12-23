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

  const activities = [
    {
      activityId: 'ACT-DEMO-001',
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      workTitle: 'BOQ Preparation',
      workDescription: 'Prepare LT Panel BOQ for Chennai Metro Substation',
      workCategory: 'BOQ',
      workStatus: 'Completed',
      startDate: yesterday,
      startTime: '09:15:00',
      endDate: yesterday,
      endTime: '12:15:00',
      totalDuration: '3 Hours',
      lastUpdatedDate: yesterday,
      lastUpdatedTime: '12:15:00',
      progressHistory: [
        { progressId: 'PRG-1', activityId: 'ACT-DEMO-001', employeeId: 'EMP-002', progressDescription: 'Work Started', updateDate: yesterday, updateTime: '09:15:00' },
        { progressId: 'PRG-2', activityId: 'ACT-DEMO-001', employeeId: 'EMP-002', progressDescription: 'Completed switchgear line items', updateDate: yesterday, updateTime: '10:30:00' },
        { progressId: 'PRG-3', activityId: 'ACT-DEMO-001', employeeId: 'EMP-002', progressDescription: 'Updated busbar & cable gland quantities', updateDate: yesterday, updateTime: '11:45:00' },
        { progressId: 'PRG-4', activityId: 'ACT-DEMO-001', employeeId: 'EMP-002', progressDescription: 'Work Ended (3 Hours)', updateDate: yesterday, updateTime: '12:15:00' },
      ],
    },
    {
      activityId: 'ACT-DEMO-002',
      employeeId: 'EMP-002',
      employeeName: 'Arun Prakash',
      department: 'Project',
      workTitle: 'Vendor Quotation Follow-up',
      workDescription: 'Follow up with Siemens & ABB for 1250A ACB quotes',
      workCategory: 'Quotation',
      workStatus: 'In Progress',
      startDate: today,
      startTime: '09:30:00',
      endDate: '',
      endTime: '',
      totalDuration: '',
      lastUpdatedDate: today,
      lastUpdatedTime: '11:00:00',
      progressHistory: [
        { progressId: 'PRG-5', activityId: 'ACT-DEMO-002', employeeId: 'EMP-002', progressDescription: 'Work Started', updateDate: today, updateTime: '09:30:00' },
        { progressId: 'PRG-6', activityId: 'ACT-DEMO-002', employeeId: 'EMP-002', progressDescription: 'Received Siemens quote; awaiting ABB revision', updateDate: today, updateTime: '11:00:00' },
      ],
    },
  ];

  const momReminders = [
    {
      reminderId: 'REM-DEMO-001',
      momId: 'MOM-20261220-01',
      discussionPoint: 'Weekly Project Review – Metro Substation LT Panel Delivery',
      actionPoint: 'Submit final copper busbar BOQ & vendor delivery schedule',
      assignedBy: 'System Administrator',
      assignedEmployeeId: 'EMP-002',
      assignedDate: yesterday,
      targetDate: today,
      acknowledgementStatus: 'Pending',
      taskStatus: 'Pending',
    },
    {
      reminderId: 'REM-DEMO-002',
      momId: 'MOM-20261218-04',
      discussionPoint: 'Design Freeze Meeting – 11kV VCB Panel',
      actionPoint: 'Upload revised GA drawing Rev-02 for client sign-off',
      assignedBy: 'System Administrator',
      assignedEmployeeId: 'EMP-002',
      assignedDate: yesterday,
      targetDate: yesterday,
      acknowledgementStatus: 'Pending',
      taskStatus: 'In Progress',
    },
  ];

  return { departments, employees, updates, todos, activities, momReminders };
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
        submissionDate: payload.submissionDate || now.toISOString().slice(0, 10),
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
        updateHistory: [
          {
            progressId: `PRG-${Date.now()}`,
            activityId: '',
            employeeId: currentUser.employeeId,
            progressDescription: `[${payload.currentStatus}] ${payload.workCompleted}`,
            updateDate: payload.submissionDate || now.toISOString().slice(0, 10),
            updateTime: now.toTimeString().slice(0, 8),
          },
        ],
      };
      db.updates.unshift(sub);
      saveDb(db);
      return { success: true, submission: sub };
    }

    case 'updateDailyWork': {
      const idx = db.updates.findIndex((u) => u.submissionId === payload.submissionId);
      if (idx === -1) throw new Error('Daily work update not found.');
      const target = db.updates[idx];
      if (!isAdmin && target.employeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      const now = new Date();
      const updDate = payload.updateDate || now.toISOString().slice(0, 10);
      const updTime = payload.updateTime
        ? (payload.updateTime.length === 5 ? `${payload.updateTime}:00` : payload.updateTime)
        : now.toTimeString().slice(0, 8);
      const nextStatus = payload.currentStatus ?? target.currentStatus;
      const logEntry = {
        progressId: `PRG-${Date.now()}`,
        activityId: target.submissionId,
        employeeId: target.employeeId,
        progressDescription: `[${nextStatus}] ${payload.progressNote || payload.workCompleted || 'Status updated'}`,
        updateDate: updDate,
        updateTime: updTime,
      };
      const updated = {
        ...target,
        submissionDate: payload.submissionDate || target.submissionDate,
        submissionTime: now.toTimeString().slice(0, 8),
        workCategory: payload.workCategory ?? target.workCategory,
        taskDescription: payload.taskDescription ?? target.taskDescription,
        workCompleted: payload.workCompleted ?? target.workCompleted,
        workPending: payload.workPending ?? target.workPending,
        currentStatus: nextStatus,
        remarks: payload.remarks ?? target.remarks,
        tomorrowsPlannedWork: payload.tomorrowsPlannedWork ?? target.tomorrowsPlannedWork,
        updateHistory: [...(target.updateHistory || []), logEntry],
      };
      db.updates[idx] = updated;
      if (updated.currentStatus === 'Completed') {
        (db.todos || []).forEach((t) => {
          if (t.sourceMainId === updated.submissionId && t.status !== 'Completed') {
            t.status = 'Completed';
          }
        });
      }
      saveDb(db);
      return { success: true, submission: updated };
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
        sourceType: 'Manual',
        sourceMainId: '',
        sourceFollowUpId: '',
        sourceTitle: '',
        category: payload.category || '',
        reminderDate: payload.reminderDate || '',
      };
      db.todos = db.todos || [];
      db.todos.unshift(todo);
      saveDb(db);
      return { success: true, todo };
    }

    case 'pushToTodo': {
      db.todos = db.todos || [];
      const sourceType = payload.sourceType || 'MainWork';
      const sourceMainId = String(payload.sourceMainId || '').trim();
      const sourceFollowUpId = String(payload.sourceFollowUpId || '').trim();
      const sourceTitle = String(payload.sourceTitle || '').trim();
      const taskTitle = String(payload.taskTitle || sourceTitle || '').trim();
      const dueDate = payload.dueDate || new Date().toISOString().slice(0, 10);
      const notes = String(payload.notes || '').trim();
      const category = String(payload.category || '').trim();
      const reminderDate = payload.reminderDate || '';

      const existingIdx = db.todos.findIndex(
        (t) =>
          t.employeeId === currentUser.employeeId &&
          String(t.sourceMainId || '') === sourceMainId &&
          String(t.sourceFollowUpId || '') === sourceFollowUpId
      );

      if (existingIdx !== -1) {
        db.todos[existingIdx] = {
          ...db.todos[existingIdx],
          taskTitle,
          dueDate,
          notes,
          sourceTitle,
          category,
          reminderDate: reminderDate || db.todos[existingIdx].reminderDate || '',
        };
        saveDb(db);
        return { success: true, updated: true, todo: db.todos[existingIdx] };
      }

      const todo = {
        todoId: `TODO-${Date.now().toString().slice(-6)}`,
        createdDate: new Date().toISOString().slice(0, 10),
        employeeId: currentUser.employeeId,
        employeeName: currentUser.employeeName,
        department: currentUser.department,
        taskTitle,
        priority: payload.priority || 'Medium',
        dueDate,
        status: payload.status || 'Pending',
        notes,
        sourceType,
        sourceMainId,
        sourceFollowUpId,
        sourceTitle,
        category,
        reminderDate,
      };
      db.todos.unshift(todo);
      saveDb(db);
      return { success: true, created: true, todo };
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
        reminderDate: payload.reminderDate ?? db.todos[idx].reminderDate,
      };

      if (payload.status === 'Completed' && payload.confirmSourceCompletion === true) {
        const mainId = db.todos[idx].sourceMainId;
        if (mainId) {
          const actIdx = (db.activities || []).findIndex((a) => a.activityId === mainId);
          if (actIdx !== -1 && db.activities[actIdx].workStatus !== 'Completed') {
            const now = new Date();
            const dStr = now.toISOString().slice(0, 10);
            const tStr = now.toTimeString().slice(0, 8);
            db.activities[actIdx].workStatus = 'Completed';
            db.activities[actIdx].endDate = dStr;
            db.activities[actIdx].endTime = tStr;
            db.activities[actIdx].lastUpdatedDate = dStr;
            db.activities[actIdx].lastUpdatedTime = tStr;
            db.activities[actIdx].totalDuration = db.activities[actIdx].totalDuration || 'Completed via To-Do';
          }
          const updIdx = (db.updates || []).findIndex((u) => u.submissionId === mainId);
          if (updIdx !== -1) {
            db.updates[updIdx].currentStatus = 'Completed';
          }
        }
      }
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

    case 'getActivities': {
      let list = [...(db.activities || [])];
      if (!isAdmin) {
        list = list.filter((a) => a.employeeId === currentUser.employeeId);
      } else {
        if (payload.department && payload.department !== 'All') {
          list = list.filter((a) => a.department === payload.department);
        }
        if (payload.employeeId && payload.employeeId !== 'All') {
          list = list.filter((a) => a.employeeId === payload.employeeId);
        }
      }
      if (payload.status && payload.status !== 'All') {
        list = list.filter((a) => a.workStatus === payload.status);
      }
      if (payload.date) {
        list = list.filter((a) => a.startDate === payload.date || a.lastUpdatedDate === payload.date);
      }
      return { success: true, activities: list };
    }

    case 'createActivity': {
      if (isAdmin) throw new Error('Admin accounts do not create employee activities.');
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      const actId = `ACT-${Date.now().toString().slice(-6)}`;
      const startNow = Boolean(payload.startImmediately);
      const act = {
        activityId: actId,
        employeeId: currentUser.employeeId,
        employeeName: currentUser.employeeName,
        department: currentUser.department,
        workTitle: String(payload.workTitle || '').trim(),
        workDescription: String(payload.workDescription || '').trim(),
        workCategory: payload.workCategory || 'Other',
        workStatus: startNow ? 'In Progress' : 'Pending',
        startDate: startNow ? dateStr : '',
        startTime: startNow ? timeStr : '',
        endDate: '',
        endTime: '',
        totalDuration: '',
        lastUpdatedDate: dateStr,
        lastUpdatedTime: timeStr,
        progressHistory: startNow
          ? [{ progressId: `PRG-${Date.now()}`, activityId: actId, employeeId: currentUser.employeeId, progressDescription: 'Work Started', updateDate: dateStr, updateTime: timeStr }]
          : [],
      };
      db.activities = db.activities || [];
      db.activities.unshift(act);
      saveDb(db);
      return { success: true, activity: act };
    }

    case 'startActivity': {
      db.activities = db.activities || [];
      const idx = db.activities.findIndex((a) => a.activityId === payload.activityId);
      if (idx === -1) throw new Error('Activity not found.');
      const act = db.activities[idx];
      if (act.employeeId !== currentUser.employeeId) throw new Error('Forbidden');
      if (act.startDate && act.startTime) throw new Error('Activity has already been started.');
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      act.workStatus = 'In Progress';
      act.startDate = dateStr;
      act.startTime = timeStr;
      act.lastUpdatedDate = dateStr;
      act.lastUpdatedTime = timeStr;
      act.progressHistory = act.progressHistory || [];
      act.progressHistory.push({
        progressId: `PRG-${Date.now()}`,
        activityId: act.activityId,
        employeeId: currentUser.employeeId,
        progressDescription: 'Work Started',
        updateDate: dateStr,
        updateTime: timeStr,
      });
      saveDb(db);
      return { success: true, startDate: dateStr, startTime: timeStr };
    }

    case 'updateActivityProgress': {
      db.activities = db.activities || [];
      const idx = db.activities.findIndex((a) => a.activityId === payload.activityId);
      if (idx === -1) throw new Error('Activity not found.');
      const act = db.activities[idx];
      if (act.employeeId !== currentUser.employeeId) throw new Error('Forbidden');
      if (act.workStatus === 'Completed') throw new Error('Completed activities cannot be updated.');
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      if (!act.startDate || !act.startTime) {
        act.workStatus = 'In Progress';
        act.startDate = dateStr;
        act.startTime = timeStr;
      }
      act.lastUpdatedDate = dateStr;
      act.lastUpdatedTime = timeStr;
      const entry = {
        progressId: `PRG-${Date.now()}`,
        activityId: act.activityId,
        employeeId: currentUser.employeeId,
        progressDescription: String(payload.progressDescription || '').trim(),
        updateDate: dateStr,
        updateTime: timeStr,
      };
      act.progressHistory = act.progressHistory || [];
      act.progressHistory.push(entry);
      saveDb(db);
      return { success: true, progress: entry };
    }

    case 'endActivity': {
      db.activities = db.activities || [];
      const idx = db.activities.findIndex((a) => a.activityId === payload.activityId);
      if (idx === -1) throw new Error('Activity not found.');
      const act = db.activities[idx];
      if (act.employeeId !== currentUser.employeeId) throw new Error('Forbidden');
      if (act.workStatus === 'Completed') throw new Error('Activity is already completed.');
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      const sDate = act.startDate || dateStr;
      const sTime = act.startTime || timeStr;
      const diffMs = Math.max(0, new Date(`${dateStr}T${timeStr}`) - new Date(`${sDate}T${sTime}`));
      const totalMins = Math.round(diffMs / 60000);
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      const duration = hrs === 0 ? `${mins} Mins` : mins === 0 ? `${hrs} Hours` : `${hrs} Hours ${mins} Mins`;
      act.workStatus = 'Completed';
      act.startDate = sDate;
      act.startTime = sTime;
      act.endDate = dateStr;
      act.endTime = timeStr;
      act.totalDuration = duration;
      act.lastUpdatedDate = dateStr;
      act.lastUpdatedTime = timeStr;
      act.progressHistory = act.progressHistory || [];
      act.progressHistory.push({
        progressId: `PRG-${Date.now()}`,
        activityId: act.activityId,
        employeeId: currentUser.employeeId,
        progressDescription: payload.finalNotes ? `Work Ended: ${payload.finalNotes}` : `Work Ended (${duration})`,
        updateDate: dateStr,
        updateTime: timeStr,
      });
      (db.todos || []).forEach((t) => {
        if (t.sourceMainId === act.activityId && t.status !== 'Completed') {
          t.status = 'Completed';
        }
      });
      saveDb(db);
      return { success: true, endDate: dateStr, endTime: timeStr, totalDuration: duration };
    }

    case 'getMomReminders': {
      const todayStr = new Date().toISOString().slice(0, 10);
      const empMap = {};
      db.employees.forEach((e) => { empMap[e.employeeId] = e; });
      let list = (db.momReminders || []).map((r) => {
        const diffDays = r.targetDate
          ? Math.round((new Date(`${r.targetDate}T00:00:00`) - new Date(`${todayStr}T00:00:00`)) / 86400000)
          : 99;
        const emp = empMap[r.assignedEmployeeId];
        return {
          ...r,
          assignedEmployeeName: emp ? emp.employeeName : r.assignedEmployeeId,
          department: emp ? emp.department : '',
          isOverdue: r.taskStatus !== 'Completed' && diffDays < 0,
          isApproaching: r.taskStatus !== 'Completed' && diffDays >= 0 && diffDays <= 2,
        };
      });
      if (!isAdmin) {
        list = list.filter((m) => m.assignedEmployeeId === currentUser.employeeId);
      } else if (payload.employeeId && payload.employeeId !== 'All') {
        list = list.filter((m) => m.assignedEmployeeId === payload.employeeId);
      }
      return { success: true, reminders: list };
    }

    case 'addMomReminder': {
      if (!isAdmin) throw new Error('Forbidden: Only Admin can assign MOM reminders.');
      const todayStr = new Date().toISOString().slice(0, 10);
      const rem = {
        reminderId: `REM-${Date.now().toString().slice(-6)}`,
        momId: payload.momId || `MOM-${todayStr.replace(/-/g, '')}`,
        discussionPoint: payload.discussionPoint || payload.actionPoint,
        actionPoint: payload.actionPoint,
        assignedBy: payload.assignedBy || currentUser.employeeName,
        assignedEmployeeId: payload.assignedEmployeeId,
        assignedDate: todayStr,
        targetDate: payload.targetDate,
        acknowledgementStatus: 'Pending',
        taskStatus: 'Pending',
      };
      db.momReminders = db.momReminders || [];
      db.momReminders.unshift(rem);
      saveDb(db);
      return { success: true, reminder: rem };
    }

    case 'acknowledgeMomReminder': {
      db.momReminders = db.momReminders || [];
      const idx = db.momReminders.findIndex((r) => r.reminderId === payload.reminderId);
      if (idx === -1) throw new Error('MOM Reminder not found.');
      if (!isAdmin && db.momReminders[idx].assignedEmployeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      db.momReminders[idx].acknowledgementStatus = payload.acknowledgementStatus || 'Acknowledged';
      if (payload.taskStatus) db.momReminders[idx].taskStatus = payload.taskStatus;
      saveDb(db);
      return { success: true };
    }

    case 'getNotifications': {
      const todayStr = new Date().toISOString().slice(0, 10);
      const notifications = [];
      (db.momReminders || []).forEach((r) => {
        if (!isAdmin && r.assignedEmployeeId !== currentUser.employeeId) return;
        if (r.taskStatus === 'Completed') return;
        const diffDays = r.targetDate
          ? Math.round((new Date(`${r.targetDate}T00:00:00`) - new Date(`${todayStr}T00:00:00`)) / 86400000)
          : 99;
        const item = {
          ...r,
          isOverdue: diffDays < 0,
          isApproaching: diffDays >= 0 && diffDays <= 2,
        };
        if (item.isOverdue) {
          notifications.push({
            id: `NOTIF-OVR-${r.reminderId}`,
            type: 'overdue',
            title: 'Overdue MOM Action Point',
            message: `${r.actionPoint} (Target: ${r.targetDate})`,
            reminder: item,
          });
        } else if (item.isApproaching) {
          notifications.push({
            id: `NOTIF-APP-${r.reminderId}`,
            type: 'approaching',
            title: 'Upcoming Task Deadline',
            message: `${r.actionPoint} (Due: ${r.targetDate})`,
            reminder: item,
          });
        }
        if (r.acknowledgementStatus !== 'Acknowledged') {
          notifications.push({
            id: `NOTIF-ACK-${r.reminderId}`,
            type: 'acknowledgement',
            title: 'New MOM Action Point Awaiting Acknowledgement',
            message: r.actionPoint,
            reminder: item,
          });
        }
      });
      return { success: true, unreadCount: notifications.length, notifications };
    }

    case 'getDashboardBundle': {
      const [deptsRes, empsRes, updRes, todoRes, actRes, momRes, notifRes] = await Promise.all([
        demoRequest('getDepartments', {}, token),
        demoRequest('getEmployees', {}, token),
        demoRequest('getDailyUpdates', {}, token),
        demoRequest('getTodos', {}, token),
        demoRequest('getActivities', {}, token),
        demoRequest('getMomReminders', {}, token),
        demoRequest('getNotifications', {}, token),
      ]);
      return {
        success: true,
        bundle: {
          departments: deptsRes.departments || [],
          employees: empsRes.employees || [],
          updates: updRes.updates || [],
          todos: todoRes.todos || [],
          activities: actRes.activities || [],
          momReminders: momRes.reminders || [],
          notifications: notifRes.notifications || [],
        },
      };
    }

    case 'deleteDailyUpdate': {
      const idx = db.updates.findIndex((u) => u.submissionId === payload.submissionId);
      if (idx === -1) throw new Error('Work update not found.');
      if (!isAdmin && db.updates[idx].employeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      db.updates.splice(idx, 1);
      saveDb(db);
      return { success: true };
    }

    case 'deleteActivity': {
      db.activities = db.activities || [];
      const idx = db.activities.findIndex((a) => a.activityId === payload.activityId);
      if (idx === -1) throw new Error('Activity not found.');
      if (!isAdmin && db.activities[idx].employeeId !== currentUser.employeeId) {
        throw new Error('Forbidden');
      }
      db.activities.splice(idx, 1);
      saveDb(db);
      return { success: true };
    }

    case 'deleteMomReminder': {
      if (!isAdmin) throw new Error('Forbidden');
      db.momReminders = db.momReminders || [];
      const idx = db.momReminders.findIndex((r) => r.reminderId === payload.reminderId);
      if (idx === -1) throw new Error('MOM Reminder not found.');
      db.momReminders.splice(idx, 1);
      saveDb(db);
      return { success: true };
    }

    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
