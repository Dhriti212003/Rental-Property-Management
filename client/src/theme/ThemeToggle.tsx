import { Moon, Sun } from "lucide-react";

import { useTheme } from "./theme-context";

type ThemeToggleProps = {
  className?: string;
  label?: boolean;
};

export const ThemeToggle = ({ className, label = false }: ThemeToggleProps) => {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className={className ?? "app-theme-toggle"}
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
    >
      {theme === "dark" ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
      {label ? (
        <span className="visually-hidden">{`Switch to ${nextTheme} mode`}</span>
      ) : null}
    </button>
  );
};
