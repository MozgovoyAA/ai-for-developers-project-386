import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AppRoutes from '../AppRoutes'
import {
  createBooking,
  createMeetingType,
  getMeetingTypeSlots,
  listMeetingTypes,
  listUpcomingBookings,
} from '../generated/api'

vi.mock('../generated/api', () => ({
  createBooking: vi.fn(),
  createMeetingType: vi.fn(),
  getMeetingTypeSlots: vi.fn(),
  listMeetingTypes: vi.fn(),
  listUpcomingBookings: vi.fn(),
}))

const mockedCreateBooking = vi.mocked(createBooking)
const mockedCreateMeetingType = vi.mocked(createMeetingType)
const mockedGetMeetingTypeSlots = vi.mocked(getMeetingTypeSlots)
const mockedListMeetingTypes = vi.mocked(listMeetingTypes)
const mockedListUpcomingBookings = vi.mocked(listUpcomingBookings)

function renderAt(path: string) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </MantineProvider>,
  )
}

describe('Страница записи', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('показывает состояние загрузки, затем список Типов встреч', async () => {
    let resolveList: (value: Awaited<ReturnType<typeof listMeetingTypes>>) => void = () => {}
    mockedListMeetingTypes.mockReturnValue(
      new Promise((resolve) => {
        resolveList = resolve
      }),
    )

    renderAt('/book')

    expect(screen.getByText('Загрузка типов встреч…')).toBeInTheDocument()

    resolveList({
      status: 200,
      data: {
        data: [
          {
            id: 'intro-call',
            name: 'Знакомство',
            description: 'Короткий звонок для знакомства',
            durationMinutes: 30,
          },
          {
            id: 'strategy-session',
            name: 'Стратегическая сессия',
            description: 'Глубокая работа над задачами',
            durationMinutes: 540,
          },
        ],
      },
      headers: new Headers(),
    })

    expect(await screen.findByRole('heading', { level: 2, name: 'Знакомство' })).toBeInTheDocument()
    expect(screen.getByText('Короткий звонок для знакомства')).toBeInTheDocument()
    expect(screen.getByText('30 минут')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Стратегическая сессия' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Глубокая работа над задачами')).toBeInTheDocument()
    expect(screen.getByText('540 минут')).toBeInTheDocument()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Знакомство', 'Стратегическая сессия'])
    expect(mockedListMeetingTypes).toHaveBeenCalledTimes(1)
  })

  it('показывает состояние пустого списка', async () => {
    mockedListMeetingTypes.mockResolvedValue({
      status: 200,
      data: { data: [] },
      headers: new Headers(),
    })

    renderAt('/book')

    expect(await screen.findByText('Пока нет доступных типов встреч')).toBeInTheDocument()
  })

  it('показывает ошибку загрузки и повторяет запрос по кнопке', async () => {
    const user = userEvent.setup()
    mockedListMeetingTypes.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce({
      status: 200,
      data: {
        data: [
          {
            id: 'intro-call',
            name: 'Знакомство',
            description: 'Короткий звонок для знакомства',
            durationMinutes: 30,
          },
        ],
      },
      headers: new Headers(),
    })

    renderAt('/book')

    expect(await screen.findByText('Не удалось загрузить типы встреч')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Знакомство' })).toBeInTheDocument()
    expect(mockedListMeetingTypes).toHaveBeenCalledTimes(2)
  })
})

function buildCalendar(slotDates: Record<string, { start: string; end: string }[]>) {
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 11, 20 + index)).toISOString().slice(0, 10)
    return { date, slots: slotDates[date] ?? [] }
  })

  return {
    timeZone: 'Europe/Moscow',
    window: { startDate: '2026-12-20', endDateExclusive: '2027-01-03' },
    days,
  }
}

function mockIntroCallMeetingType() {
  mockedListMeetingTypes.mockResolvedValue({
    status: 200,
    data: {
      data: [
        {
          id: 'intro-call',
          name: 'Знакомство',
          description: 'Короткий звонок для знакомства',
          durationMinutes: 30,
        },
      ],
    },
    headers: new Headers(),
  })
}

