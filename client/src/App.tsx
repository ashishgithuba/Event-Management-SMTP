import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { EventStudioPage } from './pages/EventStudioPage';
import { PublicEventPage } from './pages/PublicEventPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function RequireOrgAuth({ children }: { children: React.ReactNode }) {
  const { org, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Checking session...
      </div>
    );
  }
  if (!org) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <RequireOrgAuth>
                      <DashboardPage />
                    </RequireOrgAuth>
                  }
                />
                <Route
                  path="/dashboard/events/new"
                  element={
                    <RequireOrgAuth>
                      <CreateEventPage />
                    </RequireOrgAuth>
                  }
                />
                <Route
                  path="/dashboard/events/:id"
                  element={
                    <RequireOrgAuth>
                      <EventStudioPage />
                    </RequireOrgAuth>
                  }
                />

                <Route path="/event/:slug" element={<PublicEventPage />} />
                <Route path="/event/:slug/confirmation/:code" element={<ConfirmationPage />} />

                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
