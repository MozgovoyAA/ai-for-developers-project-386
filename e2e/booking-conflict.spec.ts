import { expect, test, type Page } from '@playwright/test'

const meetingTypeId = 'conflict-call'
const meetingTypeName = 'Конфликтная встреча'

function lastDaySlots(page: Page) {
  return page.getByRole('list', { name: /^Слоты на / }).last()
}

test('конфликт Бронирования: второй контекст получает 409 SLOT_CONFLICT и обновляет календарь только после закрытия диалога', async ({
  browser,
  page,
}) => {
  await page.goto('/owner')

  await page.getByLabel('Идентификатор').fill(meetingTypeId)
  await page.getByLabel('Название').fill(meetingTypeName)
  await page.getByLabel('Описание').fill('Встреча для проверки конфликта')
  await page.getByLabel('Длительность, минут').fill('60')
  await page.getByRole('button', { name: 'Создать Тип встречи' }).click()
  await expect(page.getByText(`Тип встречи «${meetingTypeName}» создан`)).toBeVisible()

  const baseURL = test.info().project.use.baseURL
  const firstContext = await browser.newContext({ baseURL })
  const secondContext = await browser.newContext({ baseURL })
  const firstPage = await firstContext.newPage()
  const secondPage = await secondContext.newPage()

  try {
    const calendarRequests: string[] = []
    secondPage.on('request', (request) => {
      if (
        request.method() === 'GET' &&
        request.url().includes(`/api/meeting-types/${meetingTypeId}/slots`)
      ) {
        calendarRequests.push(request.url())
      }
    })

    await firstPage.goto('/book')
    await secondPage.goto('/book')
    await firstPage.getByRole('button', { name: `Выбрать «${meetingTypeName}»` }).click()
    await secondPage.getByRole('button', { name: `Выбрать «${meetingTypeName}»` }).click()

    await expect(firstPage.getByText('Часовой пояс: Europe/Moscow')).toBeVisible()
    await expect(secondPage.getByText('Часовой пояс: Europe/Moscow')).toBeVisible()
    expect(calendarRequests).toHaveLength(1)

    const secondDayList = lastDaySlots(secondPage)
    const secondSlot = secondDayList.getByRole('button').first()
    const slotLabel = (await secondSlot.innerText()).trim()
    const dayListLabel = await secondDayList.getAttribute('aria-label')
    expect(dayListLabel).toBeTruthy()

    await lastDaySlots(firstPage).getByRole('button', { name: slotLabel }).click()
    await firstPage.getByLabel('Имя').fill('Иван Иванов')
    await firstPage.getByLabel('Email').fill('ivan.ivanov@example.com')
    await firstPage.getByRole('button', { name: 'Забронировать' }).click()
    await expect(firstPage.getByText('Бронирование успешно создано')).toBeVisible()

    await secondPage
      .getByRole('list', { name: dayListLabel! })
      .getByRole('button', { name: slotLabel })
      .click()
    await expect(secondPage.getByRole('heading', { level: 2, name: 'Данные Гостя' })).toBeVisible()
    await secondPage.getByLabel('Имя').fill('  Анна Петрова  ')
    await secondPage.getByLabel('Email').fill('  anna.petrova@example.com  ')
    await secondPage.getByRole('button', { name: 'Забронировать' }).click()

    const dialog = secondPage.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByText('Выбранное время уже занято. Выберите другой свободный слот'),
    ).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Понятно' })).toBeVisible()

    await expect(
      secondPage.getByRole('heading', { level: 2, name: 'Данные Гостя' }),
    ).not.toBeVisible()
    await expect(
      secondPage
        .getByRole('list', { name: dayListLabel! })
        .getByRole('button', { name: slotLabel }),
    ).toHaveAttribute('aria-pressed', 'false')

    expect(calendarRequests).toHaveLength(1)
    // Негативная проверка сети: даём фронтенду шанс отправить запрос, пока диалог открыт.
    await secondPage.waitForTimeout(200)
    expect(calendarRequests).toHaveLength(1)

    await dialog.getByRole('button', { name: 'Понятно' }).click()

    await expect.poll(() => calendarRequests.length).toBe(2)
    await expect(dialog).toBeHidden()
    await expect(
      secondPage
        .getByRole('list', { name: dayListLabel! })
        .getByRole('button', { name: slotLabel }),
    ).toHaveCount(0)

    await secondPage.getByRole('list', { name: dayListLabel! }).getByRole('button').first().click()
    await expect(secondPage.getByRole('heading', { level: 2, name: 'Данные Гостя' })).toBeVisible()
    await expect(secondPage.getByLabel('Имя')).toHaveValue('  Анна Петрова  ')
    await expect(secondPage.getByLabel('Email')).toHaveValue('  anna.petrova@example.com  ')
  } finally {
    await firstContext.close()
    await secondContext.close()
  }
})
