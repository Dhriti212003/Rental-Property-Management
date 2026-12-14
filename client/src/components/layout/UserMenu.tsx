import {
  ChevronDown,
  LayoutGrid,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/auth-context";
import { usePermissions } from "../../context/permission-context";
import { useDismissable } from "../../hooks/useDismissable";
import { useTheme } from "../../theme/theme-context";
import { formatRole } from "../../utils/format";
import { Avatar } from "../ui/Avatar";

export const UserMenu = () => {
  const { user, logout } = useAuth();
  const { membership } = usePermissions();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { isOpen, setIsOpen, ref } = useDismissable();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="app-dropdown" ref={ref}>
      <button
        type="button"
        className="app-user-button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Open account menu for ${user.name}`}
      >
        <Avatar name={user.name} tone="navy" />
        <span className="app-user-button__copy">
          <span className="app-user-button__name">{user.name}</span>
          <span className="app-user-button__role">
            {membership ? formatRole(membership.role) : "Account"}
          </span>
        </span>
        <ChevronDown
          className="app-user-button__chevron"
          size={15}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div className="app-popover" role="menu">
          <div className="app-popover__header">
            <p className="app-popover__title">{user.name}</p>
            <p className="app-popover__meta">{user.email}</p>
            {membership ? (
              <p className="app-popover__meta">
                {membership.roleLabel} · {membership.scope === "WORKSPACE"
                  ? "Workspace access"
                  : "Assigned properties"}
              </p>
            ) : null}
          </div>
          <Link
            to="/workspaces"
            className="app-menu-item"
            role="menuitem"
            onClick={() => setIsOpen(false)}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            All workspaces
          </Link>
          <button
            type="button"
            className="app-menu-item"
            role="menuitem"
            onClick={() => {
              toggleTheme();
              setIsOpen(false);
            }}
          >
            {theme === "dark" ? (
              <Sun size={15} aria-hidden="true" />
            ) : (
              <Moon size={15} aria-hidden="true" />
            )}
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </button>
          <hr className="app-popover__divider" />
          <button
            type="button"
            className="app-menu-item app-menu-item--danger"
            role="menuitem"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      ) : null}
    </div>
  );
};
