import type { ScheduleConfig } from './schedule.js'
import { addDays, localDateInTimeZone, localDateTimeToUtc, type LocalDate } from './time.js'

export type TimeInterval = {
  start: Date
  end: Date
}

export type CalendarSlot = TimeInterval

export type CalendarDay = {
  date: LocalDate
  slots: CalendarSlot[]
}

export type SlotsCalendar = {
  timeZone: string
  window: {
    startDate: LocalDate
    endDateExclusive: LocalDate
  }
  days: CalendarDay[]
}

export type SlotViolation =
  | 'SLOT_OUTSIDE_WINDOW'
  | 'SLOT_OUTSIDE_WORKING_HOURS'
  | 'SLOT_NOT_ON_GRID'
  | 'SLOT_IN_PAST'

export function intervalsOverlap(left: TimeInterval, right: TimeInterval) {
  return left.start.getTime() < right.end.getTime() && right.start.getTime() < left.end.getTime()
}

export function findSlotViolation(params: {
  start: Date
  durationMinutes: number
  now: Date
  schedule: ScheduleConfig
}): SlotViolation | null {
  const { start, durationMinutes, now, schedule } = params
  const { timeZone, workingHours, slotGrid, bookingWindowDays } = schedule

  const windowStartDate = localDateInTimeZone(now, timeZone)
  const windowEndDate = addDays(windowStartDate, bookingWindowDays)
  const windowStart = localDateTimeToUtc(windowStartDate, 0, timeZone)
  const windowEnd = localDateTimeToUtc(windowEndDate, 0, timeZone)
  const startMilliseconds = start.getTime()

  if (startMilliseconds < windowStart.getTime() || startMilliseconds >= windowEnd.getTime()) {
    return 'SLOT_OUTSIDE_WINDOW'
  }

  const startDate = localDateInTimeZone(start, timeZone)
  const workingStart = localDateTimeToUtc(startDate, workingHours.startMinutes, timeZone)
  const workingEnd = localDateTimeToUtc(startDate, workingHours.endMinutes, timeZone)
  const endMilliseconds = startMilliseconds + durationMinutes * 60 * 1000

  if (startMilliseconds < workingStart.getTime() || endMilliseconds > workingEnd.getTime()) {
    return 'SLOT_OUTSIDE_WORKING_HOURS'
  }

  const gridStart = localDateTimeToUtc(startDate, slotGrid.startMinutes, timeZone)
  const stepMilliseconds = slotGrid.stepMinutes * 60 * 1000
  const gridOffset = startMilliseconds - gridStart.getTime()
  if (gridOffset < 0 || gridOffset % stepMilliseconds !== 0) {
    return 'SLOT_NOT_ON_GRID'
  }

  if (startMilliseconds <= now.getTime()) {
    return 'SLOT_IN_PAST'
  }

  return null
}

export function buildSlotsCalendar(params: {
  durationMinutes: number
  now: Date
  bookings: readonly TimeInterval[]
  schedule: ScheduleConfig
}): SlotsCalendar {
  const { durationMinutes, now, bookings, schedule } = params
  const { timeZone, workingHours, slotGrid, bookingWindowDays } = schedule

  const startDate = localDateInTimeZone(now, timeZone)
  const endDateExclusive = addDays(startDate, bookingWindowDays)
  const windowStart = localDateTimeToUtc(startDate, 0, timeZone)
  const windowEnd = localDateTimeToUtc(endDateExclusive, 0, timeZone)
  const durationMilliseconds = durationMinutes * 60 * 1000

  const days: CalendarDay[] = []
  for (let dayIndex = 0; dayIndex < bookingWindowDays; dayIndex += 1) {
    const date = addDays(startDate, dayIndex)
    const workingStart = localDateTimeToUtc(date, workingHours.startMinutes, timeZone)
    const workingEnd = localDateTimeToUtc(date, workingHours.endMinutes, timeZone)
    const slots: CalendarSlot[] = []

    for (
      let startMinutes = slotGrid.startMinutes;
      startMinutes < workingHours.endMinutes;
      startMinutes += slotGrid.stepMinutes
    ) {
      if (startMinutes < workingHours.startMinutes) {
        continue
      }
      if (startMinutes + durationMinutes > workingHours.endMinutes) {
        continue
      }

      const slotStart = localDateTimeToUtc(date, startMinutes, timeZone)
      const slotEnd = new Date(slotStart.getTime() + durationMilliseconds)
      const slot: CalendarSlot = { start: slotStart, end: slotEnd }

      if (
        slotStart.getTime() < workingStart.getTime() ||
        slotEnd.getTime() > workingEnd.getTime()
      ) {
        continue
      }
      if (slotStart.getTime() < windowStart.getTime() || slotEnd.getTime() > windowEnd.getTime()) {
        continue
      }
      if (slotStart.getTime() <= now.getTime()) {
        continue
      }
      if (bookings.some((booking) => intervalsOverlap(slot, booking))) {
        continue
      }

      slots.push(slot)
    }

    days.push({ date, slots })
  }

  return {
    timeZone,
    window: { startDate, endDateExclusive },
    days,
  }
}
