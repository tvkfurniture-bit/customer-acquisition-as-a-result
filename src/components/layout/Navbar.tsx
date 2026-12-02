import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { APP_CONFIG, formatDateTime, isBackendConfigured } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { NotificationItem } from '../../types';
import { BackendConfigNotice, Button } from '../ui/CommonUI';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const PUBLIC_NAV: NavItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Services & Pricing' },
  { to: '/about', label: 'About' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
];

const CUSTOMER_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/campaigns', label: 'Campaigns & Leads' },
  { to: '/billing', label: 'Billing & Subscriptions' },
  { to: '/profile', label: 'Referrals & Profile' },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/operations', label: 'Lead Ops & Disputes' },
  { to: '/admin/clients', label: 'Clients & Billing' },
  { to: '/admin/system', label: 'System & Audit' },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, isCustomer, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    async function loadCustomerNotifs() {
      if (!isCustomer || !isBackendConfigured()) {
        setNotifications([]);
        return;
      }
      const res = await apiClient.getCustomerDashboard();
      if (active && res.ok && res.data?.notifications) {
        setNotifications(res.data.notifications);
      }
    }
    void loadCustomerNotifs();
    return () => {
      active = false;
    };
  }, [isCustomer, user?.userId]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = async () => {
    const res = await apiClient.markNotificationRead({ markAll: true });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    setNotifOpen(false);
    await logout();
    navigate('/');
  };

  const navItems = isAdmin ? ADMIN_NAV : isCustomer ? CUSTOMER_NAV : PUBLIC_NAV;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-blue-50 text-blue-700 font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <BackendConfigNotice />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to={isAdmin ? '/admin' : isCustomer ? '/dashboard' : '/'}
          className="flex min-w-0 items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              {APP_CONFIG.brandName}
            </p>
            <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Verified Prospective Customers
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {!isAuthenticated ? (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Request 20 Leads
                </Button>
              </Link>
            </>
          ) : (
            <>
              {/* Notification Centre (Customer) */}
              {isCustomer && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Open notifications"
                    className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-fade-slide-up">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                          Notifications ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <div
                              key={n.notificationId}
                              className={`px-4 py-3 text-xs ${
                                n.isRead ? 'bg-white text-slate-600' : 'bg-blue-50/50 text-slate-900'
                              }`}
                            >
                              <p className="font-semibold">{n.title}</p>
                              <p className="mt-0.5 text-slate-600">{n.message}</p>
                              <p className="mt-1 text-[10px] text-slate-400">
                                {formatDateTime(n.createdAt)}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* User Pill */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                {isAdmin ? (
                  <LayoutDashboard className="h-4 w-4 text-blue-700" />
                ) : (
                  <UserIcon className="h-4 w-4 text-slate-600" />
                )}
                <div className="max-w-36 truncate text-xs">
                  <p className="truncate font-semibold text-slate-900">{user?.fullName}</p>
                  <p className="truncate text-[10px] text-slate-500">
                    {isAdmin ? 'Administrator' : user?.companyName}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Sign Out
              </Button>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pt-3 pb-5 lg:hidden animate-fade-slide-up">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {!isAuthenticated ? (
              <div className="flex flex-col gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Request 20 Leads
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <p className="font-semibold text-slate-900">{user?.fullName}</p>
                  <p className="text-slate-500">
                    {user?.email} ({user?.role})
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={handleLogout}
                  leftIcon={<LogOut className="h-4 w-4" />}
                  className="w-full"
                >
                  Sign Out
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
