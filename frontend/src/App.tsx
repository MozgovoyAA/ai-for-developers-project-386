import '@mantine/core/styles.css'

import { Button, Container, MantineProvider, Title } from '@mantine/core'

export default function App() {
  return (
    <MantineProvider>
      <Container py="xl">
        <Title order={1}>Календарь звонков</Title>
        <Button mt="md">Записаться</Button>
      </Container>
    </MantineProvider>
  )
}
