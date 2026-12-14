const propertyAssignmentService = require("./property-assignment.service");

const create = async (req, res, next) => {
  try {
    const assignment = await propertyAssignmentService.createAssignment({
      workspace: req.workspace,
      property: req.property,
      targetUserId: req.body.userId,
      assignedRole: req.body.assignedRole,
      actingUser: req.user,
    });

    return res.status(201).json({
      success: true,
      message: "Property assignment created successfully",
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const assignments = await propertyAssignmentService.listPropertyAssignments({
      workspace: req.workspace,
      property: req.property,
    });

    return res.status(200).json({
      success: true,
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

const revoke = async (req, res, next) => {
  try {
    const assignment = await propertyAssignmentService.revokeAssignment({
      workspace: req.workspace,
      property: req.property,
      targetUserId: req.params.userId,
    });

    return res.status(200).json({
      success: true,
      message: "Property assignment revoked successfully",
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

const listForUser = async (req, res, next) => {
  try {
    const assignments =
      await propertyAssignmentService.listAssignmentsForUser({
        workspace: req.workspace,
        targetUserId: req.params.userId,
      });

    return res.status(200).json({
      success: true,
      userId: req.params.userId,
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  list,
  revoke,
  listForUser,
};
