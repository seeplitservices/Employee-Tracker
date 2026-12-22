import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  ListTodo,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Download,
  History,
  LogOut,
  Menu,
  X,
  CalendarDays,
  ShieldCheck,
  Bell,
} from 'lucide-react';
import CompanyLogo from './CompanyLogo';
import { useAuth } from '../context/AuthContext';
import { isDemoMode } from '../services/api';
import { getTodayDateISO, isAdminRole } from '../constants/workCategories';

export default function Layout({ activeTab, setActiveTab, children }) {
  const { user, logout, callApi } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await callApi('getNotifications', {});
      setNotifications(res.notifications || []);
    } catch {
      // ignore transient errors in header polling
    }
  }, [callApi]);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 60000);
    return () => clearInterval(timer);
  }, [fetchNotifications, activeTab]);

  const handleAckFromNotif = async (reminderId) => {
    try {
      await callApi('acknowledgeMomReminder', {
        reminderId,
        acknowledgementStatus: 'Acknowledged',
      });
      await fetchNotifications();
    } catch {
      // ignore
    }
  };

  const adminNav = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'admin-employees', label: 'Employee Management', icon: Users },
    { id: 'admin-departments', label: 'Department Management', icon: Building2 },
    { id: 'admin-updates', label: 'All Daily Work Updates', icon: ClipboardList },
    { id: 'admin-todos', label: 'To-Do List Overview', icon: ListTodo },
    { id: 'admin-ongoing', label: 'Ongoing Work', icon: Clock3 },
    { id: 'admin-completed', label: 'Completed Work', icon: CheckCircle2 },
    { id: 'admin-pending', label: 'Pending Work', icon: AlertTriangle },
    { id: 'admin-reports', label: 'Download Reports', icon: Download },
  ];

  const employeeNav = [
    { id: 'emp-dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { id: 'emp-todos', label: 'My To-Do List', icon: ListTodo },
    { id: 'emp-updates', label: 'Daily Work Updates', icon: ClipboardList },
    { id: 'emp-ongoing', label: 'Ongoing Work', icon: Clock3 },
    { id: 'emp-completed', label: 'Completed Work', icon: CheckCircle2 },
    { id: 'emp-pending', label: 'Pending Work', icon: AlertTriangle },
    { id: 'emp-history', label: 'My Work History', icon: History },
  ];

  const navItems = isAdminRole(user?.role) ? adminNav : employeeNav;

  const handleSelect = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0F294A] text-white">
      <div className="p-5 border-b border-white/10">
        <CompanyLogo light compact />
      </div>

      <div className="px-4 py-4 border-b border-white/10 bg-white/5">
        <div className="text-xs uppercase tracking-wider text-blue-200 font-semibold mb-1">
          Signed in as
        </div>
        <div className="font-semibold text-sm text-white truncate">{user?.employeeName}</div>
        <div className="text-xs text-blue-200 mt-0.5 flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 rounded bg-blue-500/25 text-blue-100 font-medium">
            {user?.role}
          </span>
          <span className="truncate">{user?.department}</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-white text-[#0F294A] shadow-sm'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        {isDemoMode() && (
          <div className="px-3 py-2 rounded-lg bg-amber-400/15 border border-amber-300/30 text-amber-100 text-xs">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Local Demo Mode
            </div>
            <p className="mt-0.5 text-[11px] text-amber-200/90">
              Set VITE_APPS_SCRIPT_URL to connect Google Sheets.
            </p>
          </div>
        )}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-white/10 hover:bg-rose-600/90 text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-white/80 hover:text-white p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <CompanyLogo compact />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-base font-bold text-[#0F294A]">
                SEEPL Daily Work Updates
              </h1>
              <p className="text-xs text-slate-500">
                Saravanan Electricals &amp; Engineering Pvt. Ltd.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
              <CalendarDays className="w-4 h-4 text-[#0F294A]" />
              <span>{getTodayDateISO()}</span>
            </div>

            {/* Notification Bell & History */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 bg-[#0F294A] text-white flex items-center justify-between">
                    <span className="text-xs font-bold">
                      Notification History ({notifications.length})
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-blue-200 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No pending MOM reminders or deadline alerts.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3.5 text-xs space-y-1.5 hover:bg-slate-50">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                                n.type === 'overdue'
                                  ? 'bg-rose-100 text-rose-800'
                                  : n.type === 'approaching'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {n.reminder?.momId}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-900">{n.message}</div>
                          {n.reminder?.discussionPoint && (
                            <div className="text-[11px] text-slate-500">
                              Discussion: {n.reminder.discussionPoint}
                            </div>
                          )}
                          {!isAdminRole(user?.role) &&
                            n.reminder?.acknowledgementStatus !== 'Acknowledged' && (
                              <button
                                onClick={() => handleAckFromNotif(n.reminder.reminderId)}
                                className="mt-1 px-2.5 py-1 rounded bg-[#0F294A] text-white text-[11px] font-semibold hover:bg-[#163A66]"
                              >
                                Acknowledge
                              </button>
                            )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="text-right hidden md:block">
              <div className="text-xs font-semibold text-slate-800">{user?.employeeName}</div>
              <div className="text-[11px] text-slate-500">
                {user?.employeeId} • {user?.department}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
