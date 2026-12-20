import {
  createBooking as sdkCreateBooking,
  createMeetingType as sdkCreateMeetingType,
  getMeetingTypeSlots as sdkGetMeetingTypeSlots,
  listMeetingTypes as sdkListMeetingTypes,
  listUpcomingBookings as sdkListUpcomingBookings,
} from '../generated/api'
import type {
  Booking,
  CreateBookingRequest,
  CreateMeetingTypeRequest,
  MeetingType,
  SlotsCalendar,
  UpcomingBooking,
} from '../generated/models'

export class ApiError extends Error {
  readonly code: string
  readonly fields?: Record<string, string>

  constructor(code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.fields = fields
  }
}

export async function createBooking(request: CreateBookingRequest): Promise<Booking> {
  let response
  try {
    response = await sdkCreateBooking(request)
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Не удалось выполнить запрос')
  }

  if (response.status === 201) {
    return response.data.data
  }

  throw toApiError(response.data)
}

export async function createMeetingType(request: CreateMeetingTypeRequest): Promise<MeetingType> {
  let response
  try {
    response = await sdkCreateMeetingType(request)
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Не удалось выполнить запрос')
  }

  if (response.status === 201) {
    return response.data.data
  }

  throw toApiError(response.data)
}

export async function listMeetingTypes(): Promise<MeetingType[]> {
  let response
  try {
    response = await sdkListMeetingTypes()
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Не удалось выполнить запрос')
  }

  if (response.status === 200) {
    return response.data.data
  }

  throw toApiError(response.data)
}

export async function getMeetingTypeSlots(id: string): Promise<SlotsCalendar> {
  let response
  try {
    response = await sdkGetMeetingTypeSlots(id)
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Не удалось выполнить запрос')
  }

  if (response.status === 200) {
    return response.data.data
  }

  throw toApiError(response.data)
}

export async function listUpcomingBookings(): Promise<UpcomingBooking[]> {
  let response
  try {
    response = await sdkListUpcomingBookings()
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Не удалось выполнить запрос')
  }

  if (response.status === 200) {
    return response.data.data
  }

  throw toApiError(response.data)
}

function toApiError(payload: unknown) {
  if (
    isRecord(payload) &&
    typeof payload.code === 'string' &&
    typeof payload.message === 'string'
  ) {
    return new ApiError(payload.code, payload.message, parseFields(payload.fields))
  }

  return new ApiError('UNKNOWN_ERROR', 'Не удалось выполнить запрос')
}

function parseFields(value: unknown) {
  if (!isRecord(value)) {
    return undefined
  }

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  )
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
