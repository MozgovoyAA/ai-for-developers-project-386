import { Alert, Anchor, Button, Card, Loader, Stack, Text, Title } from '@mantine/core'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { ApiError, listMeetingTypes } from '../api/client'
import { CenteredPage } from '../components/CenteredPage'
import type { MeetingType } from '../generated/models'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; meetingTypes: MeetingType[] }

export function BookingPage() {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)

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
            {state.meetingTypes.map((meetingType) => (
              <Card component="li" key={meetingType.id} withBorder padding="md" radius="md">
                <Stack gap={4}>
                  <Title order={2} size="h3">
                    {meetingType.name}
                  </Title>
                  <Text>{meetingType.description}</Text>
                  <Text size="sm" c="dimmed">
                    {formatDuration(meetingType.durationMinutes)}
                  </Text>
                </Stack>
              </Card>
            ))}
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
