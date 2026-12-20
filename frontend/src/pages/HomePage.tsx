import { Anchor, Button, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router'

import { CenteredPage } from '../components/CenteredPage'

export function HomePage() {
  return (
    <CenteredPage>
      <Stack align="center" gap="lg" ta="center">
        <Title order={1}>Календарь звонков</Title>
        <Text size="lg">
          Выберите подходящий тип встречи, найдите удобное время и запишитесь на звонок. Без
          регистрации.
        </Text>
        <Button component={Link} to="/book" size="md">
          Записаться
        </Button>
        <Anchor component={Link} to="/owner" size="sm">
          Интерфейс Владельца
        </Anchor>
      </Stack>
    </CenteredPage>
  )
}
