import { useState, useMemo } from 'react'
import { TASKS, MEETS, getReviewTasks, buildCalendarEvents } from './data'
import type { CalendarEvent, Meet } from './types'
import {
  addDays, addMonths, buildMonthGrid, endOfMonth, endOfWeek,
  eventsForDay, formatDayNum, formatDayShort, formatMonthYear,
  formatTime, formatWeekRange, isSameDay, startOfMonth, startOfWeek,
} from './calendarUtils'

const C = {
  stoneMid:   '#2A2218',
  stone:      '#1E1810',
  feedBg:     '#1A1510',
  parchment:  '#F4E8C1',
  gold:       '#D3A625',
  goldBright: '#EFC040',
  goldFaint:  'rgba(211,166,37,0.12)',
  goldMid:    'rgba(211,166,37,0.22)',
  textMuted:  '#9A8870',
  textDim:    '#6B5D48',
  border:     '#3D3428',
  borderGold: 'rgba(211,166,37,0.25)',
  green:      '#2D6A4F',
  greenFaint: 'rgba(45,106,79,0.2)',
  amberFaint: 'rgba(200,134,10,0.2)',
  amber:      '#C8860A',
}

const SERIF: React.CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif" }

type CalView = 'month' | 'week'

function eventStyle(kind: CalendarEvent['kind'], done?: boolean): { bg: string; color: string; border: string } {
  if (kind === 'task') {
    return done
      ? { bg: 'rgba(255,255,255,0.04)', color: C.textDim, border: C.border }
      : { bg: C.amberFaint, color: C.amber, border: 'rgba(200,134,10,0.35)' }
  }
  return { bg: C.greenFaint, color: '#4ADE80', border: 'rgba(45,106,79,0.4)' }
}