describe('Календарь свободных Слотов', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIntroCallMeetingType()
  })

  it('загружает календарь выбранного Типа встречи и показывает 14 дней, Слоты и часовой пояс', async () => {
    const user = userEvent.setup()
    mockedGetMeetingTypeSlots.mockResolvedValue({
      status: 200,
      data: {
        data: buildCalendar({
          '2026-12-21': [{ start: '2026-12-21T06:00:00Z', end: '2026-12-21T06:30:00Z' }],
          '2026-12-22': [
            { start: '2026-12-22T06:15:00Z', end: '2026-12-22T06:45:00Z' },
            { start: '2026-12-22T14:30:00Z', end: '2026-12-22T15:00:00Z' },
          ],
        }),
      },
      headers: new Headers(),
    })

    renderAt('/book')

    await user.click(await screen.findByRole('button', { name: 'Выбрать «Знакомство»' }))

    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledWith('intro-call')
    expect(await screen.findByText('Часовой пояс: Europe/Moscow')).toBeInTheDocument()
    expect(screen.getByText('Окно записи: 2026-12-20 — 2027-01-03')).toBeInTheDocument()

    const dayList = screen.getByRole('list', { name: 'Дни календаря' })
    expect(dayList.children).toHaveLength(14)
    expect(screen.getByText('2026-12-20')).toBeInTheDocument()
    expect(screen.getByText('2027-01-02')).toBeInTheDocument()
    expect(screen.getByText('09:00–09:30')).toBeInTheDocument()
    expect(screen.getByText('09:15–09:45')).toBeInTheDocument()
    expect(screen.getByText('17:30–18:00')).toBeInTheDocument()
    expect(screen.getAllByText('Нет свободных слотов')).toHaveLength(12)
  })

  it('показывает состояние загрузки календаря', async () => {
    const user = userEvent.setup()
    let resolveSlots: (value: Awaited<ReturnType<typeof getMeetingTypeSlots>>) => void = () => {}
    mockedGetMeetingTypeSlots.mockReturnValue(
      new Promise((resolve) => {
        resolveSlots = resolve
      }),
    )

    renderAt('/book')
    await user.click(await screen.findByRole('button', { name: 'Выбрать «Знакомство»' }))

    expect(screen.getByText('Загрузка календаря…')).toBeInTheDocument()
    expect(screen.queryByText('Часовой пояс: Europe/Moscow')).not.toBeInTheDocument()

    resolveSlots({
      status: 200,
      data: { data: buildCalendar({}) },
      headers: new Headers(),
    })

    expect(await screen.findByText('Часовой пояс: Europe/Moscow')).toBeInTheDocument()
    expect(screen.queryByText('Загрузка календаря…')).not.toBeInTheDocument()
  })

  it('показывает пустой список Слотов и пустые дни', async () => {
    const user = userEvent.setup()
    mockedGetMeetingTypeSlots.mockResolvedValue({
      status: 200,
      data: { data: buildCalendar({}) },
      headers: new Headers(),
    })

    renderAt('/book')
    await user.click(await screen.findByRole('button', { name: 'Выбрать «Знакомство»' }))

    expect(await screen.findByText('Нет свободных слотов на выбранные даты')).toBeInTheDocument()
    expect(screen.getAllByText('Нет свободных слотов')).toHaveLength(14)
    expect(screen.getByRole('list', { name: 'Дни календаря' }).children).toHaveLength(14)
  })

  it('показывает ошибку загрузки календаря и повторяет запрос по кнопке', async () => {
    const user = userEvent.setup()
    mockedGetMeetingTypeSlots
      .mockResolvedValueOnce({
        status: 404,
        data: {
          code: 'MEETING_TYPE_NOT_FOUND',
          message: 'Тип встречи не найден',
        },
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          data: buildCalendar({
            '2026-12-21': [{ start: '2026-12-21T06:00:00Z', end: '2026-12-21T06:30:00Z' }],
          }),
        },
        headers: new Headers(),
      })

    renderAt('/book')
    await user.click(await screen.findByRole('button', { name: 'Выбрать «Знакомство»' }))

    expect(await screen.findByText('Не удалось загрузить календарь')).toBeInTheDocument()
    expect(screen.getByText('Тип встречи не найден')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByText('09:00–09:30')).toBeInTheDocument()
    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(2)
    expect(mockedGetMeetingTypeSlots).toHaveBeenNthCalledWith(2, 'intro-call')
  })
})

