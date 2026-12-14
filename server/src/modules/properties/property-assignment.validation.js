const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");
const { ASSIGNABLE_ROLES } = require("./property-assignment.constants");

// Accept either the stored role value or the business concept alias. The
// service normalizes and validates before persisting.
const roleInput = z.enum([
  ...ASSIGNABLE_ROLES,
  "PROPERTY_MANAGER",
  "PROPERTY_OWNER_VIEWER",
]);

const propertyAssignmentParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
});

const revokeAssignmentParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
  userId: objectId,
});

const createAssignmentSchema = z.object({
  userId: objectId,
  assignedRole: roleInput.optional(),
});

module.exports = {
  propertyAssignmentParamsSchema,
  revokeAssignmentParamsSchema,
  createAssignmentSchema,
};
