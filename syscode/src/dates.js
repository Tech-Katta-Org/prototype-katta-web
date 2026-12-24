// Why strings: a day on the calendar has no time of day or zone once written down
const two = (n) => String(n).padStart(2, '0')

// Why local getters: midnight is the visitor's midnight, not London's
export const localDate = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

// Why days since 1970 in UTC: counting on the written date is never off by an hour when clocks change
export const dayNumber = (day) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

// Why: the day before, or any other distance, across months and years
export const shiftDay = (day, by) => new Date((dayNumber(day) + by) * 86_400_000).toISOString().slice(0, 10)
