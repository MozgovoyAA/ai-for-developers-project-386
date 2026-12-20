import { MantineProvider } from '@mantine/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AppRoutes from '../AppRoutes'
import { listMeetingTypes, listUpcomingBookings } from '../generated/api'

vi.mock('../generated/api', () => ({
  createBooking: vi.fn(),
  createMeetingType: vi.fn(),
  getMeetingTypeSlots: vi.fn(),
  listMeetingTypes: vi.fn(),
  listUpcomingBookings: vi.fn(),
}))

const mockedListMeetingTypes = vi.mocked(listMeetingTypes)
const mockedListUpcomingBookings = vi.mocked(listUpcomingBookings)

function renderOwnerPage() {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={['/owner']}>
        <AppRoutes />
      </MemoryRouter>
    </MantineProvider>,
  )
}

function upcomingBooking(overrides: Record<string, unknown> = {}) {
  return {
    id: '3f1c2b9a-6f4e-4a4e-9d2b-1c2d3e4f5a6b',
    meetingType: {
      id: 'intro-call',
      name: 'Знакомство',
      description: 'Короткий звонок для знакомства',
      durationMinutes: 30,
    },
    start: '2026-12-21T06:00:00Z',
    end: '2026-12-21T06:30:00Z',
    guest: {
      name: 'Анна Петрова',
      email: 'anna.petrova@example.com',
    },
    createdAt: '2026-12-20T09:00:05Z',
    ...overrides,
  }
}

describe('Предстоящие встречи Владельца', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListMeetingTypes.mockResolvedValue({
      status: 200,
      data: { data: [] },
      headers: new Headers(),
    })
  })

  it('показывает состояние загрузки и отображает список из ответа сервера без клиентской сортировки и фильтрации', async () => {
    let resolveUpcoming: (
      value: Awaited<ReturnType<typeof listUpcomingBookings>>,
    ) => void = () => {}
    mockedListUpcomingBookings.mockReturnValue(
      new Promise((resolve) => {
        resolveUpcoming = resolve
      }),
    )

    renderOwnerPage()

    expect(screen.getByText('Загрузка предстоящих встреч…')).toBeInTheDocument()

    resolveUpcoming({
      status: 200,
      data: {
        data: [
          upcomingBooking({
            id: 'later-id',
            meetingType: {
              id: 'strategy-session',
              name: 'Стратегическая сессия',
              description: 'Глубокая работа над задачами',
              durationMinutes: 540,
            },
            start: '2026-12-22T06:00:00Z',
            end: '2026-12-22T15:00:00Z',
            guest: {
              name: 'Иван Смирнов',
              email: 'ivan.smirnov@example.com',
            },
            createdAt: '2026-12-20T10:30:00Z',
          }),
          upcomingBooking({
            id: 'past-but-from-server',
            start: '2020-01-01T09:00:00Z',
            end: '2020-01-01T09:30:00Z',
          }),
        ],
      },
      headers: new Headers(),
    })

    expect(await screen.findByText(/Иван Смирнов/)).toBeInTheDocument()
    expect(screen.getByText(/ivan\.smirnov@example\.com/)).toBeInTheDocument()
    expect(screen.getByText('Стратегическая сессия')).toBeInTheDocument()
    expect(screen.getByText(/Глубокая работа над задачами/)).toBeInTheDocument()
    expect(screen.getByText(/22\.12\.2026, 09:00/)).toBeInTheDocument()
    expect(screen.getByText(/22\.12\.2026, 18:00/)).toBeInTheDocument()
    expect(screen.getByText(/20\.12\.2026, 13:30/)).toBeInTheDocument()

    expect(screen.getByText(/Анна Петрова/)).toBeInTheDocument()
    expect(screen.getByText(/anna\.petrova@example\.com/)).toBeInTheDocument()
    expect(screen.getByText('Знакомство')).toBeInTheDocument()
    expect(screen.getByText(/Короткий звонок для знакомства/)).toBeInTheDocument()
    expect(screen.getByText(/01\.01\.2020, 12:00/)).toBeInTheDocument()
    expect(screen.getByText(/01\.01\.2020, 12:30/)).toBeInTheDocument()
    expect(screen.getByText(/20\.12\.2026, 12:00/)).toBeInTheDocument()
    expect(screen.getAllByText(/Europe\/Moscow/).length).toBeGreaterThan(0)

    const items = screen.getByRole('list', { name: 'Список предстоящих встреч' }).children
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Стратегическая сессия')
    expect(items[1]).toHaveTextContent('Знакомство')
    expect(mockedListUpcomingBookings).toHaveBeenCalledTimes(1)
  })

  it('показывает состояние пустого списка', async () => {
    mockedListUpcomingBookings.mockResolvedValue({
      status: 200,
      data: { data: [] },
      headers: new Headers(),
    })

    renderOwnerPage()

    expect(await screen.findByText('Предстоящих встреч пока нет')).toBeInTheDocument()
  })

  it('показывает ошибку загрузки и повторяет запрос по кнопке', async () => {
    const user = userEvent.setup()
    mockedListUpcomingBookings
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce({
        status: 200,
        data: { data: [upcomingBooking()] },
        headers: new Headers(),
      })

    renderOwnerPage()

    expect(await screen.findByText('Не удалось загрузить предстоящие встречи')).toBeInTheDocument()
    expect(screen.getByText('Не удалось выполнить запрос')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByText(/Анна Петрова/)).toBeInTheDocument()
    expect(mockedListUpcomingBookings).toHaveBeenCalledTimes(2)
  })
})
