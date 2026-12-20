export const ownerTimeZone = 'Europe/Moscow'

const ownerDateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ownerTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const timeFormatters = new Map<string, Intl.DateTimeFormat>()

function getTimeFormatter(timeZone: string) {
  let formatter = timeFormatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('ru-RU', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    timeFormatters.set(timeZone, formatter)
  }
  return formatter
}

export function formatDuration(minutes: number) {
  const lastDigit = minutes % 10
  const lastTwoDigits = minutes % 100

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return `${minutes} минута`
  }
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return `${minutes} минуты`
  }
  return `${minutes} минут`
}

export function formatOwnerDateTime(value: string) {
  const parts = ownerDateTimeFormatter.formatToParts(new Date(value))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''
  return `${part('day')}.${part('month')}.${part('year')}, ${part('hour')}:${part('minute')} (${ownerTimeZone})`
}

export function formatSlotRange(slot: { start: string; end: string }, timeZone: string) {
  const formatter = getTimeFormatter(timeZone)
  return `${formatter.format(new Date(slot.start))}–${formatter.format(new Date(slot.end))}`
}
