import {
  Alert,
  Anchor,
  Box,
  Button,
  Card,
  Loader,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { ApiError, createMeetingType, listUpcomingBookings } from '../api/client'
import { CenteredPage } from '../components/CenteredPage'
import { formatDuration, formatOwnerDateTime, ownerTimeZone } from '../lib/format'
import type { UpcomingBooking } from '../generated/models'

type UpcomingState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; bookings: UpcomingBooking[] }

export function OwnerPage() {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [upcomingState, setUpcomingState] = useState<UpcomingState>({ status: 'loading' })
  const [upcomingReloadKey, setUpcomingReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setUpcomingState({ status: 'loading' })

    listUpcomingBookings()
      .then((bookings) => {
        if (active) {
          setUpcomingState({ status: 'success', bookings })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setUpcomingState({
            status: 'error',
            message:
              error instanceof ApiError
                ? error.message
                : 'Не удалось загрузить предстоящие встречи',
          })
        }
      })

    return () => {
      active = false
    }
  }, [upcomingReloadKey])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFormError(null)
    setFieldErrors({})
    setSuccessMessage(null)

    try {
      const created = await createMeetingType({
        id,
        name,
        description,
        durationMinutes: Number(durationMinutes),
      })
      setSuccessMessage(`Тип встречи «${created.name}» создан`)
      setId('')
      setName('')
      setDescription('')
      setDurationMinutes('')
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setFormError(error.message)
        if (error.fields) {
          setFieldErrors(error.fields)
        }
      } else {
        setFormError('Не удалось создать Тип встречи')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CenteredPage>
      <Stack gap="lg" w="100%">
        <Stack gap={4}>
          <Title order={1} ta="center">
            Интерфейс Владельца
          </Title>
          <Text c="dimmed" ta="center">
            Создайте Тип встречи, чтобы Гость смог записаться.
          </Text>
        </Stack>

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack gap="md">
            <Title order={2} size="h3">
              Новый Тип встречи
            </Title>
            <TextInput
              label="Идентификатор"
              description="Латинские буквы, цифры и дефис, например intro-call"
              value={id}
              onChange={(event) => setId(event.currentTarget.value)}
              error={fieldErrors.id}
            />
            <TextInput
              label="Название"
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              error={fieldErrors.name}
            />
            <Textarea
              label="Описание"
              minRows={3}
              value={description}
              onChange={(event) => setDescription(event.currentTarget.value)}
              error={fieldErrors.description}
            />
            <TextInput
              label="Длительность, минут"
              inputMode="numeric"
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(event.currentTarget.value)}
              error={fieldErrors.durationMinutes}
            />

            {formError && (
              <Alert color="red" role="alert">
                {formError}
              </Alert>
            )}
            {successMessage && (
              <Alert color="green" role="status">
                {successMessage}
              </Alert>
            )}

            <Button type="submit" loading={submitting}>
              Создать Тип встречи
            </Button>
          </Stack>
        </Box>

        <Stack component="section" gap="md" aria-label="Предстоящие встречи">
          <Stack gap={4}>
            <Title order={2} size="h3">
              Предстоящие встречи
            </Title>
            <Text size="sm" c="dimmed">
              Часовой пояс Владельца: {ownerTimeZone}
            </Text>
          </Stack>

          {upcomingState.status === 'loading' && (
            <Stack align="center" gap="sm">
              <Loader size="md" />
              <Text>Загрузка предстоящих встреч…</Text>
            </Stack>
          )}

          {upcomingState.status === 'error' && (
            <Alert color="red" title="Не удалось загрузить предстоящие встречи" role="alert">
              <Stack align="flex-start" gap="sm">
                <Text size="sm">{upcomingState.message}</Text>
                <Button variant="light" onClick={() => setUpcomingReloadKey((key) => key + 1)}>
                  Повторить
                </Button>
              </Stack>
            </Alert>
          )}

          {upcomingState.status === 'success' && upcomingState.bookings.length === 0 && (
            <Text ta="center" size="lg">
              Предстоящих встреч пока нет
            </Text>
          )}

          {upcomingState.status === 'success' && upcomingState.bookings.length > 0 && (
            <Stack
              component="ul"
              aria-label="Список предстоящих встреч"
              gap="md"
              style={{ listStyle: 'none', padding: 0, margin: 0 }}
            >
              {upcomingState.bookings.map((booking) => (
                <Card component="li" key={booking.id} withBorder padding="md" radius="md">
                  <Stack gap={4}>
                    <Title order={3} size="h4">
                      {booking.meetingType.name}
                    </Title>
                    <Text size="sm">{booking.meetingType.description}</Text>
                    <Text size="sm" c="dimmed">
                      Длительность: {formatDuration(booking.meetingType.durationMinutes)}
                    </Text>
                    <Text size="sm">
                      Начало:{' '}
                      <time dateTime={booking.start}>{formatOwnerDateTime(booking.start)}</time>
                    </Text>
                    <Text size="sm">
                      Окончание:{' '}
                      <time dateTime={booking.end}>{formatOwnerDateTime(booking.end)}</time>
                    </Text>
                    <Text size="sm">Гость: {booking.guest.name}</Text>
                    <Text size="sm">Email: {booking.guest.email}</Text>
                    <Text size="sm">
                      Создано:{' '}
                      <time dateTime={booking.createdAt}>
                        {formatOwnerDateTime(booking.createdAt)}
                      </time>
                    </Text>
                  </Stack>
                </Card>
              ))}
            </Stack>
          )}
        </Stack>

        <Anchor component={Link} to="/" ta="center">
          На главную
        </Anchor>
      </Stack>
    </CenteredPage>
  )
}
