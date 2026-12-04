import { Navigate, Route, Routes } from 'react-router-dom';
import { HashRouter } from 'react-router-dom';
import { StoreProvider, useStore } from './lib/store';
import { ToastHost } from './lib/toast';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderCreatePage } from './pages/OrderCreatePage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { AdminPage } from './pages/AdminPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';
import { AccountPage } from './pages/AccountPage';
import { InstallPage } from './pages/InstallPage';
import { ErrorBoundary } from './components/ErrorBoundary';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function AppRoutes() {
  const { currentUser } = useStore();
  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/login"
          element={currentUser ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route path="/install" element={<InstallPage />} />
        <Route path="/" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
        <Route path="/orders/new" element={<RequireAuth><OrderCreatePage /></RequireAuth>} />
        <Route path="/orders/:publicId" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
        <Route path="/system" element={<RequireAuth><SystemSettingsPage /></RequireAuth>} />
        <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
      </ErrorBoundary>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
      <ToastHost />
    </HashRouter>
  );
}