describe('Создание Бронирования', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIntroCallMeetingType()
    mockedGetMeetingTypeSlots.mockResolvedValue({
      status: 200,
      data: {
        data: buildCalendar({
          '2026-12-21': [{ start: '2026-12-21T06:00:00Z', end: '2026-12-21T06:30:00Z' }],
        }),
      },
      headers: new Headers(),
    })
  })

  async function openBookingForm(user: ReturnType<typeof userEvent.setup>) {
    renderAt('/book')
    await user.click(await screen.findByRole('button', { name: 'Выбрать «Знакомство»' }))
    await user.click(await screen.findByRole('button', { name: '09:00–09:30' }))
  }

  it('отправляет форму через SDK, показывает состояние отправки, не дублирует запрос и подтверждает бронирование', async () => {
    const user = userEvent.setup()
    let resolveBooking: (value: Awaited<ReturnType<typeof createBooking>>) => void = () => {}
    mockedCreateBooking.mockReturnValue(
      new Promise((resolve) => {
        resolveBooking = resolve
      }),
    )

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(mockedCreateBooking).toHaveBeenCalledTimes(1)
    expect(mockedCreateBooking).toHaveBeenCalledWith({
      meetingTypeId: 'intro-call',
      start: '2026-12-21T06:00:00Z',
      guest: {
        name: 'Анна Петрова',
        email: 'anna.petrova@example.com',
      },
    })
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled()

    fireEvent.submit(screen.getByRole('form', { name: 'Бронирование слота' }))
    expect(mockedCreateBooking).toHaveBeenCalledTimes(1)

    resolveBooking({
      status: 201,
      data: {
        data: {
          id: '3f1c2b9a-6f4e-4a4e-9d2b-1c2d3e4f5a6b',
          meetingTypeId: 'intro-call',
          start: '2026-12-21T06:00:00Z',
          end: '2026-12-21T06:30:00Z',
          guest: {
            name: 'Анна Петрова',
            email: 'anna.petrova@example.com',
          },
          createdAt: '2026-12-20T09:00:05Z',
        },
      },
      headers: new Headers(),
    })

    expect(await screen.findByText('Бронирование успешно создано')).toBeInTheDocument()
    expect(screen.getByText(/Анна Петрова/)).toBeInTheDocument()
    expect(screen.getByText(/anna\.petrova@example\.com/)).toBeInTheDocument()
  })

  it('проверяет имя и email на фронтенде и не отправляет запрос при ошибках', async () => {
    const user = userEvent.setup()
    await openBookingForm(user)

    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(screen.getAllByText('Поле обязательно для заполнения')).toHaveLength(2)
    expect(mockedCreateBooking).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Имя'), '   ')
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(screen.getByText('Поле обязательно для заполнения')).toBeInTheDocument()
    expect(screen.getByText('Поле имеет неверный формат')).toBeInTheDocument()
    expect(mockedCreateBooking).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Имя'))
    await user.type(screen.getByLabelText('Имя'), 'н'.repeat(101))
    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), `${'a'.repeat(250)}@x.ru`)
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(screen.getByText('Длина поля должна быть не больше 100 символов')).toBeInTheDocument()
    expect(screen.getByText('Длина поля должна быть не больше 254 символов')).toBeInTheDocument()
    expect(mockedCreateBooking).not.toHaveBeenCalled()
  })

  it('показывает ошибки полей и общую ошибку из ответа API, сохраняя введённые данные', async () => {
    const user = userEvent.setup()
    mockedCreateBooking.mockResolvedValue({
      status: 422,
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте правильность заполнения полей',
        fields: {
          'guest.name': 'Поле имеет неверный формат',
        },
      },
      headers: new Headers(),
    })

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(await screen.findByText('Проверьте правильность заполнения полей')).toBeInTheDocument()
    expect(screen.getByText('Поле имеет неверный формат')).toBeInTheDocument()
    expect(screen.getByLabelText('Имя')).toHaveValue('Анна Петрова')
    expect(screen.getByLabelText('Email')).toHaveValue('anna.petrova@example.com')
  })

  it('показывает общую ошибку при сбое сети', async () => {
    const user = userEvent.setup()
    mockedCreateBooking.mockRejectedValue(new Error('network down'))

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(await screen.findByText('Не удалось выполнить запрос')).toBeInTheDocument()
  })

  it('при 409 SLOT_CONFLICT показывает диалог, сбрасывает Слот, сохраняет данные Гостя и обновляет календарь только после закрытия', async () => {
    const user = userEvent.setup()
    mockedGetMeetingTypeSlots
      .mockResolvedValueOnce({
        status: 200,
        data: {
          data: buildCalendar({
            '2026-12-21': [{ start: '2026-12-21T06:00:00Z', end: '2026-12-21T06:30:00Z' }],
          }),
        },
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          data: buildCalendar({
            '2026-12-21': [{ start: '2026-12-21T06:30:00Z', end: '2026-12-21T07:00:00Z' }],
          }),
        },
        headers: new Headers(),
      })
    mockedCreateBooking.mockResolvedValue({
      status: 409,
      data: {
        code: 'SLOT_CONFLICT',
        message: 'Выбранное время уже занято. Выберите другой свободный слот',
      },
      headers: new Headers(),
    })

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByText('Выбранное время уже занято. Выберите другой свободный слот'),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Понятно' })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Данные Гостя' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '09:00–09:30' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '09:00–09:30' })).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Понятно' }))

    await waitFor(() => {
      expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(2)
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(mockedGetMeetingTypeSlots).toHaveBeenNthCalledWith(2, 'intro-call')
    expect(await screen.findByRole('button', { name: '09:30–10:00' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '09:00–09:30' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '09:30–10:00' }))

    expect(screen.getByLabelText('Имя')).toHaveValue('Анна Петрова')
    expect(screen.getByLabelText('Email')).toHaveValue('anna.petrova@example.com')
  })

  it('при ошибке повторного запроса календаря после конфликта показывает ошибку и даёт повторить запрос', async () => {
    const user = userEvent.setup()
    mockedGetMeetingTypeSlots
      .mockResolvedValueOnce({
        status: 200,
        data: {
          data: buildCalendar({
            '2026-12-21': [{ start: '2026-12-21T06:00:00Z', end: '2026-12-21T06:30:00Z' }],
          }),
        },
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        status: 404,
        data: {
          code: 'MEETING_TYPE_NOT_FOUND',
          message: 'Тип встречи не найден',
        },
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          data: buildCalendar({
            '2026-12-21': [{ start: '2026-12-21T06:30:00Z', end: '2026-12-21T07:00:00Z' }],
          }),
        },
        headers: new Headers(),
      })
    mockedCreateBooking.mockResolvedValue({
      status: 409,
      data: {
        code: 'SLOT_CONFLICT',
        message: 'Выбранное время уже занято. Выберите другой свободный слот',
      },
      headers: new Headers(),
    })

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Понятно' }))

    expect(await screen.findByText('Не удалось загрузить календарь')).toBeInTheDocument()
    expect(screen.getByText('Тип встречи не найден')).toBeInTheDocument()
    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByRole('button', { name: '09:30–10:00' })).toBeInTheDocument()
    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(3)
  })

  it('ориентируется на машинный код SLOT_CONFLICT, а не на текст сообщения', async () => {
    const user = userEvent.setup()
    mockedCreateBooking.mockResolvedValue({
      status: 409,
      data: {
        code: 'SLOT_CONFLICT',
        message: 'Другое сообщение сервера о конфликте',
      },
      headers: new Headers(),
    })

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Другое сообщение сервера о конфликте')).toBeInTheDocument()
    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(1)
  })

  it('не открывает диалог конфликта для ошибки с другим кодом, даже если текст совпадает', async () => {
    const user = userEvent.setup()
    mockedCreateBooking.mockResolvedValue({
      status: 409,
      data: {
        code: 'MEETING_TYPE_ALREADY_EXISTS',
        message: 'Выбранное время уже занято. Выберите другой свободный слот',
      },
      headers: new Headers(),
    })

    await openBookingForm(user)
    await user.type(screen.getByLabelText('Имя'), 'Анна Петрова')
    await user.type(screen.getByLabelText('Email'), 'anna.petrova@example.com')
    await user.click(screen.getByRole('button', { name: 'Забронировать' }))

    expect(
      await screen.findByText('Выбранное время уже занято. Выберите другой свободный слот'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Данные Гостя' })).toBeInTheDocument()
    expect(mockedGetMeetingTypeSlots).toHaveBeenCalledTimes(1)
  })
})

