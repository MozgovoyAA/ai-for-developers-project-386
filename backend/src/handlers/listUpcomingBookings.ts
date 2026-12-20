import { formatUtcDateTime, parseUtcDateTime } from '../domain/time.js'
import type { UpcomingBooking, UpcomingBookingListResponse } from '../generated/models.js'
import type { ListUpcomingBookingsContext } from '../generated/models.context.js'

export const listUpcomingBookingsHandlers = [
  (c: ListUpcomingBookingsContext) => {
    const now = c.get('now')().getTime()
    const upcoming: UpcomingBooking[] = []

    for (const booking of c.get('bookings').listBookings()) {
      const start = parseUtcDateTime(booking.start)
      const end = parseUtcDateTime(booking.end)
      const createdAt = parseUtcDateTime(booking.createdAt)
      if (!start || !end || !createdAt) {
        throw new Error('Бронирование содержит некорректное время')
      }
      if (start.getTime() <= now) {
        continue
      }

      const meetingType = c.get('store').get(booking.meetingTypeId)
      if (!meetingType) {
        throw new Error(`Тип встречи ${booking.meetingTypeId} не найден`)
      }

      upcoming.push({
        id: booking.id,
        meetingType,
        start: formatUtcDateTime(start),
        end: formatUtcDateTime(end),
        guest: {
          name: booking.guest.name,
          email: booking.guest.email,
        },
        createdAt: formatUtcDateTime(createdAt),
      })
    }

    upcoming.sort((left, right) => Date.parse(left.start) - Date.parse(right.start))
    const response: UpcomingBookingListResponse = { data: upcoming }
    return c.json<UpcomingBookingListResponse>(response, 200)
  },
] as const
