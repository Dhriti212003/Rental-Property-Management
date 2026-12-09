export const getSafeRedirect = (
  value: string | null,
  fallback = "/workspaces",
): string => {
  if (!value) {
    return fallback;
  }

  if (!value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
};
