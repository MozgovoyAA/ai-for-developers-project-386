import {
  Alert,
  Anchor,
  Box,
  Button,
  Card,
  Group,
  Loader,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { z } from 'zod'

import { ApiError, createBooking, getMeetingTypeSlots, listMeetingTypes } from '../api/client'
import { CenteredPage } from '../components/CenteredPage'
import { ErrorDialog } from '../components/ErrorDialog'
import type { Booking, MeetingType, SlotsCalendar } from '../generated/models'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; meetingTypes: MeetingType[] }

type SlotsLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; calendar: SlotsCalendar }

type SelectedSlot = {
  date: string
  start: string
  end: string
  timeZone: string
}

type GuestFieldErrors = {
  name?: string
  email?: string
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>()
const emailValidator = z.email()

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

function formatSlotRange(slot: { start: string; end: string }, timeZone: string) {
  const formatter = getTimeFormatter(timeZone)
  return `${formatter.format(new Date(slot.start))}–${formatter.format(new Date(slot.end))}`
}

function validateGuest(name: string, email: string): GuestFieldErrors {
  const errors: GuestFieldErrors = {}

  if (name.length === 0) {
    errors.name = 'Поле обязательно для заполнения'
  } else if (name.length > 100) {
    errors.name = 'Длина поля должна быть не больше 100 символов'
  }

  if (email.length === 0) {
    errors.email = 'Поле обязательно для заполнения'
  } else if (email.length > 254) {
    errors.email = 'Длина поля должна быть не больше 254 символов'
  } else if (!emailValidator.safeParse(email).success) {
    errors.email = 'Поле имеет неверный формат'
  }

  return errors
}

export function BookingPage() {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState<string | null>(null)
  const [slotsState, setSlotsState] = useState<SlotsLoadState>({ status: 'idle' })
  const [slotsReloadKey, setSlotsReloadKey] = useState(0)
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null)
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<GuestFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })

    listMeetingTypes()
      .then((meetingTypes) => {
        if (active) {
          setState({ status: 'success', meetingTypes })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: 'error',
            message: error instanceof ApiError ? error.message : 'Не удалось загрузить типы встреч',
          })
        }
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (!selectedMeetingTypeId) {
      setSlotsState({ status: 'idle' })
      return
    }

    let active = true
    setSlotsState({ status: 'loading' })

    getMeetingTypeSlots(selectedMeetingTypeId)
      .then((calendar) => {
        if (active) {
          setSlotsState({ status: 'success', calendar })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSlotsState({
            status: 'error',
            message: error instanceof ApiError ? error.message : 'Не удалось загрузить календарь',
          })
        }
      })

    return () => {
      active = false
    }
  }, [selectedMeetingTypeId, slotsReloadKey])

  const selectedMeetingType =
    state.status === 'success' && selectedMeetingTypeId
      ? state.meetingTypes.find((meetingType) => meetingType.id === selectedMeetingTypeId)
      : undefined

  function selectMeetingType(meetingTypeId: string) {
    setSelectedMeetingTypeId(meetingTypeId)
    setSelectedSlot(null)
    setCreatedBooking(null)
    setFieldErrors({})
    setFormError(null)
  }

  function selectSlot(date: string, slot: { start: string; end: string }, timeZone: string) {
    setSelectedSlot({ date, start: slot.start, end: slot.end, timeZone })
    setCreatedBooking(null)
    setFieldErrors({})
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current || !selectedSlot || !selectedMeetingTypeId) {
      return
    }

    const name = guestName.trim()
    const email = guestEmail.trim()
    const errors = validateGuest(name, email)
    setFieldErrors(errors)
    setFormError(null)
    if (errors.name || errors.email) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)

    try {
      const booking = await createBooking({
        meetingTypeId: selectedMeetingTypeId,
        start: selectedSlot.start,
        guest: {
          name,
          email,
        },
      })
      setCreatedBooking(booking)
      setSelectedSlot(null)
      setFieldErrors({})
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.code === 'SLOT_CONFLICT') {
          setConflictMessage(error.message)
          setSelectedSlot(null)
          setFieldErrors({})
          setFormError(null)
        } else {
          setFormError(error.message)
          if (error.fields) {
            setFieldErrors({
              name: error.fields['guest.name'] ?? error.fields.name,
              email: error.fields['guest.email'] ?? error.fields.email,
            })
          }
        }
      } else {
        setFormError('Не удалось создать Бронирование')
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  function closeConflictDialog() {
    setConflictMessage(null)
    setSlotsReloadKey((key) => key + 1)
  }

  return (
    <CenteredPage>
      <Stack gap="lg" w="100%">
        <Title order={1} ta="center">
          Запись на звонок
        </Title>

        {state.status === 'loading' && (
          <Stack align="center" gap="sm">
            <Loader size="md" />
            <Text>Загрузка типов встреч…</Text>
          </Stack>
        )}

        {state.status === 'error' && (
          <Alert color="red" title="Не удалось загрузить типы встреч" role="alert">
            <Stack align="flex-start" gap="sm">
              <Text size="sm">{state.message}</Text>
              <Button variant="light" onClick={() => setReloadKey((key) => key + 1)}>
                Повторить
              </Button>
            </Stack>
          </Alert>
        )}

        {state.status === 'success' && state.meetingTypes.length === 0 && (
          <Text ta="center" size="lg">
            Пока нет доступных типов встреч
          </Text>
        )}

        {state.status === 'success' && state.meetingTypes.length > 0 && (
          <Stack component="ul" gap="md" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {state.meetingTypes.map((meetingType) => {
              const selected = meetingType.id === selectedMeetingTypeId
              return (
                <Card component="li" key={meetingType.id} withBorder padding="md" radius="md">
                  <Stack gap={4}>
                    <Title order={2} size="h3">
                      {meetingType.name}
                    </Title>
                    <Text>{meetingType.description}</Text>
                    <Text size="sm" c="dimmed">
                      {formatDuration(meetingType.durationMinutes)}
                    </Text>
                    <Button
                      variant={selected ? 'filled' : 'light'}
                      size="sm"
                      aria-label={`Выбрать «${meetingType.name}»`}
                      aria-pressed={selected}
                      onClick={() => selectMeetingType(meetingType.id)}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      Выбрать
                    </Button>
                  </Stack>
                </Card>
              )
            })}
          </Stack>
        )}

        {selectedMeetingTypeId && (
          <Stack component="section" gap="md" aria-label="Календарь свободных слотов">
            <Stack gap={4}>
              <Title order={2} size="h3">
                Календарь свободных слотов
              </Title>
              {selectedMeetingType && <Text c="dimmed">{selectedMeetingType.name}</Text>}
            </Stack>

            {slotsState.status === 'loading' && (
              <Stack align="center" gap="sm">
                <Loader size="md" />
                <Text>Загрузка календаря…</Text>
              </Stack>
            )}

            {slotsState.status === 'error' && (
              <Alert color="red" title="Не удалось загрузить календарь" role="alert">
                <Stack align="flex-start" gap="sm">
                  <Text size="sm">{slotsState.message}</Text>
                  <Button variant="light" onClick={() => setSlotsReloadKey((key) => key + 1)}>
                    Повторить
                  </Button>
                </Stack>
              </Alert>
            )}

            {slotsState.status === 'success' && (
              <Stack gap="sm">
                <Text>Часовой пояс: {slotsState.calendar.timeZone}</Text>
                <Text size="sm" c="dimmed">
                  Окно записи: {slotsState.calendar.window.startDate} —{' '}
                  {slotsState.calendar.window.endDateExclusive}
                </Text>

                {slotsState.calendar.days.every((day) => day.slots.length === 0) && (
                  <Text ta="center" size="lg">
                    Нет свободных слотов на выбранные даты
                  </Text>
                )}

                <Stack
                  component="ul"
                  aria-label="Дни календаря"
                  gap="sm"
                  style={{ listStyle: 'none', padding: 0, margin: 0 }}
                >
                  {slotsState.calendar.days.map((day) => (
                    <Card component="li" key={day.date} withBorder padding="sm" radius="md">
                      <Stack gap="xs">
                        <Title order={3} size="h4">
                          <time dateTime={day.date}>{day.date}</time>
                        </Title>
                        {day.slots.length === 0 ? (
                          <Text size="sm" c="dimmed">
                            Нет свободных слотов
                          </Text>
                        ) : (
                          <Group
                            component="ul"
                            aria-label={`Слоты на ${day.date}`}
                            gap="xs"
                            style={{ listStyle: 'none', padding: 0, margin: 0 }}
                          >
                            {day.slots.map((slot) => {
                              const selected =
                                selectedSlot?.date === day.date &&
                                selectedSlot.start === slot.start &&
                                selectedSlot.end === slot.end
                              return (
                                <li key={`${slot.start}-${slot.end}`}>
                                  <Button
                                    size="xs"
                                    variant={selected ? 'filled' : 'light'}
                                    aria-pressed={selected}
                                    onClick={() =>
                                      selectSlot(day.date, slot, slotsState.calendar.timeZone)
                                    }
                                  >
                                    {formatSlotRange(slot, slotsState.calendar.timeZone)}
                                  </Button>
                                </li>
                              )
                            })}
                          </Group>
                        )}
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              </Stack>
            )}
          </Stack>
        )}

        {selectedSlot && !createdBooking && (
          <Box component="form" aria-label="Бронирование слота" onSubmit={handleSubmit} noValidate>
            <Stack gap="md">
              <Stack gap={4}>
                <Title order={2} size="h3">
                  Данные Гостя
                </Title>
                <Text size="sm" c="dimmed">
                  Выбранный слот: {selectedSlot.date},{' '}
                  {formatSlotRange(
                    { start: selectedSlot.start, end: selectedSlot.end },
                    selectedSlot.timeZone,
                  )}{' '}
                  ({selectedSlot.timeZone})
                </Text>
              </Stack>
              <TextInput
                label="Имя"
                value={guestName}
                onChange={(event) => setGuestName(event.currentTarget.value)}
                error={fieldErrors.name}
              />
              <TextInput
                label="Email"
                value={guestEmail}
                onChange={(event) => setGuestEmail(event.currentTarget.value)}
                error={fieldErrors.email}
              />
              {formError && (
                <Alert color="red" role="alert">
                  <Text size="sm">{formError}</Text>
                </Alert>
              )}
              <Button type="submit" loading={submitting} disabled={submitting}>
                Забронировать
              </Button>
            </Stack>
          </Box>
        )}

        {createdBooking && (
          <Alert color="green" role="status" title="Бронирование успешно создано">
            <Stack gap={4}>
              <Text size="sm">
                Гость: {createdBooking.guest.name} ({createdBooking.guest.email})
              </Text>
              <Text size="sm">
                Время:{' '}
                {formatSlotRange(
                  { start: createdBooking.start, end: createdBooking.end },
                  slotsState.status === 'success' ? slotsState.calendar.timeZone : 'Europe/Moscow',
                )}
              </Text>
            </Stack>
          </Alert>
        )}

        <Anchor component={Link} to="/" ta="center">
          На главную
        </Anchor>

        <ErrorDialog
          opened={conflictMessage !== null}
          title="Не удалось создать Бронирование"
          message={conflictMessage ?? ''}
          onClose={closeConflictDialog}
        />
      </Stack>
    </CenteredPage>
  )
}

function formatDuration(minutes: number) {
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
