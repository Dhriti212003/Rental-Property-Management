import {
  Building2,
  Check,
  ChevronsUpDown,
  LayoutGrid,
  Plus,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useWorkspaces } from "../../context/workspace-context";
import { useDismissable } from "../../hooks/useDismissable";
import { formatRole } from "../../utils/format";

export const WorkspaceSwitcher = () => {
  const {
    workspaces,
    activeWorkspaceId,
    selectWorkspace,
  } = useWorkspaces();
  const navigate = useNavigate();
  const { isOpen, setIsOpen, ref } = useDismissable();
  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;

  const openWorkspace = (workspaceId: string) => {
    selectWorkspace(workspaceId);
    setIsOpen(false);
    navigate(`/workspaces/${workspaceId}`);
  };

  return (
    <div className="app-dropdown" ref={ref}>
      <button
        type="button"
        className="app-switcher"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <span className="app-switcher__icon" aria-hidden="true">
          {activeWorkspace ? <Building2 size={16} /> : <LayoutGrid size={16} />}
        </span>
        <span className="app-switcher__copy">
          <span className="app-switcher__name">
            {activeWorkspace?.name ?? "All workspaces"}
          </span>
          <span className="app-switcher__role">
            {activeWorkspace
              ? `${formatRole(activeWorkspace.role)} · ${activeWorkspace.type === "COMPANY" ? "Company" : "Individual"}`
              : `${workspaces.length} workspace${workspaces.length === 1 ? "" : "s"}`}
          </span>
        </span>
        <ChevronsUpDown
          className="app-switcher__chevron"
          size={15}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div className="app-popover app-popover--left" role="menu">
          <p className="app-popover__label">Your workspaces</p>
          {workspaces.length === 0 ? (
            <p className="app-popover__meta app-popover__empty">
              No workspaces yet.
            </p>
          ) : (
            workspaces.map((workspace) => {
              const isActive = workspace.id === activeWorkspaceId;

              return (
                <button
                  key={workspace.id}
                  type="button"
                  className={[
                    "app-menu-item",
                    isActive ? "app-menu-item--active" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => openWorkspace(workspace.id)}
                  role="menuitem"
                >
                  <Building2 size={15} aria-hidden="true" />
                  <span className="app-menu-item__name">
                    {workspace.name}
                  </span>
                  <span className="app-menu-item__meta">
                    {formatRole(workspace.role)}
                  </span>
                  {isActive ? (
                    <Check
                      className="app-menu-item__check"
                      size={15}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })
          )}
          <hr className="app-popover__divider" />
          <Link
            to="/workspaces"
            className="app-menu-item"
            role="menuitem"
            onClick={() => setIsOpen(false)}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            All workspaces
          </Link>
          <Link
            to="/workspaces#create-workspace"
            className="app-menu-item"
            role="menuitem"
            onClick={() => setIsOpen(false)}
          >
            <Plus size={15} aria-hidden="true" />
            Create workspace
          </Link>
        </div>
      ) : null}
    </div>
  );
};
