import React, { useState, useEffect, useCallback } from 'react';
import { UserPlus, Building2, Edit3, Trash2, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_OPTIONS } from '../constants/workCategories';
import StatusBadge from './StatusBadge';

export default function AdminPanel({ mode = 'employees' }) {
  const { user, callApi } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Add/Edit Department state
  const [deptName, setDeptName] = useState('');
  const [deptHead, setDeptHead] = useState('');
  const [savingDept, setSavingDept] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptEditForm, setDeptEditForm] = useState({
    departmentName: '',
    departmentHead: '',
    status: 'Active',
  });
  const [savingDeptEdit, setSavingDeptEdit] = useState(false);

  // Add/Edit Employee modal state
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    employeeName: '',
    department: '',
    designation: '',
    username: '',
    password: '',
    reportingManager: '',
    role: 'Employee',
    status: 'Active',
  });
  const [savingEmp, setSavingEmp] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [empRes, deptRes] = await Promise.all([
        callApi('getEmployees', {}),
        callApi('getDepartments', {}),
      ]);
      setEmployees(empRes.employees || []);
      setDepartments(deptRes.departments || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [callApi]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setError('');
    setSavingDept(true);
    try {
      await callApi('addDepartment', {
        departmentName: deptName.trim(),
        departmentHead: deptHead.trim(),
      });
      setDeptName('');
      setDeptHead('');
      showToast('Department added successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to add department.');
    } finally {
      setSavingDept(false);
    }
  };

  const openEditDepartment = (dept) => {
    setEditingDept(dept);
    setDeptEditForm({
      departmentName: dept.departmentName,
      departmentHead: dept.departmentHead || '',
      status: dept.status || 'Active',
    });
    setDeptModalOpen(true);
  };

  const handleSaveDepartmentEdit = async (e) => {
    e.preventDefault();
    if (!editingDept) return;
    setError('');
    setSavingDeptEdit(true);
    try {
      await callApi('updateDepartment', {
        departmentId: editingDept.departmentId,
        departmentName: deptEditForm.departmentName,
        departmentHead: deptEditForm.departmentHead,
        status: deptEditForm.status,
      });
      setDeptModalOpen(false);
      showToast('Department updated successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update department.');
    } finally {
      setSavingDeptEdit(false);
    }
  };

  const handleDeleteDepartment = async (dept) => {
    if (!window.confirm(`Delete department "${dept.departmentName}" (${dept.departmentId})?`)) {
      return;
    }
    setError('');
    try {
      await callApi('deleteDepartment', { departmentId: dept.departmentId });
      showToast(`Department "${dept.departmentName}" deleted.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete department.');
    }
  };

  const openAddEmployee = () => {
    setEditingEmp(null);
    setEmpForm({
      employeeName: '',
      department: departments[0]?.departmentName || 'Project',
      designation: '',
      username: '',
      password: '',
      reportingManager: '',
      role: 'Employee',
      status: 'Active',
    });
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      employeeName: emp.employeeName,
      department: emp.department,
      designation: emp.designation,
      username: emp.username,
      password: '',
      reportingManager: emp.reportingManager || '',
      role: emp.role || 'Employee',
      status: emp.status || 'Active',
    });
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setError('');
    setSavingEmp(true);
    try {
      if (editingEmp) {
        await callApi('updateEmployee', {
          employeeId: editingEmp.employeeId,
          employeeName: empForm.employeeName,
          department: empForm.department,
          designation: empForm.designation,
          username: empForm.username,
          reportingManager: empForm.reportingManager,
          role: empForm.role,
          status: empForm.status,
          newPassword: empForm.password || undefined,
        });
        showToast('Employee updated successfully.');
      } else {
        await callApi('addEmployee', empForm);
        showToast('Employee added successfully.');
      }
      setEmpModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save employee.');
    } finally {
      setSavingEmp(false);
    }
  };

  const handleDeleteEmployee = async (emp) => {
    if (!window.confirm(`Delete employee "${emp.employeeName}" (${emp.employeeId})? This will remove their login access.`)) {
      return;
    }
    setError('');
    try {
      await callApi('deleteEmployee', { employeeId: emp.employeeId });
      showToast(`Employee ${emp.employeeName} deleted.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete employee.');
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mode === 'departments' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0F294A] flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5" />
              Add New Department
            </h2>
            <form onSubmit={handleAddDepartment} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g. Quality Control"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department Head (Optional)
                </label>
                <input
                  type="text"
                  value={deptHead}
                  onChange={(e) => setDeptHead(e.target.value)}
                  placeholder="Head's Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingDept}
                className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white text-sm font-semibold"
              >
                {savingDept ? 'Adding...' : 'Add Department'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#0F294A]">
                Departments ({departments.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Department ID</th>
                    <th className="py-3 px-4 font-semibold">Department Name</th>
                    <th className="py-3 px-4 font-semibold">Department Head</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">Loading...</td>
                    </tr>
                  ) : (
                    departments.map((d) => (
                      <tr key={d.departmentId} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-xs font-mono text-slate-600">{d.departmentId}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{d.departmentName}</td>
                        <td className="py-3 px-4 text-slate-600">{d.departmentHead || '—'}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={d.status} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openEditDepartment(d)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteDepartment(d)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0F294A]">Employees &amp; User Access</h2>
              <p className="text-xs text-slate-500">
                Add employees dynamically and assign roles (Employee, Department Head, PD, MD, Admin)
              </p>
            </div>
            <button
              onClick={openAddEmployee}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163A66] text-white text-sm font-semibold shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              Add Employee
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">ID</th>
                    <th className="py-3 px-4 font-semibold">Name</th>
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Designation</th>
                    <th className="py-3 px-4 font-semibold">Username</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">Loading...</td>
                    </tr>
                  ) : (
                    employees.map((emp) => (
                      <tr key={emp.employeeId} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-xs font-mono text-slate-600">{emp.employeeId}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{emp.employeeName}</td>
                        <td className="py-3 px-4 text-slate-700">{emp.department}</td>
                        <td className="py-3 px-4 text-slate-600">{emp.designation}</td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-700">{emp.username}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0F294A] text-xs font-semibold">
                            {emp.role}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={emp.status} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openEditEmployee(emp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          {emp.employeeId !== user?.employeeId && (
                            <button
                              onClick={() => handleDeleteEmployee(emp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Department Edit Modal */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <h3 className="text-base font-bold">
                Edit Department ({editingDept?.departmentId})
              </h3>
              <button
                onClick={() => setDeptModalOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDepartmentEdit} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  value={deptEditForm.departmentName}
                  onChange={(e) => setDeptEditForm({ ...deptEditForm, departmentName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department Head
                </label>
                <input
                  type="text"
                  value={deptEditForm.departmentHead}
                  onChange={(e) => setDeptEditForm({ ...deptEditForm, departmentHead: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={deptEditForm.status}
                  onChange={(e) => setDeptEditForm({ ...deptEditForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDeptEdit}
                  className="px-5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white font-semibold"
                >
                  {savingDeptEdit ? 'Saving...' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employee Modal */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingEmp ? `Edit Employee (${editingEmp.employeeId})` : 'Add New Employee'}
              </h3>
              <button
                onClick={() => setEmpModalOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Employee Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={empForm.employeeName}
                    onChange={(e) => setEmpForm({ ...empForm, employeeName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Department *
                  </label>
                  <select
                    value={empForm.department}
                    onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.departmentId} value={d.departmentName}>
                        {d.departmentName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Designation *
                  </label>
                  <input
                    type="text"
                    required
                    value={empForm.designation}
                    onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Reporting Manager
                  </label>
                  <input
                    type="text"
                    value={empForm.reportingManager}
                    onChange={(e) => setEmpForm({ ...empForm, reportingManager: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={empForm.username}
                    onChange={(e) => setEmpForm({ ...empForm, username: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {editingEmp
                      ? empForm.username.trim().toLowerCase() !== editingEmp.username.toLowerCase()
                        ? 'New Password (required for username change) *'
                        : 'New Password (leave blank to keep)'
                      : 'Password (min 6 chars) *'}
                  </label>
                  <input
                    type="password"
                    required={
                      !editingEmp ||
                      empForm.username.trim().toLowerCase() !== editingEmp.username.toLowerCase()
                    }
                    minLength={6}
                    value={empForm.password}
                    onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role *</label>
                  <select
                    value={empForm.role}
                    onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                {editingEmp && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                    <select
                      value={empForm.status}
                      onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEmpModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmp}
                  className="px-5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163A66] disabled:opacity-60 text-white font-semibold"
                >
                  {savingEmp ? 'Saving...' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
