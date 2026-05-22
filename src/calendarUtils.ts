export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function addMonths(d: Date, n: number): Date {
  const x = new Date(d)
  x.setMonth(x.getMonth() + n)
  return x
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999)
}

export function startOfWeek(d: Date): Date {
  const x = startOfDay(d)
  x.setDate(x.getDate() - x.getDay())
  return x
}

export function endOfWeek(d: Date): Date {
  const x = startOfWeek(d)
  x.setDate(x.getDate() + 6)
  x.setHours(23, 59, 59, 999)
  return x
}

/** Build month grid as rows of 7 days (Sun–Sat), including padding days */
export function buildMonthGrid(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1)
  const gridStart = startOfWeek(first)
  const weeks: Date[][] = []
  let cursor = new Date(gridStart)

  for (let w = 0; w < 6; w++) {
    const week: Date[] = []
    for (let d = 0; d < 7; d++) {
      week.push(new Date(cursor))
      cursor = addDays(cursor, 1)
    }
    weeks.push(week)
    if (w >= 4 && cursor.getMonth() !== month && week[6].getMonth() !== month) break
  }
  return weeks
}

export function formatMonthYear(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function formatWeekRange(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6)
  const sameMonth = weekStart.getMonth() === weekEnd.getMonth()
  const startFmt = weekStart.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  })
  const endFmt = weekEnd.toLocaleDateString('en-US', {
    month: sameMonth ? undefined : 'short',
    day: 'numeric',
    year: weekStart.getFullYear() !== weekEnd.getFullYear() ? 'numeric' : undefined,
  })
  return `${startFmt} – ${endFmt}`
}

export function formatDayShort(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'short' })
}

export function formatDayNum(d: Date): string {
  return String(d.getDate())
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function eventsForDay<T extends { start: Date; end: Date; allDay: boolean }>(
  events: T[],
  day: Date,
): T[] {
  const dayStart = startOfDay(day)
  const dayEnd = new Date(dayStart)
  dayEnd.setHours(23, 59, 59, 999)
  return events.filter(ev => ev.start <= dayEnd && ev.end >= dayStart)
}
