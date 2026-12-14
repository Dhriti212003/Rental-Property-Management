const workspaceMemberService = require("./workspace-member.service");

const list = async (req, res, next) => {
  try {
    const members = await workspaceMemberService.listMembers(
      req.workspace._id,
    );

    return res.status(200).json({
      success: true,
      members,
    });
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const member = await workspaceMemberService.updateMemberStatus({
      workspaceId: req.workspace._id,
      memberId: req.params.memberId,
      status: req.body.status,
      actingMembership: req.membership,
    });

    return res.status(200).json({
      success: true,
      message: "Membership updated successfully",
      member,
    });
  } catch (error) {
    next(error);
  }
};

const changeRole = async (req, res, next) => {
  try {
    const member = await workspaceMemberService.changeMemberRole({
      workspaceId: req.workspace._id,
      memberId: req.params.memberId,
      role: req.body.role,
      actingMembership: req.membership,
    });

    return res.status(200).json({
      success: true,
      message: "Member role updated successfully",
      member,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  list,
  updateStatus,
  changeRole,
};
