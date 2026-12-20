import { expect, test } from '@playwright/test'

test('Гость выбирает Слот, вводит имя и email и видит подтверждение Бронирования', async ({
  browser,
  page,
}) => {
  await page.goto('/owner')

  await page.getByLabel('Идентификатор').fill('consultation')
  await page.getByLabel('Название').fill('Консультация')
  await page.getByLabel('Описание').fill('Разбор вопросов по проекту')
  await page.getByLabel('Длительность, минут').fill('60')
  await page.getByRole('button', { name: 'Создать Тип встречи' }).click()
  await expect(page.getByText('Тип встречи «Консультация» создан')).toBeVisible()

  const guestPage = await browser.newPage()
  await guestPage.goto('/book')

  await guestPage.getByRole('button', { name: 'Выбрать «Консультация»' }).click()

  const firstSlot = guestPage
    .getByRole('list', { name: /^Слоты на / })
    .first()
    .getByRole('button')
    .first()
  await expect(firstSlot).toBeVisible()
  await firstSlot.click()

  await expect(guestPage.getByRole('heading', { level: 2, name: 'Данные Гостя' })).toBeVisible()
  await guestPage.getByLabel('Имя').fill('  Анна Петрова  ')
  await guestPage.getByLabel('Email').fill('  anna.petrova@example.com  ')
  await guestPage.getByRole('button', { name: 'Забронировать' }).click()

  await expect(guestPage.getByText('Бронирование успешно создано')).toBeVisible()
  await expect(guestPage.getByText(/Анна Петрова/)).toBeVisible()
  await expect(guestPage.getByText(/anna\.petrova@example\.com/)).toBeVisible()

  await guestPage.close()
})
