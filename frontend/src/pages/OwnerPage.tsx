import { Alert, Anchor, Box, Button, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { ApiError, createMeetingType } from '../api/client'
import { CenteredPage } from '../components/CenteredPage'

export function OwnerPage() {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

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

        <Anchor component={Link} to="/" ta="center">
          На главную
        </Anchor>
      </Stack>
    </CenteredPage>
  )
}
