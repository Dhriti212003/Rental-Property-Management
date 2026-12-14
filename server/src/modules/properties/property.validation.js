const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");

const workspaceParamsSchema = z.object({
  workspaceId: objectId,
});

const propertyParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
});

module.exports = {
  workspaceParamsSchema,
  propertyParamsSchema,
};
