import { Anchor, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router'

import { CenteredPage } from '../components/CenteredPage'

export function BookingPage() {
  return (
    <CenteredPage>
      <Stack align="center" gap="lg" ta="center">
        <Title order={1}>Запись на звонок</Title>
        <Text size="lg">Страница записи скоро появится</Text>
        <Anchor component={Link} to="/" size="md">
          На главную
        </Anchor>
      </Stack>
    </CenteredPage>
  )
}
