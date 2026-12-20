import type { ErrorResponse, MeetingTypeDataResponse } from '../generated/models.js'
import type { CreateMeetingTypeContext } from '../generated/models.context.js'
import { CreateMeetingTypeBody } from '../generated/models.zod.js'
import {
  createErrorResponse,
  parseJsonBody,
  validateRequestBody,
  validationMessages,
} from '../validation/request-validation.js'

export const createMeetingTypeHandlers = [
  async (c: CreateMeetingTypeContext) => {
    const parsedBody = parseJsonBody(await c.req.text())
    if (!parsedBody.ok) {
      const error: ErrorResponse = parsedBody.error
      return c.json(error, 400)
    }

    const validatedBody = validateRequestBody(CreateMeetingTypeBody, parsedBody.data, {
      trimFields: ['name', 'description'],
    })
    if (!validatedBody.ok) {
      const error: ErrorResponse = validatedBody.error
      return c.json(error, 422)
    }

    const result = c.get('store').create(validatedBody.data)
    if (!result.ok) {
      const error = createErrorResponse(
        'MEETING_TYPE_ALREADY_EXISTS',
        validationMessages.meetingTypeAlreadyExists,
      )
      return c.json<ErrorResponse>(error, 409)
    }

    const response: MeetingTypeDataResponse = { data: result.meetingType }
    return c.json<MeetingTypeDataResponse>(response, 201)
  },
] as const
