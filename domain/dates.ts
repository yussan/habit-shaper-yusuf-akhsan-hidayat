/** Pure calendar-date helpers. Dates represent YYYY-MM-DD at UTC midnight. */

export function toDateKey(date: Date): string {
  const year = date.getUTCFullYear().toString().padStart(4, '0')
  const month = (date.getUTCMonth() + 1).toString().padStart(2, '0')
  const day = date.getUTCDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime())
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

/** ISO weekday: 1 = Monday, 7 = Sunday. */
export function isoWeekday(date: Date): number {
  const jsDay = date.getUTCDay()
  return jsDay === 0 ? 7 : jsDay
}

export function startOfIsoWeek(date: Date): Date {
  return addDays(date, -(isoWeekday(date) - 1))
}

export function todayInTimezone(timezone: string, now = new Date()): Date {
  let key: string | undefined

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now)

    const year = parts.find((part) => part.type === 'year')?.value
    const month = parts.find((part) => part.type === 'month')?.value
    const day = parts.find((part) => part.type === 'day')?.value

    if (year && month && day) key = `${year}-${month}-${day}`
  } catch {
    key = undefined
  }

  return fromDateKey(key ?? toDateKey(now))
}