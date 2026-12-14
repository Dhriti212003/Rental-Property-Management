type AvatarProps = {
  name: string;
  size?: "sm" | "md";
  tone?: "emerald" | "navy";
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase() || "?";

export const Avatar = ({ name, size = "md", tone = "emerald" }: AvatarProps) => (
  <span
    className={[
      "ui-avatar",
      size === "sm" ? "ui-avatar--sm" : "",
      tone === "navy" ? "ui-avatar--navy" : "",
    ]
      .filter(Boolean)
      .join(" ")}
    aria-hidden="true"
  >
    {getInitials(name)}
  </span>
);
