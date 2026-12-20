import type { Booking } from '../generated/models.js'
import type { TimeInterval } from './slots.js'

export interface BookingStore {
  list(): TimeInterval[]
  listBookings(): Booking[]
  create(input: Booking): Booking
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
      records.push(booking)
      return cloneBooking(booking)
    },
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
