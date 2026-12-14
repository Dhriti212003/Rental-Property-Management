const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  // Express 5 exposes req.query through a read-only getter, so parsed query
  // data is stored separately and read via req.validatedQuery.
  if (source === "query") {
    req.validatedQuery = result.data;
  } else if (source !== "params") {
    req[source] = result.data;
  }

  next();
};

module.exports = validate;