describe('Интерфейс Владельца', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListMeetingTypes.mockResolvedValue({
      status: 200,
      data: { data: [] },
      headers: new Headers(),
    })
    mockedListUpcomingBookings.mockResolvedValue({
      status: 200,
      data: { data: [] },
      headers: new Headers(),
    })
  })

  async function fillForm(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Идентификатор'), 'intro-call')
    await user.type(screen.getByLabelText('Название'), '  Знакомство  ')
    await user.type(screen.getByLabelText('Описание'), '  Короткий звонок для знакомства  ')
    await user.type(screen.getByLabelText('Длительность, минут'), '30')
  }

  it('создаёт Тип встречи через сгенерированный SDK и показывает успех', async () => {
    const user = userEvent.setup()
    mockedCreateMeetingType.mockResolvedValue({
      status: 201,
      data: {
        data: {
          id: 'intro-call',
          name: 'Знакомство',
          description: 'Короткий звонок для знакомства',
          durationMinutes: 30,
        },
      },
      headers: new Headers(),
    })

    renderAt('/owner')
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    await waitFor(() => {
      expect(mockedCreateMeetingType).toHaveBeenCalledTimes(1)
    })
    expect(mockedCreateMeetingType).toHaveBeenCalledWith({
      id: 'intro-call',
      name: '  Знакомство  ',
      description: '  Короткий звонок для знакомства  ',
      durationMinutes: 30,
    })
    expect(await screen.findByText('Тип встречи «Знакомство» создан')).toBeInTheDocument()
  })

  it('показывает ошибки валидации по полям из ответа API', async () => {
    const user = userEvent.setup()
    mockedCreateMeetingType.mockResolvedValue({
      status: 422,
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте правильность заполнения полей',
        fields: {
          id: 'Поле имеет неверный формат',
          durationMinutes: 'Значение должно быть не меньше 1',
        },
      },
      headers: new Headers(),
    })

    renderAt('/owner')
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    expect(await screen.findByText('Проверьте правильность заполнения полей')).toBeInTheDocument()
    expect(screen.getByText('Поле имеет неверный формат')).toBeInTheDocument()
    expect(screen.getByText('Значение должно быть не меньше 1')).toBeInTheDocument()
  })

  it('показывает конфликт id из ответа 409', async () => {
    const user = userEvent.setup()
    mockedCreateMeetingType.mockResolvedValue({
      status: 409,
      data: {
        code: 'MEETING_TYPE_ALREADY_EXISTS',
        message: 'Тип встречи с таким id уже существует',
      },
      headers: new Headers(),
    })

    renderAt('/owner')
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    expect(await screen.findByText('Тип встречи с таким id уже существует')).toBeInTheDocument()
  })
})