function EventChip({ ev, compact }: { ev: CalendarEvent; compact?: boolean }) {
  const s = eventStyle(ev.kind, ev.done)
  const label = ev.allDay ? ev.title : `${formatTime(ev.start)} · ${ev.title}`
  return (
    <div title={ev.title} style={{
      fontSize: compact ? 10 : 11,
      padding: compact ? '2px 5px' : '3px 7px',
      borderRadius: 4,
      marginBottom: 3,
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.border}`,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      textDecoration: ev.done ? 'line-through' : 'none',
      opacity: ev.done ? 0.65 : 1,
    }}>
      {label}
    </div>
  )
}

function ScheduleMeetModal({ open, onClose, onSchedule }: {
  open: boolean
  onClose: () => void
  onSchedule: (meet: Meet) => void
}) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [time, setTime] = useState('10:00')
  const [duration, setDuration] = useState(30)

  if (!open) return null

  const handleClose = () => {
    setTitle('')
    onClose()
  }

  const handleSchedule = () => {
    if (!title.trim()) return
    const start = new Date(`${date}T${time}`)
    const end = new Date(start.getTime() + duration * 60_000)
    onSchedule({
      id: `meet-${Date.now()}`,
      title: title.trim(),
      start: start.toISOString(),
      end: end.toISOString(),
    })
    setTitle('')
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={handleClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(10, 8, 6, 0.72)', padding: 24,
      }}
    >
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 400, borderRadius: 10, padding: '22px 24px',
        border: `1px solid ${C.borderGold}`,
        background: `linear-gradient(180deg, ${C.stoneMid} 0%, ${C.stone} 100%)`,
        boxShadow: '0 24px 48px rgba(0,0,0,0.45)',
      }}>
        <div style={{ ...SERIF, fontWeight: 700, fontSize: 16, color: C.parchment, marginBottom: 16 }}>
          Schedule a meet
        </div>
        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.textMuted, marginBottom: 6 }}>
          Title
        </label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Pair session"
          autoFocus
          style={{
            width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 13, marginBottom: 12,
            background: C.stone, color: C.parchment, border: `1px solid ${C.border}`,
          }}
        />
        <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.textMuted, marginBottom: 6 }}>
              Date
            </label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{
              width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 12,
              background: C.stone, color: C.parchment, border: `1px solid ${C.border}`,
            }} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.textMuted, marginBottom: 6 }}>
              Time
            </label>
            <input type="time" value={time} onChange={e => setTime(e.target.value)} style={{
              width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 12,
              background: C.stone, color: C.parchment, border: `1px solid ${C.border}`,
            }} />
          </div>
        </div>
        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: C.textMuted, marginBottom: 6 }}>
          Duration (minutes)
        </label>
        <select value={duration} onChange={e => setDuration(Number(e.target.value))} style={{
          width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 12, marginBottom: 18,
          background: C.stone, color: C.parchment, border: `1px solid ${C.border}`,
        }}>
          {[15, 30, 45, 60, 90].map(m => (
            <option key={m} value={m}>{m} min</option>
          ))}
        </select>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={handleClose} style={{
            padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 12,
            border: `1px solid ${C.border}`, background: 'transparent', color: C.textMuted,
          }}>Cancel</button>
          <button type="button" onClick={handleSchedule} style={{
            padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600,
            border: `1px solid ${C.borderGold}`, background: C.goldFaint, color: C.goldBright,
            opacity: title.trim() ? 1 : 0.5,
          }}>Schedule</button>
        </div>
      </div>
    </div>
  )
}

export function CalendarView({
  meets,
  onAddMeet,
  taskDone,
}: {
  meets: Meet[]
  onAddMeet: (meet: Meet) => void
  taskDone: Record<string, boolean>
}) {
  const [view, setView] = useState<CalView>('month')
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()))
  const [meetModalOpen, setMeetModalOpen] = useState(false)

  const allTasks = useMemo(() => [...TASKS, ...getReviewTasks()], [])
  const allMeets = useMemo(() => [...MEETS, ...meets], [meets])

  const events = useMemo(
    () => buildCalendarEvents(allTasks, taskDone, allMeets),
    [allTasks, taskDone, allMeets],
  )

  const goToday = () => setCursor(view === 'month' ? startOfMonth(new Date()) : startOfWeek(new Date()))
  const goPrev = () => setCursor(v => view === 'month'
    ? startOfMonth(addMonths(v, -1))
    : addDays(startOfWeek(v), -7))
  const goNext = () => setCursor(v => view === 'month'
    ? startOfMonth(addMonths(v, 1))
    : addDays(startOfWeek(v), 7))

  const today = new Date()
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthGrid = buildMonthGrid(cursor.getFullYear(), cursor.getMonth())
  const weekStart = startOfWeek(cursor)
  const weekDaysArr = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const headerLabel = view === 'month' ? formatMonthYear(cursor) : formatWeekRange(weekStart)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: C.feedBg }}>
      <div style={{
        height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${C.border}`, flexShrink: 0,
        background: `linear-gradient(180deg, ${C.stoneMid} 0%, ${C.feedBg} 100%)`,
      }}>
        <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: C.parchment }}>Calendar</span>
        <div style={{ width: 1, height: 14, background: C.border }} />
        <button type="button" onClick={goPrev} style={navArrowStyle}>‹</button>
        <button type="button" onClick={goToday} style={{
          padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600,
          border: `1px solid ${C.border}`, background: 'transparent', color: C.textMuted,
        }}>Today</button>
        <button type="button" onClick={goNext} style={navArrowStyle}>›</button>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.parchment, minWidth: 140 }}>{headerLabel}</span>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 4, marginRight: 8 }}>
          {(['month', 'week'] as CalView[]).map(v => (
            <button key={v} type="button" onClick={() => setView(v)} style={{
              padding: '5px 12px', borderRadius: 16, cursor: 'pointer', fontSize: 11, fontWeight: 600,
              border: `1px solid ${view === v ? C.gold : C.border}`,
              background: view === v ? C.goldMid : 'transparent',
              color: view === v ? C.goldBright : C.textMuted,
              textTransform: 'capitalize',
            }}>{v}</button>
          ))}
        </div>
        <button type="button" onClick={() => setMeetModalOpen(true)} style={{
          padding: '5px 14px', borderRadius: 16, cursor: 'pointer', fontSize: 11, fontWeight: 600,
          border: `1px solid ${C.border}`, background: C.greenFaint, color: '#4ADE80',
        }}>+ Meet</button>
      </div>

      <div style={{
        display: 'flex', gap: 14, padding: '8px 20px', borderBottom: `1px solid ${C.border}`,
        fontSize: 10, color: C.textMuted,
      }}>
        <span><span style={{ color: C.amber }}>●</span> Tasks</span>
        <span><span style={{ color: '#4ADE80' }}>●</span> Meets</span>
      </div>

      <div className="scroll-feed" style={{ flex: 1, padding: view === 'month' ? '12px 16px' : '12px 20px' }}>
        {view === 'month' ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
              {weekDays.map(d => (
                <div key={d} style={{
                  textAlign: 'center', fontSize: 10, fontWeight: 700,
                  letterSpacing: '0.08em', color: C.textDim, padding: '4px 0',
                }}>{d.toUpperCase()}</div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {monthGrid.map((week, wi) => (
                <div key={wi} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                  {week.map(day => {
                    const inMonth = day.getMonth() === cursor.getMonth()
                    const isToday = isSameDay(day, today)
                    const dayEvents = eventsForDay(events, day)
                    const visible = dayEvents.slice(0, 3)
                    const extra = dayEvents.length - visible.length
                    return (
                      <div key={day.toISOString()} style={{
                        minHeight: 88, padding: '6px 6px 4px', borderRadius: 6,
                        border: `1px solid ${isToday ? C.gold : C.border}`,
                        background: isToday ? C.goldFaint : inMonth ? C.stone : 'rgba(0,0,0,0.2)',
                        opacity: inMonth ? 1 : 0.45,
                      }}>
                        <div style={{
                          fontSize: 12, fontWeight: isToday ? 700 : 500,
                          color: isToday ? C.goldBright : inMonth ? C.parchment : C.textDim,
                          marginBottom: 4,
                        }}>{formatDayNum(day)}</div>
                        {visible.map(ev => <EventChip key={ev.id} ev={ev} compact />)}
                        {extra > 0 && (
                          <div style={{ fontSize: 10, color: C.textDim }}>+{extra} more</div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, minHeight: '100%' }}>
            {weekDaysArr.map(day => {
              const isToday = isSameDay(day, today)
              const dayEvents = eventsForDay(events, day)
              return (
                <div key={day.toISOString()} style={{
                  display: 'flex', flexDirection: 'column', minHeight: 320,
                  borderRadius: 8, border: `1px solid ${isToday ? C.gold : C.border}`,
                  background: isToday ? C.goldFaint : C.stone,
                  overflow: 'hidden',
                }}>
                  <div style={{
                    padding: '10px 10px 8px', borderBottom: `1px solid ${C.border}`,
                    background: isToday ? C.goldMid : 'rgba(0,0,0,0.15)',
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, letterSpacing: '0.06em' }}>
                      {formatDayShort(day).toUpperCase()}
                    </div>
                    <div style={{
                      fontSize: 20, fontWeight: 700, color: isToday ? C.goldBright : C.parchment,
                      ...SERIF,
                    }}>{formatDayNum(day)}</div>
                  </div>
                  <div style={{ flex: 1, padding: '8px 8px', overflowY: 'auto' }}>
                    {dayEvents.length === 0 ? (
                      <div style={{ fontSize: 11, color: C.textDim, fontStyle: 'italic', padding: '8px 4px' }}>
                        Nothing scheduled
                      </div>
                    ) : (
                      dayEvents.map(ev => <EventChip key={ev.id} ev={ev} />)
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ScheduleMeetModal
        open={meetModalOpen}
        onClose={() => setMeetModalOpen(false)}
        onSchedule={onAddMeet}
      />
    </div>
  )
}

const navArrowStyle: React.CSSProperties = {
  width: 28, height: 28, borderRadius: 6, cursor: 'pointer', fontSize: 18, lineHeight: 1,
  border: `1px solid ${C.border}`, background: 'transparent', color: C.textMuted,
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
}
