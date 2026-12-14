const unitService = require("./unit.service");
const { serializeUnit } = require("./unit.serializer");

const list = async (req, res, next) => {
  try {
    const { units, pagination } = await unitService.listUnits({
      workspace: req.workspace,
      property: req.property,
      query: req.validatedQuery || {},
    });

    return res.status(200).json({
      success: true,
      units,
      pagination,
    });
  } catch (error) {
    next(error);
  }
};

const get = (req, res) => {
  return res.status(200).json({
    success: true,
    unit: serializeUnit(req.unit),
  });
};

const create = async (req, res, next) => {
  try {
    const unit = await unitService.createUnit({
      workspace: req.workspace,
      property: req.property,
      actingUser: req.user,
      payload: req.body,
    });

    return res.status(201).json({
      success: true,
      message: "Unit created successfully",
      unit,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const unit = await unitService.updateUnit({
      workspace: req.workspace,
      property: req.property,
      unit: req.unit,
      actingUser: req.user,
      payload: req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Unit updated successfully",
      unit,
    });
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const unit = await unitService.updateUnitStatus({
      property: req.property,
      unit: req.unit,
      actingUser: req.user,
      status: req.body.status,
    });

    return res.status(200).json({
      success: true,
      message: "Unit status updated successfully",
      unit,
    });
  } catch (error) {
    next(error);
  }
};

const archive = async (req, res, next) => {
  try {
    const unit = await unitService.archiveUnit({
      unit: req.unit,
      actingUser: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Unit archived successfully",
      unit,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  list,
  get,
  create,
  update,
  updateStatus,
  archive,
};
