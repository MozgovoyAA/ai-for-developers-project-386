import type { TimeInterval } from './slots.js'

export interface BookingStore {
  list(): TimeInterval[]
}

export function createInMemoryBookingStore(
  initialBookings: readonly TimeInterval[] = [],
): BookingStore {
  const bookings = initialBookings.map((booking) => ({
    start: new Date(booking.start),
    end: new Date(booking.end),
  }))

  return {
    list() {
      return bookings.map((booking) => ({
        start: new Date(booking.start),
        end: new Date(booking.end),
      }))
    },
  }
}
