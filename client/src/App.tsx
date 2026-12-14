import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { AppLayout } from "./components/layout/AppLayout";
import { FullPageLoader } from "./components/layout/FullPageLoader";
import { ToastProvider } from "./components/ui/ToastProvider";
import { AuthProvider } from "./context/AuthProvider";
import { PermissionProvider } from "./context/PermissionProvider";
import { WorkspaceProvider } from "./context/WorkspaceProvider";
import {
  RequirePermission,
  RequireWorkspaceMembership,
} from "./components/guards";
import { useAuth } from "./context/auth-context";
import { ThemeProvider } from "./theme/ThemeProvider";
import AcceptInvitationPage from "./pages/AcceptInvitation";
import CreatePropertyPage from "./pages/CreateProperty";
import EditPropertyPage from "./pages/EditProperty";
import LoginPage from "./pages/Login";
import NotFoundPage from "./pages/NotFound";
import PropertiesPage from "./pages/Properties";
import PropertyDetailsPage from "./pages/PropertyDetails";
import RegisterPage from "./pages/Register";
import UnauthorizedPage from "./pages/Unauthorized";
import WorkspaceDashboardPage from "./pages/WorkspaceDashboard";
import WorkspacesPage from "./pages/Workspaces";

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader label="Restoring your session..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const PublicOnlyRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader label="Restoring your session..." />;
  }

  if (user) {
    return <Navigate to="/workspaces" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <ThemeProvider>
      <AppErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <WorkspaceProvider>
              <PermissionProvider>
                <ToastProvider>
                  <Routes>
                    <Route
                      path="/"
                      element={<Navigate to="/workspaces" replace />}
                    />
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
                      path="/accept-invitation"
                      element={<AcceptInvitationPage />}
                    />

                    <Route
                      element={
                        <ProtectedRoute>
                          <AppLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/workspaces" element={<WorkspacesPage />} />
                      <Route
                        path="/workspaces/:workspaceId"
                        element={
                          <RequireWorkspaceMembership>
                            <WorkspaceDashboardPage />
                          </RequireWorkspaceMembership>
                        }
                      />
                      <Route
                        path="/workspaces/:workspaceId/properties"
                        element={
                          <RequireWorkspaceMembership>
                            <RequirePermission permission="property:read">
                              <PropertiesPage />
                            </RequirePermission>
                          </RequireWorkspaceMembership>
                        }
                      />
                      <Route
                        path="/workspaces/:workspaceId/properties/new"
                        element={
                          <RequireWorkspaceMembership>
                            <RequirePermission permission="property:create">
                              <CreatePropertyPage />
                            </RequirePermission>
                          </RequireWorkspaceMembership>
                        }
                      />
                      <Route
                        path="/workspaces/:workspaceId/properties/:propertyId"
                        element={
                          <RequireWorkspaceMembership>
                            <RequirePermission permission="property:read">
                              <PropertyDetailsPage />
                            </RequirePermission>
                          </RequireWorkspaceMembership>
                        }
                      />
                      <Route
                        path="/workspaces/:workspaceId/properties/:propertyId/edit"
                        element={
                          <RequireWorkspaceMembership>
                            <RequirePermission permission="property:update">
                              <EditPropertyPage />
                            </RequirePermission>
                          </RequireWorkspaceMembership>
                        }
                      />
                    </Route>

                    <Route
                      path="/unauthorized"
                      element={
                        <ProtectedRoute>
                          <UnauthorizedPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/not-found" element={<NotFoundPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </ToastProvider>
              </PermissionProvider>
            </WorkspaceProvider>
          </AuthProvider>
        </BrowserRouter>
      </AppErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
