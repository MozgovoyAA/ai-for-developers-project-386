import type { Booking } from '../generated/models.js'
import { intervalsOverlap, type TimeInterval } from './slots.js'

export type CreateBookingResult = { ok: true; booking: Booking } | { ok: false; reason: 'conflict' }

export interface BookingStore {
  list(): TimeInterval[]
  listBookings(): Booking[]
  create(input: Booking): CreateBookingResult
}

export function createInMemoryBookingStore(
  initialBookings: readonly TimeInterval[] = [],
): BookingStore {
  const initialIntervals = initialBookings.map((booking) => ({
    start: new Date(booking.start),
    end: new Date(booking.end),
  }))
  const records: Booking[] = []

  return {
    list() {
      return [
        ...initialIntervals.map((booking) => ({
          start: new Date(booking.start),
          end: new Date(booking.end),
        })),
        ...records.map((booking) => ({
          start: new Date(booking.start),
          end: new Date(booking.end),
        })),
      ]
    },

    listBookings() {
      return records.map(cloneBooking)
    },

    create(input) {
      const booking = cloneBooking(input)
      const interval = bookingInterval(booking)
      const hasConflict = [...initialIntervals, ...records.map(bookingInterval)].some((existing) =>
        intervalsOverlap(interval, existing),
      )
      if (hasConflict) {
        return { ok: false, reason: 'conflict' }
      }

      records.push(booking)
      return { ok: true, booking: cloneBooking(booking) }
    },
  }
}

function bookingInterval(booking: { start: string | Date; end: string | Date }): TimeInterval {
  return {
    start: new Date(booking.start),
    end: new Date(booking.end),
  }
}

function cloneBooking(booking: Booking): Booking {
  return {
    id: booking.id,
    meetingTypeId: booking.meetingTypeId,
    start: booking.start,
    end: booking.end,
    guest: {
      name: booking.guest.name,
      email: booking.guest.email,
    },
    createdAt: booking.createdAt,
  }
}
