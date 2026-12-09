const { z } = require("zod");
const { INVITABLE_ROLES } = require("./workspace-invitation.constants");
const { objectId } = require("../workspaces/workspace.validation");

const workspaceParamSchema = z.object({
  workspaceId: objectId,
});

const invitationParamSchema = z.object({
  workspaceId: objectId,
  invitationId: objectId,
});

const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(INVITABLE_ROLES),
});

const acceptInvitationSchema = z.object({
  token: z
    .string()
    .regex(/^[0-9a-f]{64}$/, "Invalid invitation token"),
});

module.exports = {
  workspaceParamSchema,
  invitationParamSchema,
  createInvitationSchema,
  acceptInvitationSchema,
};
