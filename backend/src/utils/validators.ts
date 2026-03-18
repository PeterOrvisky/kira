import Joi from 'joi'

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  schoolName: Joi.string().required(),
  schoolCity: Joi.string().required(),
  schoolAddress: Joi.string().optional(),
  schoolIco: Joi.string().optional(),
  contactPerson: Joi.string().required(),
  contactPhone: Joi.string().required(),
  gdprConsent: Joi.boolean().required()
})

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
})

export const createReservationSchema = Joi.object({
  title: Joi.string().required(),
  startTime: Joi.date().required(),
  endTime: Joi.date().required(),
  numberOfParticipants: Joi.number().min(1).required(),
  technologyId: Joi.string().uuid().required(),
  purpose: Joi.string().optional(),
  additionalRequirements: Joi.string().optional()
})

export const validateSchema = async (schema: Joi.Schema, data: any) => {
  const { error, value } = schema.validate(data, { abortEarly: false })
  if (error) {
    throw {
      status: 400,
      message: 'Validation error',
      details: error.details
    }
  }
  return value
}
