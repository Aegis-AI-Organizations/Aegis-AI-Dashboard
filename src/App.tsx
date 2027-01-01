import { Suspense, lazy } from "react";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import { AdminLayout } from "./components/layout/AdminLayout";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { RoleRoute } from "./components/auth/RoleRoute";
import { AuthHydrator } from "./components/auth/AuthHydrator";
import { LoadingPage } from "./components/ui/LoadingPage";

const Dashboard = lazy(() =>
  import("./pages/Dashboard").then((module) => ({ default: module.Dashboard })),
);
const Vulnerabilities = lazy(() =>
  import("./pages/Vulnerabilities").then((module) => ({
    default: module.Vulnerabilities,
  })),
);
const Settings = lazy(() =>
  import("./pages/Settings").then((module) => ({ default: module.Settings })),
);
const Agents = lazy(() =>
  import("./pages/Agents").then((module) => ({ default: module.Agents })),
);
const Billing = lazy(() =>
  import("./pages/Billing").then((module) => ({ default: module.Billing })),
);
const Audit = lazy(() =>
  import("./pages/Audit").then((module) => ({ default: module.Audit })),
);
const Topology = lazy(() =>
  import("./pages/Topology").then((module) => ({ default: module.Topology })),
);
const WorkspaceSettings = lazy(() =>
  import("./pages/WorkspaceSettings").then((module) => ({
    default: module.WorkspaceSettings,
  })),
);
const Login = lazy(() =>
  import("./pages/Login").then((module) => ({ default: module.Login })),
);
const Register = lazy(() =>
  import("./pages/Register").then((module) => ({
    default: module.Register,
  })),
);
const ForgotPassword = lazy(() =>
  import("./pages/ForgotPassword").then((module) => ({
    default: module.ForgotPassword,
  })),
);
const RecoverSecondFactor = lazy(() =>
  import("./pages/RecoverSecondFactor").then((module) => ({
    default: module.RecoverSecondFactor,
  })),
);
const RecoverSecondFactorFinish = lazy(() =>
  import("./pages/RecoverSecondFactorFinish").then((module) => ({
    default: module.RecoverSecondFactorFinish,
  })),
);
const ResetPassword = lazy(() =>
  import("./pages/ResetPassword").then((module) => ({
    default: module.ResetPassword,
  })),
);
const SetupPassword = lazy(() =>
  import("./pages/SetupPassword").then((module) => ({
    default: module.SetupPassword,
  })),
);
const AcceptWorkspaceInvitation = lazy(() =>
  import("./pages/AcceptWorkspaceInvitation").then((module) => ({
    default: module.AcceptWorkspaceInvitation,
  })),
);

function MonitoringRedirect() {
  const { scanId } = useParams();
  return (
    <Navigate to="/vulnerabilities" replace state={{ openScanId: scanId }} />
  );
}

function App() {
  return (
    <AuthHydrator>
      <Suspense fallback={<LoadingPage message="Chargement" />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/setup-password" element={<SetupPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/recover-2fa" element={<RecoverSecondFactor />} />
          <Route
            path="/recover-2fa/finish"
            element={<RecoverSecondFactorFinish />}
          />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/vulnerabilities" element={<Vulnerabilities />} />
              <Route
                path="/monitoring/:scanId"
                element={<MonitoringRedirect />}
              />
              <Route
                path="/workspace-invitation"
                element={<AcceptWorkspaceInvitation />}
              />

              <Route
                element={
                  <RoleRoute
                    allowedRoles={[
                      "superadmin",
                      "admin",
                      "technicien",
                      "support",
                      "owner",
                      "operateur",
                    ]}
                  />
                }
              >
                <Route path="/topology" element={<Topology />} />
              </Route>

              {/* Management Routes */}
              <Route
                element={
                  <RoleRoute allowedRoles={["superadmin", "admin", "owner"]} />
                }
              >
                <Route path="/agents" element={<Agents />} />
              </Route>

              <Route
                element={
                  <RoleRoute
                    allowedRoles={[
                      "superadmin",
                      "admin",
                      "billing_aegis",
                      "owner",
                    ]}
                  />
                }
              >
                <Route path="/billing" element={<Billing />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={["superadmin"]} />}>
                <Route path="/audit" element={<Audit />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={["owner"]} />}>
                <Route path="/workspace" element={<WorkspaceSettings />} />
              </Route>

              <Route
                path="/company-settings"
                element={<Navigate to="/workspace" replace />}
              />

              {/* All except Viewer for Settings */}
              <Route
                element={
                  <RoleRoute
                    allowedRoles={[
                      "admin",
                      "superadmin",
                      "owner",
                      "operateur",
                      "viewer",
                    ]}
                  />
                }
              >
                <Route path="/settings" element={<Settings />} />
              </Route>

              {/* Fallback for AUTHENTICATED users inside the layout */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>

          {/* Global Fallback for UNAUTHENTICATED users outside the protected group */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </AuthHydrator>
  );
}

export default App;
