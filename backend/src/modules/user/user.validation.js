import Joi from "joi";

export const registerSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),
    email: Joi.string().trim().lowercase().email().required(),
    // bcrypt only uses the first 72 bytes
    password: Joi.string().min(8).max(72).required(),
  }),
};

export const loginSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().max(72).required(),
  }),
};

export const adminLoginSchema = {
  body: Joi.object({
    email: Joi.string().trim().required(),
    password: Joi.string().required(),
  }),
};

export const listUsersSchema = {
  query: Joi.object({
    search: Joi.string().trim().max(80),
    page: Joi.number().integer().min(1).default(1),
    size: Joi.number().integer().min(1).max(100).default(20),
  }),
};

export const forgotPasswordSchema = { body: Joi.object({ email: Joi.string().trim().lowercase().email().required() }) };
export const resetPasswordSchema = {
  body: Joi.object({
    token: Joi.string().hex().length(64).required(),
    password: Joi.string().min(8).max(72).required(),
  }),
};
