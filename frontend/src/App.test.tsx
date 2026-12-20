import { MantineProvider } from '@mantine/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import AppRoutes from './AppRoutes'

function renderAt(path: string) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </MantineProvider>,
  )
}

describe('Главная страница', () => {
  it('показывает название, описание и ссылку на страницу записи', () => {
    renderAt('/')

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Календарь звонков',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Выберите подходящий тип встречи, найдите удобное время и запишитесь на звонок. Без регистрации.',
      ),
    ).toBeInTheDocument()

    const bookingLink = screen.getByRole('link', { name: 'Записаться' })
    expect(bookingLink).toHaveAttribute('href', '/book')
  })

  it('ведёт по кнопке «Записаться» на заглушку страницы записи', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getByRole('link', { name: 'Записаться' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Запись на звонок' })).toBeInTheDocument()
  })
})

describe('Страница записи', () => {
  it('показывает заглушку по прямой ссылке и позволяет вернуться на главную', async () => {
    const user = userEvent.setup()
    renderAt('/book')

    expect(screen.getByRole('heading', { level: 1, name: 'Запись на звонок' })).toBeInTheDocument()
    expect(screen.getByText('Страница записи скоро появится')).toBeInTheDocument()

    const homeLink = screen.getByRole('link', { name: 'На главную' })
    expect(homeLink).toHaveAttribute('href', '/')

    await user.click(homeLink)

    expect(screen.getByRole('heading', { level: 1, name: 'Календарь звонков' })).toBeInTheDocument()
  })
})
