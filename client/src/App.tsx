import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./context/AuthProvider";
import { WorkspaceProvider } from "./context/WorkspaceProvider";
import { PermissionProvider } from "./context/PermissionProvider";
import { RequireWorkspaceMembership } from "./components/guards";
import { useAuth } from "./context/auth-context";
import AcceptInvitationPage from "./pages/AcceptInvitation";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import WorkspaceDashboardPage from "./pages/WorkspaceDashboard";
import WorkspacesPage from "./pages/Workspaces";

const FullPageMessage = ({ children }: { children: ReactNode }) => (
  <div style={{ padding: "2rem", fontFamily: "system-ui" }}>{children}</div>
);

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageMessage>Loading...</FullPageMessage>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const PublicOnlyRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageMessage>Loading...</FullPageMessage>;
  }

  if (user) {
    return <Navigate to="/workspaces" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WorkspaceProvider>
          <PermissionProvider>
            <Routes>
              <Route path="/" element={<Navigate to="/workspaces" replace />} />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/workspaces"
                element={
                  <ProtectedRoute>
                    <WorkspacesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/workspaces/:workspaceId"
                element={
                  <ProtectedRoute>
                    <RequireWorkspaceMembership>
                      <WorkspaceDashboardPage />
                    </RequireWorkspaceMembership>
                  </ProtectedRoute>
                }
              />
              <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PermissionProvider>
        </WorkspaceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
