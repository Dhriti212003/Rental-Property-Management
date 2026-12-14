import type { ButtonHTMLAttributes, ReactNode } from "react";

import {
  getButtonClassName,
  type ButtonSize,
  type ButtonVariant,
} from "./buttonStyles";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  isLoading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
};

export const Button = ({
  variant = "primary",
  size = "md",
  block = false,
  isLoading = false,
  loadingLabel,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) => (
  <button
    className={[getButtonClassName({ variant, size, block }), className]
      .filter(Boolean)
      .join(" ")}
    disabled={disabled || isLoading}
    aria-busy={isLoading || undefined}
    {...rest}
  >
    {isLoading ? (
      <span className="ui-button__spinner" aria-hidden="true" />
    ) : (
      icon
    )}
    {isLoading ? (loadingLabel ?? children) : children}
  </button>
);
