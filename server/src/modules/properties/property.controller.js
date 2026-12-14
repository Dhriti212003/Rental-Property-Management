const propertyService = require("./property.service");
const { serializeProperty } = require("./property.serializer");

const list = async (req, res, next) => {
  try {
    const { properties, pagination } = await propertyService.listProperties({
      user: req.user,
      workspace: req.workspace,
      membership: req.membership,
      query: req.validatedQuery || {},
    });

    return res.status(200).json({
      success: true,
      properties,
      pagination,
    });
  } catch (error) {
    next(error);
  }
};

const get = async (req, res, next) => {
  try {
    const summary = await propertyService.getPropertySummary({
      workspace: req.workspace,
      property: req.property,
    });

    return res.status(200).json({
      success: true,
      property: serializeProperty(req.property, {
        unitCount: summary.totalUnits,
      }),
      summary,
      access: {
        scope: req.propertyAssignment ? "ASSIGNED_PROPERTY" : "WORKSPACE",
      },
    });
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const property = await propertyService.createProperty({
      workspace: req.workspace,
      actingUser: req.user,
      payload: req.body,
    });

    return res.status(201).json({
      success: true,
      message: "Property created successfully",
      property,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const property = await propertyService.updateProperty({
      property: req.property,
      actingUser: req.user,
      payload: req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Property updated successfully",
      property,
    });
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const property = await propertyService.updatePropertyStatus({
      workspace: req.workspace,
      property: req.property,
      actingUser: req.user,
      membership: req.membership,
      status: req.body.status,
    });

    return res.status(200).json({
      success: true,
      message: "Property status updated successfully",
      property,
    });
  } catch (error) {
    next(error);
  }
};

const updateListingStatus = async (req, res, next) => {
  try {
    const property = await propertyService.updateListingStatus({
      property: req.property,
      actingUser: req.user,
      listingStatus: req.body.listingStatus,
    });

    return res.status(200).json({
      success: true,
      message: "Property listing status updated successfully",
      property,
    });
  } catch (error) {
    next(error);
  }
};

const summary = async (req, res, next) => {
  try {
    const data = await propertyService.getPropertySummary({
      workspace: req.workspace,
      property: req.property,
    });

    return res.status(200).json({
      success: true,
      propertyId: req.property._id,
      summary: data,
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
  updateListingStatus,
  summary,
};
