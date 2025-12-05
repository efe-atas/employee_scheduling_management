/**
 * Get the Monday of the week for a given date
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Adjust when day is Sunday
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Format a date as YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

/**
 * Get an array of dates for the week starting from the given Monday
 */
export function getWeekDates(weekStart: Date): Date[] {
  const dates: Date[] = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + i)
    dates.push(date)
  }
  return dates
}

/**
 * Day names in Turkish
 */
export const DAY_NAMES = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar'
]

/**
 * Short day names in Turkish
 */
export const SHORT_DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

/**
 * Month names in Turkish
 */
export const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık'
]

/**
 * Format a date in Turkish locale
 */
export function formatDateTurkish(date: Date): string {
  const day = date.getDate()
  const month = MONTH_NAMES[date.getMonth()]
  const year = date.getFullYear()
  return `${day} ${month} ${year}`
}

/**
 * Format week range in Turkish
 */
export function formatWeekRange(weekStart: Date): string {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  
  const startDay = weekStart.getDate()
  const endDay = weekEnd.getDate()
  const startMonth = MONTH_NAMES[weekStart.getMonth()]
  const endMonth = MONTH_NAMES[weekEnd.getMonth()]
  const year = weekStart.getFullYear()
  
  if (weekStart.getMonth() === weekEnd.getMonth()) {
    return `${startDay} - ${endDay} ${startMonth} ${year}`
  }
  return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`
}

/**
 * Navigate to previous week
 */
export function getPreviousWeek(weekStart: Date): Date {
  const prev = new Date(weekStart)
  prev.setDate(weekStart.getDate() - 7)
  return prev
}

/**
 * Navigate to next week
 */
export function getNextWeek(weekStart: Date): Date {
  const next = new Date(weekStart)
  next.setDate(weekStart.getDate() + 7)
  return next
}

/**
 * Check if a time range overlaps with another
 */
export function timeRangesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && end1 > start2
}

/**
 * Generate time options for select inputs (every 30 minutes)
 */
export function generateTimeOptions(): string[] {
  const options: string[] = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const h = hour.toString().padStart(2, '0')
      const m = minute.toString().padStart(2, '0')
      options.push(`${h}:${m}`)
    }
  }
  return options
}

/**
 * Format time for display (e.g., "09:00" -> "09:00")
 */
export function formatTime(time: string): string {
  return time.slice(0, 5)
}

