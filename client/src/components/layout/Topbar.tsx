import { Menu } from "lucide-react";

import { ThemeToggle } from "../../theme/ThemeToggle";
import { UserMenu } from "./UserMenu";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

type TopbarProps = {
  onOpenSidebar: () => void;
};

export const Topbar = ({ onOpenSidebar }: TopbarProps) => (
  <header className="app-topbar">
    <div className="app-topbar__left">
      <button
        type="button"
        className="app-menu-button"
        onClick={onOpenSidebar}
        aria-label="Open navigation"
      >
        <Menu size={19} aria-hidden="true" />
      </button>
      <div className="app-topbar__context">
        <span className="app-topbar__eyebrow">Current workspace</span>
        <WorkspaceSwitcher />
      </div>
    </div>
    <div className="app-topbar__right">
      <ThemeToggle />
      <UserMenu />
    </div>
  </header>
);
