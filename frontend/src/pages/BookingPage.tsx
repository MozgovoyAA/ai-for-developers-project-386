import { Alert, Anchor, Button, Card, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { ApiError, getMeetingTypeSlots, listMeetingTypes } from '../api/client'
import { CenteredPage } from '../components/CenteredPage'
import type { MeetingType, SlotsCalendar } from '../generated/models'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; meetingTypes: MeetingType[] }

type SlotsLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; calendar: SlotsCalendar }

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

function formatSlotRange(slot: { start: string; end: string }, timeZone: string) {
  const formatter = getTimeFormatter(timeZone)
  return `${formatter.format(new Date(slot.start))}–${formatter.format(new Date(slot.end))}`
}

export function BookingPage() {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState<string | null>(null)
  const [slotsState, setSlotsState] = useState<SlotsLoadState>({ status: 'idle' })
  const [slotsReloadKey, setSlotsReloadKey] = useState(0)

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
                      onClick={() => setSelectedMeetingTypeId(meetingType.id)}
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
                            {day.slots.map((slot) => (
                              <Text
                                component="li"
                                key={`${slot.start}-${slot.end}`}
                                size="sm"
                                px="sm"
                                py={4}
                                style={{
                                  border: '1px solid var(--mantine-color-gray-4)',
                                  borderRadius: 'var(--mantine-radius-sm)',
                                }}
                              >
                                {formatSlotRange(slot, slotsState.calendar.timeZone)}
                              </Text>
                            ))}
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

        <Anchor component={Link} to="/" ta="center">
          На главную
        </Anchor>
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
