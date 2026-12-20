import '@mantine/core/styles.css'

import { MantineProvider } from '@mantine/core'
import { BrowserRouter } from 'react-router'

import AppRoutes from './AppRoutes'

export default function App() {
  return (
    <MantineProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </MantineProvider>
  )
}
