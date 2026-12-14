import {
  Building2,
  LayoutDashboard,
  LayoutGrid,
  MailPlus,
  UsersRound,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../../context/auth-context";
import { usePermissions } from "../../context/permission-context";
import { useWorkspaces } from "../../context/workspace-context";
import { formatRole } from "../../utils/format";
import { Avatar } from "../ui/Avatar";
import { BrandMark } from "./BrandMark";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const { user } = useAuth();
  const { activeWorkspaceId, workspaces } = useWorkspaces();
  const { membership, hasPermission } = usePermissions();
  const location = useLocation();
  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;
  const requestedTab =
    new URLSearchParams(location.search).get("tab") ?? "overview";
  const tab =
    requestedTab === "members" ||
    (requestedTab === "invitations" &&
      hasPermission("workspace:manage_members"))
      ? requestedTab
      : "overview";

  const dashboardPath = activeWorkspace
    ? `/workspaces/${activeWorkspace.id}`
    : "/workspaces";
  const isDashboard =
    Boolean(activeWorkspace) && location.pathname === dashboardPath;
  const isProperties =
    Boolean(activeWorkspace) &&
    location.pathname.startsWith(`${dashboardPath}/properties`);

  const className = [
    "app-sidebar",
    isOpen ? "app-sidebar--open" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const navClass = (active: boolean) =>
    ["app-nav-link", active ? "app-nav-link--active" : ""]
      .filter(Boolean)
      .join(" ");

  return (
    <aside className={className} aria-label="Primary navigation">
      <div className="app-sidebar__brand">
        <BrandMark light />
      </div>

      <nav className="app-sidebar__nav">
        <div className="app-nav-group">
          <p className="app-nav-group__label">Portfolio</p>
          <Link
            to="/workspaces"
            className={navClass(location.pathname === "/workspaces")}
            aria-current={location.pathname === "/workspaces" ? "page" : undefined}
            onClick={onClose}
          >
            <LayoutGrid
              className="app-nav-link__icon"
              size={17}
              aria-hidden="true"
            />
            Workspaces
          </Link>
        </div>

        {activeWorkspace ? (
          <div className="app-nav-group">
            <p className="app-nav-group__label">Workspace</p>
            <Link
              to={dashboardPath}
              className={navClass(isDashboard && tab === "overview")}
              aria-current={
                isDashboard && tab === "overview" ? "page" : undefined
              }
              onClick={onClose}
            >
              <LayoutDashboard
                className="app-nav-link__icon"
                size={17}
                aria-hidden="true"
              />
              Overview
            </Link>
            {hasPermission("property:read") ? (
              <Link
                to={`${dashboardPath}/properties`}
                className={navClass(isProperties)}
                aria-current={isProperties ? "page" : undefined}
                onClick={onClose}
              >
                <Building2
                  className="app-nav-link__icon"
                  size={17}
                  aria-hidden="true"
                />
                Properties
              </Link>
            ) : null}
            <Link
              to={`${dashboardPath}?tab=members`}
              className={navClass(isDashboard && tab === "members")}
              aria-current={
                isDashboard && tab === "members" ? "page" : undefined
              }
              onClick={onClose}
            >
              <UsersRound
                className="app-nav-link__icon"
                size={17}
                aria-hidden="true"
              />
              Members
            </Link>
            {hasPermission("workspace:manage_members") ? (
              <Link
                to={`${dashboardPath}?tab=invitations`}
                className={navClass(isDashboard && tab === "invitations")}
                aria-current={
                  isDashboard && tab === "invitations" ? "page" : undefined
                }
                onClick={onClose}
              >
                <MailPlus
                  className="app-nav-link__icon"
                  size={17}
                  aria-hidden="true"
                />
                Invitations
              </Link>
            ) : null}
          </div>
        ) : null}
      </nav>

      {user ? (
        <div className="app-sidebar__footer">
          <div className="app-sidebar__profile">
            <Avatar name={user.name} size="sm" />
            <div className="app-sidebar__profile-copy">
              <div className="app-sidebar__profile-name">{user.name}</div>
              <div className="app-sidebar__profile-email">{user.email}</div>
            </div>
          </div>
          <div className="app-sidebar__meta">
            <span className="app-sidebar__meta-dot" aria-hidden="true" />
            {membership
              ? formatRole(membership.role)
              : activeWorkspace
                ? formatRole(activeWorkspace.role)
                : "Personal portfolio"}
          </div>
        </div>
      ) : null}
    </aside>
  );
};
