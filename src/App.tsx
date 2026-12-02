import React, { useEffect } from 'react';
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Button, Card, PageLoader } from './components/ui/CommonUI';
import { HomePage } from './pages/public/HomePage';
import { ServicesAndPricingPage } from './pages/public/ServicesAndPricingPage';
import {
  AboutPage,
  ContactSupportPage,
  FAQPage,
  HowItWorksPage,
  PrivacyPage,
  TermsPage,
} from './pages/public/AboutHowItWorksSupportPages';
import {
  ForgotPasswordResetPage,
  LoginPage,
  RegisterPage,
} from './pages/auth/AuthPages';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CampaignAndLeadVaultPage } from './pages/customer/CampaignAndLeadVaultPage';
import {
  BillingAndSubscriptionPage,
  ReferralAndProfilePage,
} from './pages/customer/BillingReferralProfilePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCampaignAndLeadOpsPage } from './pages/admin/AdminCampaignAndLeadOpsPage';
import {
  AdminClientsAndBillingPage,
  AdminSystemAndAuditPage,
} from './pages/admin/AdminClientsBillingAuditPage';
import type { UserRole } from './types';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const RequireRole: React.FC<{ role: UserRole; children: React.ReactNode }> = ({
  role,
  children,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} replace />;
  }
  return <>{children}</>;
};

const RedirectIfAuthenticated: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} replace />;
  }
  return <>{children}</>;
};

const NotFoundPage: React.FC = () => (
  <div className="mx-auto max-w-lg px-4 py-20 text-center">
    <Card padding="lg">
      <p className="text-sm font-bold text-blue-700 uppercase">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The requested route does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6 inline-block">
        <Button variant="primary">Return Home</Button>
      </Link>
    </Card>
  </div>
);

const AppRoutes: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-slate-50">
    <ScrollToTop />
    <Navbar />
    <main className="flex-1">
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/pricing" element={<ServicesAndPricingPage />} />
        <Route path="/services/:packageId" element={<ServicesAndPricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faqs" element={<FAQPage />} />
        <Route path="/contact" element={<ContactSupportPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* Auth Pages */}
        <Route
          path="/login"
          element={
            <RedirectIfAuthenticated>
              <LoginPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuthenticated>
              <RegisterPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route path="/reset-password" element={<ForgotPasswordResetPage />} />

        {/* Customer Portal */}
        <Route
          path="/dashboard"
          element={
            <RequireRole role="CUSTOMER">
              <CustomerDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="/campaigns"
          element={
            <RequireRole role="CUSTOMER">
              <CampaignAndLeadVaultPage />
            </RequireRole>
          }
        />
        <Route
          path="/billing"
          element={
            <RequireRole role="CUSTOMER">
              <BillingAndSubscriptionPage />
            </RequireRole>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireRole role="CUSTOMER">
              <ReferralAndProfilePage />
            </RequireRole>
          }
        />

        {/* Admin Command Centre */}
        <Route
          path="/admin"
          element={
            <RequireRole role="ADMIN">
              <AdminDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/operations"
          element={
            <RequireRole role="ADMIN">
              <AdminCampaignAndLeadOpsPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/clients"
          element={
            <RequireRole role="ADMIN">
              <AdminClientsAndBillingPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/system"
          element={
            <RequireRole role="ADMIN">
              <AdminSystemAndAuditPage />
            </RequireRole>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    <Footer />
  </div>
);

export const App: React.FC = () => (
  <HashRouter>
    <ToastProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ToastProvider>
  </HashRouter>
);

export default App;
