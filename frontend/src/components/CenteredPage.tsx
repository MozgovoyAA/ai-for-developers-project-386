import { Box, Container } from '@mantine/core'
import type { ReactNode } from 'react'

type CenteredPageProps = {
  children: ReactNode
}

export function CenteredPage({ children }: CenteredPageProps) {
  return (
    <Box
      component="main"
      mih="100dvh"
      display="flex"
      style={{ alignItems: 'center', justifyContent: 'center' }}
    >
      <Container size="sm" w="100%" px={{ base: 'md', sm: 'xl' }} py={{ base: 'xl', sm: '3rem' }}>
        {children}
      </Container>
    </Box>
  )
}
