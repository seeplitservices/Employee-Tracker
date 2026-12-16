import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import Layout from './components/Layout';
import EmployeeDashboard from './components/EmployeeDashboard';
import ManagementDashboard from './components/ManagementDashboard';
import AdminPanel from './components/AdminPanel';
import { isExecutiveRole } from './constants/workCategories';

function AppShell() {
  const { isAuthenticated, user, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState('employee-dashboard');

  useEffect(() => {
    if (!user) return;
    if (user.role === 'Employee') {
      setActiveTab('employee-dashboard');
    } else if (user.role === 'Admin') {
      setActiveTab('admin-employees');
    } else if (user.role === 'Department Head' || isExecutiveRole(user.role)) {
      setActiveTab('management-dashboard');
    }
  }, [user]);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-[#0F294A] font-semibold">
        Loading Saravanan Work Tracker...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'employee-dashboard' && <EmployeeDashboard />}
      {activeTab === 'management-dashboard' && <ManagementDashboard />}
      {activeTab === 'admin-employees' && <AdminPanel mode="employees" />}
      {activeTab === 'admin-departments' && <AdminPanel mode="departments" />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
