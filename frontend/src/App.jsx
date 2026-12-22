import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import Layout from './components/Layout';
import EmployeeDashboard from './components/EmployeeDashboard';
import ManagementDashboard from './components/ManagementDashboard';
import AdminPanel from './components/AdminPanel';
import { isAdminRole } from './constants/workCategories';

function AppShell() {
  const { isAuthenticated, user, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState('emp-dashboard');

  useEffect(() => {
    if (!user) return;
    if (isAdminRole(user.role)) {
      setActiveTab('admin-dashboard');
    } else {
      setActiveTab('emp-dashboard');
    }
  }, [user]);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-[#0F294A] font-semibold">
        Loading SEEPL Daily Work Updates...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const isAdmin = isAdminRole(user?.role);

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {isAdmin ? (
        <>
          {(activeTab === 'admin-dashboard' ||
            activeTab === 'admin-updates' ||
            activeTab === 'admin-todos' ||
            activeTab === 'admin-ongoing' ||
            activeTab === 'admin-completed' ||
            activeTab === 'admin-pending' ||
            activeTab === 'admin-reports') && (
            <ManagementDashboard activeView={activeTab} />
          )}
          {activeTab === 'admin-employees' && <AdminPanel mode="employees" />}
          {activeTab === 'admin-departments' && <AdminPanel mode="departments" />}
        </>
      ) : (
        <EmployeeDashboard activeView={activeTab} />
      )}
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
