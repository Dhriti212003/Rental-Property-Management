const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");

const workspaceParamSchema = z.object({
  workspaceId: objectId,
});

const memberParamSchema = z.object({
  workspaceId: objectId,
  memberId: objectId,
});

const updateMemberStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

module.exports = {
  workspaceParamSchema,
  memberParamSchema,
  updateMemberStatusSchema,
};
