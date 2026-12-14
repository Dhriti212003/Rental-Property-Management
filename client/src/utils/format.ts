const ACRONYMS = new Set(["PG", "SQFT", "SQM"]);

const titleCase = (value: string) =>
  value
    .split("_")
    .map((part) => {
      const upper = part.toUpperCase();

      if (ACRONYMS.has(upper) || /\d/.test(part)) {
        return upper;
      }

      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join(" ");

export const formatRole = (role: string) => titleCase(role);

export const formatWorkspaceType = (type: string) =>
  type === "COMPANY" ? "Company" : "Individual";

export const formatEnum = (value: string) => titleCase(value);

export const formatDate = (value: string | null | undefined) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatDateTime = (value: string | null | undefined) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};
