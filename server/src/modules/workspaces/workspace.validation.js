const { z } = require("zod");
const { WORKSPACE_TYPES } = require("./workspace.constants");

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier");

const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(80, "Workspace name must be at most 80 characters"),
  type: z.enum(WORKSPACE_TYPES),
});

const workspaceIdParamSchema = z.object({
  workspaceId: objectId,
});

module.exports = {
  createWorkspaceSchema,
  workspaceIdParamSchema,
  objectId,
};
