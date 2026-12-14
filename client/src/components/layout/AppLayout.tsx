import { useState } from "react";
import { Outlet } from "react-router-dom";

import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export const AppLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      {isSidebarOpen ? (
        <button
          type="button"
          className="app-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}
      <div className="app-main">
        <Topbar onOpenSidebar={() => setIsSidebarOpen(true)} />
        <main
          id="main-content"
          className="app-content"
          tabIndex={-1}
        >
          <Outlet />
        </main>
        <p className="app-footer-note">
          Rental Management System · Secure, role-aware property operations
        </p>
      </div>
    </div>
  );
};
