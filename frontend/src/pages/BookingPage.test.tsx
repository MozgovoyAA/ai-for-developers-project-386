import { MantineProvider } from '@mantine/core'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AppRoutes from '../AppRoutes'
import { createMeetingType, listMeetingTypes } from '../generated/api'

vi.mock('../generated/api', () => ({
  createMeetingType: vi.fn(),
  listMeetingTypes: vi.fn(),
}))

const mockedCreateMeetingType = vi.mocked(createMeetingType)
const mockedListMeetingTypes = vi.mocked(listMeetingTypes)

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

describe('Интерфейс Владельца', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListMeetingTypes.mockResolvedValue({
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
