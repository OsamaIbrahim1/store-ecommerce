// Validates (and converts) body / query / params with Joi. Replaces req.body with the converted
// value, so controllers receive numbers as numbers and can trust the shape.
export const validate = (schemas) => (req, res, next) => {
  const errors = [];
  for (const key of ["body", "query", "params"]) {
    if (!schemas[key]) continue;
    const { value, error } = schemas[key].validate(req[key] ?? {}, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) errors.push(...error.details.map((d) => d.message));
    else if (key === "body") req.body = value;
    else Object.assign(req[key], value);
  }
  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }
  next();
};
