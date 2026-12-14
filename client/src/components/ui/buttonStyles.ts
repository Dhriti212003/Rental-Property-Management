export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "soft";

export type ButtonSize = "sm" | "md" | "lg";

type ButtonClassOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
};

export const getButtonClassName = ({
  variant = "primary",
  size = "md",
  block = false,
}: ButtonClassOptions = {}) =>
  [
    "ui-button",
    variant !== "primary" ? `ui-button--${variant}` : "",
    size !== "md" ? `ui-button--${size}` : "",
    block ? "ui-button--block" : "",
  ]
    .filter(Boolean)
    .join(" ");
