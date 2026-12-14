const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");
const { CHANGEABLE_ROLES } = require("./workspace-member.constants");

const workspaceParamSchema = z.object({
  workspaceId: objectId,
});

const memberParamSchema = z.object({
  workspaceId: objectId,
  memberId: objectId,
});

const userAssignmentsParamSchema = z.object({
  workspaceId: objectId,
  userId: objectId,
});

const updateMemberStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

const changeMemberRoleSchema = z.object({
  role: z.enum(CHANGEABLE_ROLES),
});

module.exports = {
  workspaceParamSchema,
  memberParamSchema,
  userAssignmentsParamSchema,
  updateMemberStatusSchema,
  changeMemberRoleSchema,
};
