import { useState, useEffect, CSSProperties } from 'react'
import {
  COHORT, CURRENT_CIRCUIT, CIRCUITS, MESSAGES, INBOX_MESSAGES,
  TASKS, CAL_EVENTS, INBOX_SOURCES, RECENT_ACTIVITY,
  LAP_SUBMISSION, DEBRIEF_REQUEST, getDriver, buildCalendarGrid,
} from './data'
import type { Driver, PillTone, ChannelId } from './types'

// ── Design tokens ──────────────────────────────────────────────────────
const C = {
  navBg:       '#0C0C0C',
  sidebarBg:   '#141414',
  feedBg:      '#FFFFFF',
  panelBg:     '#F7F7F7',
  cardBg:      '#FFFFFF',
  heroBg:      '#0A0A0A',
  red:         '#E10600',
  redFaint:    'rgba(225,6,0,0.07)',
  redMid:      'rgba(225,6,0,0.14)',
  dPrimary:    '#F0F0F0',
  dSecondary:  '#8A8A8A',
  dTertiary:   '#424242',
  lPrimary:    '#111111',
  lSecondary:  '#555555',
  lTertiary:   '#999999',
  darkBorder:  '#202020',
  lightBorder: '#E6E6E6',
  green:       '#22C55E',
  amber:       '#F59E0B',
}

const MONO: CSSProperties = {
  fontFamily: "'SF Mono','Fira Code',Menlo,Monaco,'Courier New',monospace",
}

// ── Countdown hook — reads deadline from data ─────────────────────────
function useCountdown(target: Date) {
  const calc = () => {
    const diff = target.getTime() - Date.now()
    if (diff <= 0) return '00:00:00'
    const h = Math.floor(diff / 3600000)
    const m = Math.floor((diff % 3600000) / 60000)
    const s = Math.floor((diff % 60000) / 1000)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  const [t, setT] = useState(calc)
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000)
    return () => clearInterval(id)
  }, [])
  return t
}

// ── Primitives ─────────────────────────────────────────────────────────

function Svg({ size = 16, children }: { size?: number; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      style={{ display: 'block', flexShrink: 0 }}>
      {children}
    </svg>
  )
}

// Avatar looks up the driver's color from COHORT — no hardcoded map needed.
function Avatar({ id, size = 32 }: { id: string; size?: number }) {
  const color = getDriver(id)?.color ?? C.red
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.round(size * 0.37), fontWeight: 700,
      flexShrink: 0, userSelect: 'none',
    }}>{id}</div>
  )
}

function Pill({ children, tone = 'neutral', sm }: {
  children: React.ReactNode; tone?: PillTone; sm?: boolean
}) {
  const bg  = { neutral: 'rgba(0,0,0,0.06)', success: 'rgba(34,197,94,0.1)',   info: 'rgba(59,130,246,0.1)',  warning: 'rgba(245,158,11,0.1)', red: C.redFaint }
  const col = { neutral: C.lSecondary,       success: '#16A34A',               info: '#2563EB',               warning: '#B45309',             red: C.red }
  const bdr = { neutral: 'rgba(0,0,0,0.1)',  success: 'rgba(34,197,94,0.3)',  info: 'rgba(59,130,246,0.25)', warning: 'rgba(245,158,11,0.3)', red: 'rgba(225,6,0,0.2)' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: sm ? '1px 6px' : '2px 9px', borderRadius: 12,
      fontSize: sm ? 10 : 11, fontWeight: 500,
      background: bg[tone], color: col[tone], border: `1px solid ${bdr[tone]}`,
      whiteSpace: 'nowrap',
    }}>{children}</span>
  )
}

function AiBadge() {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '1px 5px',
      borderRadius: 3, fontSize: 9, fontWeight: 700, letterSpacing: '0.05em',
      background: C.red, color: '#fff',
    }}>AI</span>
  )
}

function UnreadBadge({ n }: { n: number }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      minWidth: 17, height: 15, padding: '0 4px', borderRadius: 3,
      background: C.red, color: '#fff', fontSize: 9, fontWeight: 700,
    }}>{n}</span>
  )
}

type BtnVariant = 'primary' | 'secondary' | 'ghost'
function Btn({ children, variant = 'secondary', onClick, sm, style }: {
  children: React.ReactNode; variant?: BtnVariant
  onClick?: () => void; sm?: boolean; style?: CSSProperties
}) {
  return (
    <button className="action-btn" onClick={onClick} style={{
      padding: sm ? '3px 10px' : '5px 13px', borderRadius: 5,
      fontSize: sm ? 11 : 12, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
      border: variant === 'primary' ? 'none' : variant === 'ghost' ? `1px solid ${C.lightBorder}` : `1px solid rgba(0,0,0,0.12)`,
      background: variant === 'primary' ? C.red : variant === 'ghost' ? 'transparent' : 'rgba(0,0,0,0.05)',
      color: variant === 'primary' ? '#fff' : variant === 'ghost' ? C.lTertiary : C.lPrimary,
      ...style,
    }}>{children}</button>
  )
}

// ── Left Nav ────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { id: 'chat',      title: 'Garage Feed',
    icon: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></> },
  { id: 'inbox',     title: 'Inbox', badge: true,
    icon: <><rect x="2" y="4" width="20" height="16" rx="2" /><polyline points="22,6 12,13 2,6" /></> },
  { id: 'calendar',  title: 'Race Calendar',
    icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></> },
  { id: 'tasks',     title: 'Pit Crew Checklist',
    icon: <><polyline points="9,11 12,14 22,4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></> },
  { id: 'standings', title: 'Driver Standings',
    icon: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></> },
]

const currentUser = COHORT.find(d => d.isCurrentUser)!

function LeftNav({ active, setActive }: { active: string; setActive: (id: string) => void }) {
  return (
    <nav style={{
      width: 54, background: C.navBg,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '14px 0 12px', flexShrink: 0,
      borderRight: `1px solid ${C.darkBorder}`,
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 7, background: C.red,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: 900, fontSize: 22, marginBottom: 18,
        userSelect: 'none', fontFamily: 'Georgia, serif', letterSpacing: '-2px', flexShrink: 0,
      }}>P</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(item => (
          <div key={item.id} style={{ position: 'relative' }}>
            <button title={item.title} className="nav-btn" onClick={() => setActive(item.id)} style={{
              width: 40, height: 40, borderRadius: 8, border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: active === item.id ? C.redMid : 'transparent',
              color: active === item.id ? C.red : C.dTertiary,
            }}>
              <Svg size={17}>{item.icon}</Svg>
            </button>
            {item.badge && (
              <div style={{ position: 'absolute', top: 5, right: 5, width: 6, height: 6, borderRadius: '50%', background: C.red }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />
      <button title="Settings" className="nav-btn" style={{
        width: 40, height: 40, borderRadius: 8, border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'transparent', color: C.dTertiary, marginBottom: 10,
      }}>
        <Svg size={15}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </Svg>
      </button>
      <Avatar id={currentUser.id} size={32} />
    </nav>
  )
}

// ── Sidebar ─────────────────────────────────────────────────────────────
// All data (channels, circuits, inbox) comes from data.ts.

type Channel = ChannelId

const CHANNELS: { id: Channel; badge?: number }[] = [
  { id: 'general' },
  { id: 'laps' },
  { id: 'pit-lane', badge: COHORT.filter(d => d.prOpen).length },
  { id: 'help' },
]

function SidebarLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      padding: '0 10px 5px', fontSize: 9, fontWeight: 700,
      letterSpacing: '0.11em', color: C.dTertiary,
      display: 'flex', alignItems: 'center', gap: 7,
    }}>
      <div style={{ width: 12, height: 1, background: C.dTertiary, opacity: 0.4 }} />
      {children}
    </div>
  )
}

function Sidebar({ active, setActive, activeInbox, setActiveInbox }: {
  active: Channel; setActive: (ch: Channel) => void
  activeInbox: string | null; setActiveInbox: (id: string | null) => void
}) {
  return (
    <div style={{
      width: 224, background: C.sidebarBg, flexShrink: 0,
      display: 'flex', flexDirection: 'column',
      borderRight: `1px solid ${C.darkBorder}`,
    }}>
      <div style={{ padding: '16px 14px 12px', borderBottom: `1px solid ${C.darkBorder}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: C.green, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 14, color: C.dPrimary, letterSpacing: '-0.3px' }}>Pitstop</span>
        </div>
        <span style={{ fontSize: 11, color: C.dTertiary, paddingLeft: 16 }}>Cursor Boston · Season 1</span>
      </div>

      <div className="scroll-dark" style={{ flex: 1, padding: '10px 8px 20px' }}>
        <div style={{ marginBottom: 2 }}><SidebarLabel>GARAGE</SidebarLabel></div>
        {CHANNELS.map(ch => {
          const isActive = active === ch.id && !activeInbox
          return (
            <button key={ch.id} className="ch-btn" onClick={() => { setActive(ch.id); setActiveInbox(null) }} style={{
              display: 'flex', alignItems: 'center', gap: 6, width: '100%',
              padding: '5px 10px', border: 'none', borderRadius: 5, cursor: 'pointer', textAlign: 'left',
              borderLeft: isActive ? `2px solid ${C.red}` : '2px solid transparent',
              background: isActive ? C.redMid : 'transparent',
              color: isActive ? C.dPrimary : C.dSecondary, fontSize: 13,
            }}>
              <span style={{ color: C.dTertiary, fontWeight: 300, fontSize: 14 }}>#</span>
              <span style={{ flex: 1 }}>{ch.id}</span>
              {ch.badge != null && ch.badge > 0 && <UnreadBadge n={ch.badge} />}
            </button>
          )
        })}

        <div style={{ paddingTop: 16, marginBottom: 2 }}><SidebarLabel>CIRCUITS</SidebarLabel></div>
        {CIRCUITS.map(c => (
          <div key={c.id} style={{
            display: 'flex', alignItems: 'center', gap: 7, padding: '4px 10px', borderRadius: 5, fontSize: 12,
            color: c.status === 'active' ? C.dPrimary : c.status === 'locked' ? C.dTertiary : C.dSecondary,
          }}>
            <span style={{ width: 14, display: 'flex', alignItems: 'center' }}>
              {c.status === 'done'   ? <span style={{ color: C.green, fontSize: 10 }}>✓</span>
             : c.status === 'active' ? <span style={{ color: C.red,   fontSize: 10, fontWeight: 700 }}>▶</span>
             :                         <span style={{ color: C.dTertiary, fontSize: 11 }}>⊘</span>}
            </span>
            <span style={{ textDecoration: c.status === 'done' ? 'line-through' : 'none' }}>{c.label}</span>
          </div>
        ))}

        <div style={{ margin: '12px 10px', borderTop: `1px solid ${C.darkBorder}` }} />
        <div style={{ marginBottom: 2 }}><SidebarLabel>MY INBOX</SidebarLabel></div>
        {INBOX_SOURCES.map(item => {
          const isActive = activeInbox === item.id
          return (
            <button key={item.id} className="ch-btn" onClick={() => setActiveInbox(isActive ? null : item.id)} style={{
              display: 'flex', alignItems: 'center', gap: 7, width: '100%',
              padding: '5px 10px', border: 'none', borderRadius: 5, cursor: 'pointer', textAlign: 'left',
              borderLeft: isActive ? `2px solid ${C.red}` : '2px solid transparent',
              background: isActive ? C.redMid : 'transparent',
              color: isActive ? C.dPrimary : C.dSecondary, fontSize: 13,
            }}>
              <span style={{ fontSize: 11, color: isActive ? C.red : C.dTertiary, width: 14, textAlign: 'center' }}>{item.glyph}</span>
              <span style={{ flex: 1 }}>{item.id}</span>
              {item.badge > 0 && <UnreadBadge n={item.badge} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── View toggle ─────────────────────────────────────────────────────────

type View = 'dashboard' | 'feed'

function ViewToggle({ view, setView, dark }: { view: View; setView: (v: View) => void; dark?: boolean }) {
  return (
    <div style={{
      display: 'flex', borderRadius: 6, overflow: 'hidden',
      border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : C.lightBorder}`,
    }}>
      {(['dashboard', 'feed'] as View[]).map(v => (
        <button key={v} className="action-btn" onClick={() => setView(v)} style={{
          padding: '4px 11px', border: 'none', cursor: 'pointer', fontSize: 10,
          fontWeight: 700, letterSpacing: '0.06em',
          background: view === v
            ? (dark ? C.red : C.lPrimary)
            : 'transparent',
          color: view === v
            ? '#fff'
            : dark ? 'rgba(255,255,255,0.35)' : C.lTertiary,
        }}>{v === 'dashboard' ? '⊞ DASH' : '≡ FEED'}</button>
      ))}
    </div>
  )
}

// ── Dashboard ──────────────────────────────────────────────────────────

function SectionRule({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: C.lTertiary, whiteSpace: 'nowrap' }}>
        {children}
      </span>
      <div style={{ flex: 1, height: 1, background: C.lightBorder }} />
    </div>
  )
}

// Inline driver card used in the dashboard on-track grid.
function DriverCard({ driver, voted, onVote, debriefAccepted }: {
  driver: Driver; voted: boolean; onVote: () => void; debriefAccepted: boolean
}) {
  const isDebriefRequester = driver.id === DEBRIEF_REQUEST.requesterId
  return (
    <div style={{
      borderRadius: 8, border: `1px solid ${C.lightBorder}`,
      borderLeft: `3px solid ${driver.onTrack ? C.green : C.amber}`,
      background: '#fff', padding: '16px 18px',
      display: 'flex', gap: 14, alignItems: 'flex-start',
    }}>
      <div style={{ position: 'relative' }}>
        <Avatar id={driver.id} size={46} />
        <div style={{
          position: 'absolute', bottom: 0, right: 0,
          width: 10, height: 10, borderRadius: '50%',
          background: driver.onTrack ? C.green : C.amber,
          border: '2px solid #fff',
        }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, color: C.lPrimary, marginBottom: 1 }}>
          {driver.name}{driver.isCurrentUser ? ' (you)' : ''}
        </div>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: driver.role === 'RACE DIRECTOR' ? C.red : C.lTertiary, marginBottom: 10 }}>
          {driver.role}
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          <span style={{
            fontSize: 10, fontWeight: 600, letterSpacing: '0.04em',
            color: driver.onTrack ? C.green : C.amber,
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <span style={{ fontSize: 7 }}>{driver.onTrack ? '●' : '○'}</span>
            {driver.onTrack ? 'ON TRACK' : 'IN GARAGE'}
          </span>
          {driver.lapSubmitted && <Pill tone="success" sm>LAP ✓</Pill>}
          {driver.prOpen       && <Pill tone="info"    sm>PR OPEN</Pill>}
          {isDebriefRequester && debriefAccepted && <Pill tone="warning" sm>DEBRIEF 2PM</Pill>}
          {isDebriefRequester && !debriefAccepted && <Pill tone="neutral" sm>DEBRIEF REQ.</Pill>}
          {!driver.lapSubmitted && driver.role !== 'RACE DIRECTOR' && (
            <span style={{ fontSize: 10, color: C.lTertiary }}>no lap yet</span>
          )}
        </div>
      </div>
      {driver.lapSubmitted && (
        <Btn variant={voted ? 'primary' : 'secondary'} sm onClick={onVote}>
          {voted
            ? `↑ voted · ${LAP_SUBMISSION.baseVotes + 1}`
            : `↑ vote · ${LAP_SUBMISSION.baseVotes}`}
        </Btn>
      )}
    </div>
  )
}

interface DashboardProps {
  view: View; setView: (v: View) => void
  voted: boolean; onVote: () => void
  debriefState: string
  tasksDone: Record<string, boolean>
}

function Dashboard({ view, setView, debriefState, tasksDone, voted, onVote }: DashboardProps) {
  const timeLeft = useCountdown(CURRENT_CIRCUIT.deadline)

  // ── Stats derived from live COHORT data ─────────────────────────────
  const drivers      = COHORT
  const totalDrivers = drivers.filter(d => d.role === 'DRIVER').length
  const lapsIn       = drivers.filter(d => d.lapSubmitted).length
  const onTrackCount = drivers.filter(d => d.onTrack).length
  const pitLaneCount = drivers.filter(d => d.prOpen).length
  const doneCount    = TASKS.filter(t => {
    if (t.linkedToDebrief) return debriefState === 'accepted'
    if (t.linkedToPR)      return tasksDone[t.id] ?? false
    return tasksDone[t.id] ?? t.doneByDefault
  }).length

  const stats = [
    { value: String(lapsIn),    of: `/ ${totalDrivers}`, label: 'LAPS IN',   valueColor: C.lPrimary  },
    { value: String(onTrackCount), of: `/ ${drivers.length}`, label: 'ON TRACK', valueColor: C.green  },
    { value: String(pitLaneCount), of: pitLaneCount === 1 ? 'OPEN' : 'OPEN', label: 'PIT LANE', valueColor: C.red },
    { value: String(doneCount), of: `/ ${TASKS.length}`, label: 'CHECKLIST', valueColor: C.lTertiary  },
  ]

  const onTrackDrivers  = COHORT.filter(d => d.onTrack)
  const inGarageDrivers = COHORT.filter(d => !d.onTrack)

  // Deadline date formatted from data
  const dl = CURRENT_CIRCUIT.deadline
  const dlLabel = dl.toLocaleDateString('en-US', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/New_York',
  }).toUpperCase() + ' · ' +
    dl.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: 'America/New_York' }).toUpperCase()

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div style={{ background: C.heroBg, position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: C.red }} />
        <div style={{
          position: 'absolute', right: -24, top: '50%', transform: 'translateY(-50%)',
          fontSize: 220, fontWeight: 900, lineHeight: 1, color: 'rgba(255,255,255,0.025)',
          userSelect: 'none', pointerEvents: 'none', fontFamily: 'Georgia, serif', letterSpacing: '-10px',
        }}>
          {String(CURRENT_CIRCUIT.number).padStart(2, '0')}
        </div>

        <div style={{ padding: '32px 36px 28px 40px', display: 'flex', alignItems: 'flex-end', gap: 48, position: 'relative' }}>
          <div>
            <div style={{ ...MONO, fontSize: 9, letterSpacing: '0.16em', color: C.dTertiary, marginBottom: 10 }}>CURRENT CIRCUIT</div>
            <div style={{ fontFamily: 'Georgia, serif', fontWeight: 900, fontSize: 56, letterSpacing: '-3px', lineHeight: 0.85, color: '#fff' }}>
              CIRCUIT<br />
              <span style={{ color: C.red }}>{CURRENT_CIRCUIT.number}</span>
            </div>
            <div style={{ marginTop: 14, fontSize: 13, letterSpacing: '0.08em', color: C.dSecondary }}>
              {CURRENT_CIRCUIT.codename}
            </div>
          </div>

          <div style={{ flex: 1, paddingBottom: 4 }}>
            <div style={{ width: 1, height: 60, background: C.dTertiary, marginBottom: 14, opacity: 0.3 }} />
            <div style={{ fontSize: 13, color: C.dSecondary, lineHeight: 1.6, maxWidth: 340 }}>
              {CURRENT_CIRCUIT.description}
            </div>
          </div>

          <div style={{ textAlign: 'right', paddingBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginBottom: 20 }}>
              <ViewToggle view={view} setView={setView} dark />
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 4,
                border: `1px solid rgba(225,6,0,0.4)`, background: 'rgba(225,6,0,0.08)',
              }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: C.red }} />
                <span style={{ ...MONO, color: C.red, fontWeight: 700, fontSize: 10, letterSpacing: '0.1em' }}>LIVE</span>
              </div>
            </div>
            <div style={{ ...MONO, fontSize: 9, letterSpacing: '0.12em', color: C.dTertiary, marginBottom: 6 }}>TIME REMAINING</div>
            <div style={{ ...MONO, fontSize: 44, fontWeight: 700, color: '#fff', letterSpacing: '0.04em', lineHeight: 1 }}>{timeLeft}</div>
            <div style={{ ...MONO, fontSize: 10, color: C.dTertiary, marginTop: 6, letterSpacing: '0.06em' }}>{dlLabel}</div>
          </div>
        </div>
      </div>

      {/* ── Stats row ─────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: `1px solid ${C.lightBorder}`, flexShrink: 0 }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            padding: '20px 28px',
            borderRight: i < 3 ? `1px solid ${C.lightBorder}` : 'none',
            background: '#fff',
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, marginBottom: 5 }}>
              <span style={{ ...MONO, fontSize: 42, fontWeight: 800, color: s.valueColor, lineHeight: 1 }}>{s.value}</span>
              <span style={{ ...MONO, fontSize: 14, color: C.lTertiary }}>{s.of}</span>
            </div>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: C.lTertiary }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Scrollable content ─────────────────────────────────── */}
      <div className="scroll-light" style={{ flex: 1, padding: '26px 32px 28px', background: C.feedBg }}>

        {/* On-track driver cards */}
        <SectionRule>DRIVERS · {onTrackCount} ON TRACK</SectionRule>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 28 }}>
          {onTrackDrivers.map(driver => (
            <DriverCard
              key={driver.id}
              driver={driver}
              voted={voted} onVote={onVote}
              debriefAccepted={debriefState === 'accepted'}
            />
          ))}
        </div>

        {/* In-garage compact table */}
        <SectionRule>IN GARAGE · {inGarageDrivers.length} DRIVERS</SectionRule>
        <div style={{
          borderRadius: 8, border: `1px solid ${C.lightBorder}`,
          overflow: 'hidden', marginBottom: 32,
        }}>
          {inGarageDrivers.map((driver, i) => (
            <div key={driver.id} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px',
              borderBottom: i < inGarageDrivers.length - 1 ? `1px solid ${C.lightBorder}` : 'none',
              background: i % 2 === 0 ? '#fff' : '#FAFAFA',
            }}>
              <Avatar id={driver.id} size={26} />
              <span style={{ fontSize: 12.5, fontWeight: 500, color: C.lPrimary, flex: 1 }}>{driver.name}</span>
              <Pill tone="neutral" sm>C1 ✓</Pill>
              <span style={{ fontSize: 10, color: C.amber, fontWeight: 600, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 7 }}>○</span> IN GARAGE
              </span>
              {driver.lapSubmitted && <Pill tone="success" sm>LAP ✓</Pill>}
              {driver.prOpen       && <Pill tone="info"    sm>PR OPEN</Pill>}
            </div>
          ))}
        </div>

        {/* Recent activity — derived from MESSAGES in data.ts */}
        <SectionRule>RECENT ACTIVITY</SectionRule>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {RECENT_ACTIVITY.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
              borderBottom: `1px solid ${C.lightBorder}`,
            }}>
              <span style={{ ...MONO, fontSize: 11, color: C.lTertiary, width: 38, flexShrink: 0 }}>{item.time}</span>
              <Avatar id={item.driverId} size={26} />
              <span style={{ fontSize: 13, color: C.lPrimary, flex: 1 }}>{item.label}</span>
              <span style={{ ...MONO, fontSize: 11, color: C.lTertiary }}>{item.detail}</span>
              {item.tag && <Pill tone={item.tag === 'github' ? 'neutral' : 'info'} sm>{item.tag}</Pill>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Cards ─────────────────────────────────────────────────────────────

function Card({ children, leftAccent }: { children: React.ReactNode; leftAccent?: string }) {
  return (
    <div style={{
      marginTop: 10, borderRadius: 8, background: C.cardBg,
      border: `1px solid ${C.lightBorder}`,
      borderLeft: leftAccent ? `3px solid ${leftAccent}` : `1px solid ${C.lightBorder}`,
      overflow: 'hidden',
    }}>{children}</div>
  )
}

function CardTop({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      padding: '8px 14px', borderBottom: `1px solid ${C.lightBorder}`,
      display: 'flex', alignItems: 'center', gap: 8, background: '#FAFAFA',
    }}>{children}</div>
  )
}

function CheckpointCard({ state, setState }: { state: string; setState: (s: string) => void }) {
  if (state === 'dismissed') return null
  return (
    <Card>
      <CardTop>
        <AiBadge />
        <span style={{ fontSize: 12, fontWeight: 600, color: C.lPrimary }}>
          checkpoint detected — {CURRENT_CIRCUIT.deadline.toLocaleString('en-US', {
            weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: 'America/New_York',
          })}
        </span>
      </CardTop>
      <div style={{ padding: '8px 14px' }}>
        <span style={{ fontSize: 13, color: C.lSecondary }}>{CURRENT_CIRCUIT.lapInstructions}</span>
      </div>
      <div style={{ padding: '6px 14px 10px', display: 'flex', gap: 7 }}>
        {state === 'added'
          ? <Pill tone="success" sm>added to checklist</Pill>
          : <Btn variant="primary" sm onClick={() => setState('added')}>add to checklist</Btn>}
        <Btn variant="secondary" sm>add to calendar</Btn>
        <Btn variant="ghost"     sm onClick={() => setState('dismissed')}>dismiss</Btn>
      </div>
    </Card>
  )
}

function LapCard({ voted, onVote }: { voted: boolean; onVote: () => void }) {
  const lap = LAP_SUBMISSION
  return (
    <Card>
      <div style={{ padding: '10px 14px 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 13, color: C.lPrimary, flex: 1 }}>{lap.projectTitle}</span>
        {lap.tags.map(tag => <Pill key={tag} tone={tag === 'live' ? 'success' : 'neutral'} sm>{tag}</Pill>)}
      </div>
      <div style={{ padding: '0 14px 8px' }}>
        <span style={{ fontSize: 12.5, color: C.lSecondary, fontStyle: 'italic' }}>{lap.pitch}</span>
      </div>
      <div style={{ padding: '8px 14px 10px', borderTop: `1px solid ${C.lightBorder}`, display: 'flex', gap: 8 }}>
        <Btn variant={voted ? 'primary' : 'secondary'} sm onClick={onVote}>
          {voted ? `↑ voted · ${lap.baseVotes + 1}` : `↑ vote · ${lap.baseVotes}`}
        </Btn>
        <Btn variant="ghost" sm>view live</Btn>
      </div>
    </Card>
  )
}

function PitLaneCard() {
  const lap = LAP_SUBMISSION
  return (
    <Card leftAccent={C.red}>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
          <Svg size={13}>
            <circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" />
            <path d="M6 9v12" /><path d="M18 15V9a6 6 0 0 0-6-6H9" />
          </Svg>
          <span style={{ fontWeight: 600, fontSize: 13, color: C.lPrimary }}>add {lap.projectTitle} submission</span>
          <span style={{ ...MONO, fontSize: 11, padding: '2px 7px', borderRadius: 4, background: '#F3F4F6', color: C.lSecondary, border: `1px solid ${C.lightBorder}` }}>
            {lap.prBranch}
          </span>
        </div>
        <span style={{ fontSize: 12.5, color: C.lTertiary }}>{lap.prDiff}</span>
        <div style={{ display: 'flex', gap: 8, marginTop: 9 }}>
          <Btn variant="primary" sm>Review Changes</Btn>
          <Btn variant="ghost"   sm>View on GitHub</Btn>
        </div>
      </div>
    </Card>
  )
}

function DebriefCard({ state, setState }: { state: string; setState: (s: string) => void }) {
  const req = DEBRIEF_REQUEST
  return (
    <Card>
      <CardTop>
        <AiBadge />
        <span style={{ fontSize: 12, fontWeight: 600, color: C.lPrimary }}>debrief request detected</span>
        <Pill tone="info" sm>slack</Pill>
      </CardTop>
      <div style={{ padding: '10px 14px 8px' }}>
        <div style={{ fontWeight: 600, fontSize: 13.5, color: C.lPrimary, marginBottom: 3 }}>{req.title}</div>
        <div style={{ fontSize: 12.5, color: C.lSecondary, marginBottom: 4 }}>{req.when}</div>
        <div style={{ fontSize: 12.5, color: C.lSecondary }}>{req.description}</div>
      </div>
      <div style={{ padding: '6px 14px 10px', display: 'flex', gap: 7 }}>
        {state === 'accepted' ? (
          <><Pill tone="success" sm>accepted</Pill><Btn variant="ghost" sm onClick={() => setState('pending')}>undo</Btn></>
        ) : state === 'declined' ? (
          <><Pill tone="warning" sm>declined</Pill><Btn variant="ghost" sm onClick={() => setState('pending')}>undo</Btn></>
        ) : (
          <>
            <Btn variant="primary"   sm onClick={() => setState('accepted')}>Accept</Btn>
            <Btn variant="secondary" sm onClick={() => setState('declined')}>Decline</Btn>
            <Btn variant="ghost"     sm>Suggest another time</Btn>
          </>
        )}
      </div>
    </Card>
  )
}

// ── Inbox Pane ────────────────────────────────────────────────────────

const PLATFORM_META: Record<string, { label: string; glyph: string; color: string }> = {
  discord:  { label: 'Discord',  glyph: '⊕', color: '#5865F2' },
  slack:    { label: 'Slack',    glyph: '⊞', color: '#4A154B' },
  email:    { label: 'Email',    glyph: '✉', color: '#EA4335' },
  whatsapp: { label: 'WhatsApp', glyph: '◎', color: '#25D366' },
}

function InboxPane({ platform, onClose }: { platform: string; onClose: () => void }) {
  const meta = PLATFORM_META[platform] ?? { label: platform, glyph: '✉', color: C.lTertiary }
  const msgs = INBOX_MESSAGES[platform] ?? []

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: C.feedBg }}>
      {/* Header */}
      <div style={{
        height: 48, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${C.lightBorder}`, flexShrink: 0, background: '#fff',
      }}>
        <span style={{ fontSize: 16, color: meta.color }}>{meta.glyph}</span>
        <span style={{ fontWeight: 700, fontSize: 14, color: C.lPrimary }}>{meta.label} inbox</span>
        <div style={{ width: 1, height: 14, background: C.lightBorder }} />
        <span style={{ fontSize: 12, color: C.lTertiary }}>{msgs.length} message{msgs.length !== 1 ? 's' : ''}</span>
        <div style={{ flex: 1 }} />
        <button className="action-btn" onClick={onClose} style={{
          padding: '4px 12px', border: `1px solid ${C.lightBorder}`, borderRadius: 14,
          background: 'transparent', cursor: 'pointer', color: C.lSecondary, fontSize: 12,
        }}>← back to garage</button>
      </div>

      <div className="scroll-light" style={{ flex: 1, padding: '0 22px 20px' }}>
        <div style={{ maxWidth: 720 }}>
          <div style={{ textAlign: 'center', padding: '14px 0 6px' }}>
            <span style={{ fontSize: 11, color: C.lTertiary, letterSpacing: '0.05em' }}>TODAY</span>
          </div>

          {msgs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: C.lTertiary, fontSize: 13 }}>
              <div style={{ fontSize: 28, marginBottom: 12, color: C.lightBorder }}>{meta.glyph}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: C.lSecondary, marginBottom: 8 }}>
                {meta.label} not connected
              </div>
              <div style={{ fontSize: 12, color: C.lTertiary, maxWidth: 300, margin: '0 auto', lineHeight: 1.6 }}>
                Connect your {meta.label} account to pull real messages here.
                This requires OAuth integration with the {meta.label} API.
              </div>
            </div>
          ) : (
            msgs.map(msg => {
              const driver = getDriver(msg.authorId)
              if (!driver) return null
              return (
                <div key={msg.id} style={{ display: 'flex', gap: 12, padding: '14px 0', borderBottom: `1px solid ${C.lightBorder}` }}>
                  <Avatar id={driver.id} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, fontSize: 13.5, color: C.lPrimary }}>{driver.name}</span>
                      <Pill tone="info" sm>{meta.label}</Pill>
                      <span style={{ fontSize: 12, color: C.lTertiary }}>{msg.time}</span>
                    </div>
                    <span style={{ fontSize: 13.5, color: C.lPrimary, lineHeight: 1.55, display: 'block' }}>
                      {msg.content}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div style={{ padding: '10px 22px 14px', borderTop: `1px solid ${C.lightBorder}`, flexShrink: 0, background: '#fff' }}>
        <div style={{
          padding: '9px 16px', borderRadius: 8, fontSize: 13,
          border: `1px solid ${C.lightBorder}`, background: '#FAFAFA', color: C.lTertiary,
        }}>
          reply in {meta.label}...
        </div>
      </div>
    </div>
  )
}

// ── Main Feed ─────────────────────────────────────────────────────────

function Msg({ authorId, time, tag, children }: {
  authorId: string; time: string; tag?: string; children: React.ReactNode
}) {
  const driver = getDriver(authorId)
  if (!driver) return null
  return (
    <div style={{ display: 'flex', gap: 12, padding: '14px 0', borderBottom: `1px solid ${C.lightBorder}` }}>
      <Avatar id={driver.id} size={38} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
          <span style={{ fontWeight: 600, fontSize: 13.5, color: C.lPrimary }}>{driver.name}</span>
          {tag && <Pill tone={tag === 'race director' ? 'red' : tag === 'github' ? 'neutral' : 'info'} sm>{tag}</Pill>}
          <span style={{ fontSize: 12, color: C.lTertiary }}>{time}</span>
        </div>
        {children}
      </div>
    </div>
  )
}

interface FeedProps {
  view: View; setView: (v: View) => void; channel: Channel
  voted: boolean; onVote: () => void
  checkpointState: string; setCheckpointState: (s: string) => void
  debriefState: string; setDebriefState: (s: string) => void
}

function MainFeed({ view, setView, channel, voted, onVote, checkpointState, setCheckpointState, debriefState, setDebriefState }: FeedProps) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: C.feedBg }}>
      <div style={{
        height: 48, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${C.lightBorder}`, flexShrink: 0, background: '#fff',
      }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: C.lPrimary }}># {channel}</span>
        <div style={{ width: 1, height: 14, background: C.lightBorder }} />
        <span style={{ fontSize: 12, color: C.lTertiary }}>{COHORT.length} drivers in cohort</span>
        <div style={{ flex: 1 }} />
        {['debrief', 'share', 'lap'].map(tab => (
          <button key={tab} className="feed-btn" style={{
            padding: '4px 12px', border: `1px solid ${C.lightBorder}`, borderRadius: 14,
            background: 'transparent', cursor: 'pointer', color: C.lSecondary, fontSize: 12,
          }}>{tab}</button>
        ))}
        <button style={{
          padding: '4px 12px', border: `1px solid ${C.red}`, borderRadius: 14,
          background: C.redFaint, cursor: 'pointer', color: C.red, fontSize: 12, fontWeight: 500,
        }}>+ share</button>
        <div style={{ width: 1, height: 20, background: C.lightBorder, marginLeft: 4 }} />
        <ViewToggle view={view} setView={setView} />
      </div>

      <div className="scroll-light" style={{ flex: 1, padding: '0 22px 20px' }}>
        <div style={{ maxWidth: 720 }}>
          {(() => {
            const channelMsgs = MESSAGES.filter(m => m.channel === channel)
            if (channelMsgs.length === 0) {
              return (
                <div style={{ textAlign: 'center', padding: '80px 0', color: C.lTertiary }}>
                  <div style={{ fontSize: 26, marginBottom: 12, color: C.lightBorder }}>#</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: C.lSecondary, marginBottom: 6 }}>
                    #{channel}
                  </div>
                  <div style={{ fontSize: 13 }}>no messages yet — be the first to post</div>
                </div>
              )
            }
            return (
              <>
                <div style={{ textAlign: 'center', padding: '14px 0 6px' }}>
                  <span style={{ fontSize: 11, color: C.lTertiary, letterSpacing: '0.05em' }}>TODAY</span>
                </div>
                {channelMsgs.map(msg => (
                  <Msg key={msg.id} authorId={msg.authorId} time={msg.time} tag={msg.tag}>
                    <span style={{ fontSize: 13.5, color: C.lPrimary, lineHeight: 1.55, display: 'block' }}>
                      {msg.content}
                    </span>
                    {msg.reactions != null && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <Pill sm>{msg.reactions} reactions</Pill>
                        {msg.links != null && <Pill sm>{msg.links} links</Pill>}
                      </div>
                    )}
                    {msg.cardType === 'checkpoint' && (
                      <CheckpointCard state={checkpointState} setState={setCheckpointState} />
                    )}
                    {msg.cardType === 'lap'       && <LapCard voted={voted} onVote={onVote} />}
                    {msg.cardType === 'pit-lane'  && <PitLaneCard />}
                    {msg.cardType === 'debrief'   && <DebriefCard state={debriefState} setState={setDebriefState} />}
                  </Msg>
                ))}
              </>
            )
          })()}
        </div>
      </div>

      <div style={{ padding: '10px 22px 14px', borderTop: `1px solid ${C.lightBorder}`, flexShrink: 0, background: '#fff' }}>
        <div style={{
          padding: '9px 16px', borderRadius: 8, fontSize: 13,
          border: `1px solid ${C.lightBorder}`, background: '#FAFAFA', color: C.lTertiary,
        }}>
          message #{channel}...
        </div>
      </div>
    </div>
  )
}

// ── Right Panel ───────────────────────────────────────────────────────

function RightPanel({
  tasksDone, setTaskDone, debriefState,
}: {
  tasksDone: Record<string, boolean>
  setTaskDone: (id: string, done: boolean) => void
  debriefState: string
}) {
  const now = new Date()
  const calGrid = buildCalendarGrid(now.getFullYear(), now.getMonth())
  const today   = now.getDate()
  const eventDates = new Set(CAL_EVENTS.filter(e => e.date != null).map(e => e.date as number))
  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

  const onTrackDrivers  = COHORT.filter(d => d.onTrack)
  const inGarageDrivers = COHORT.filter(d => !d.onTrack)

  const isTaskDone = (t: typeof TASKS[number]) => {
    if (t.linkedToDebrief) return debriefState === 'accepted'
    return tasksDone[t.id] ?? t.doneByDefault
  }

  const PanelRule = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: C.lTertiary, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 10, height: 1, background: C.lightBorder }} />
      {children}
      <div style={{ flex: 1, height: 1, background: C.lightBorder }} />
    </div>
  )

  return (
    <div style={{ width: 276, background: C.panelBg, borderLeft: `1px solid ${C.lightBorder}`, flexShrink: 0 }}>
      <div className="scroll-light" style={{ height: '100%', overflowY: 'auto', padding: '16px 14px 20px' }}>

        {/* ── Pit crew checklist ─────────────────────────────── */}
        <section style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 600, fontSize: 12, color: C.lPrimary }}>pit crew checklist</span>
            <div style={{ flex: 1 }} />
            <button className="action-btn" style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: C.red, fontSize: 19, lineHeight: 1, padding: 0 }}>+</button>
          </div>
          {TASKS.map(task => {
            const done   = isTaskDone(task)
            const canToggle = !task.linkedToDebrief
            return (
              <div key={task.id} style={{ display: 'flex', gap: 9, padding: '7px 0', borderBottom: `1px solid ${C.lightBorder}` }}>
                <button className="check-box" onClick={() => canToggle && setTaskDone(task.id, !done)} style={{
                  width: 15, height: 15, marginTop: 2, flexShrink: 0, cursor: canToggle ? 'pointer' : 'default',
                  borderRadius: 3, border: `1.5px solid ${done ? C.red : '#D0D0D0'}`,
                  background: done ? C.red : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {done && <span style={{ color: '#fff', fontSize: 9, fontWeight: 700 }}>✓</span>}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: C.lPrimary, marginBottom: 4, opacity: done ? 0.4 : 1, textDecoration: done ? 'line-through' : 'none' }}>
                    {task.label}
                  </div>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Pill tone={task.sourceTone} sm>{task.source}</Pill>
                    {task.due && <span style={{ fontSize: 11, color: C.lTertiary }}>{task.due}</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </section>

        {/* ── Race calendar ──────────────────────────────────── */}
        <section style={{ marginBottom: 24 }}>
          <PanelRule>RACE CALENDAR</PanelRule>
          <div style={{ textAlign: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.lSecondary }}>
              {now.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', marginBottom: 3 }}>
            {daysOfWeek.map((d, i) => <div key={i} style={{ fontSize: 10, color: C.lTertiary, fontWeight: 500 }}>{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', gap: 2, marginBottom: 14 }}>
            {calGrid.map((d, i) => {
              if (d === null) return <div key={i} />
              const isToday = d === today
              const hasDot  = eventDates.has(d) && !isToday
              return (
                <div key={i} style={{
                  fontSize: 11, padding: '3px 0', borderRadius: 4,
                  background: isToday ? C.red : 'transparent',
                  color: isToday ? '#fff' : C.lSecondary,
                  fontWeight: isToday ? 700 : 400,
                }}>
                  {d}
                  {hasDot && <div style={{ width: 3, height: 3, borderRadius: '50%', background: C.red, margin: '1px auto 0' }} />}
                </div>
              )
            })}
          </div>
          <div style={{ borderTop: `1px solid ${C.lightBorder}` }}>
            {CAL_EVENTS.map((ev, i) => (
              <div key={i} style={{ display: 'flex', gap: 9, padding: '7px 0', borderBottom: `1px solid ${C.lightBorder}` }}>
                <div style={{ width: 3, height: 34, borderRadius: 2, background: ev.barColor, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: C.lPrimary }}>{ev.label}</div>
                  <div style={{ fontSize: 11, color: C.lTertiary }}>{ev.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Driver presence ────────────────────────────────── */}
        <section>
          <PanelRule>ON TRACK · {onTrackDrivers.length}</PanelRule>
          {onTrackDrivers.map(driver => (
            <div key={driver.id} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px' }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <Avatar id={driver.id} size={26} />
                <div style={{ position: 'absolute', bottom: -1, right: -1, width: 9, height: 9, borderRadius: '50%', background: C.green, border: `2px solid ${C.panelBg}` }} />
              </div>
              <span style={{ fontSize: 12, color: C.lPrimary, flex: 1 }}>{driver.name}</span>
              {driver.role === 'RACE DIRECTOR' && (
                <span style={{ fontSize: 9, color: C.red, fontWeight: 700, letterSpacing: '0.06em' }}>RD</span>
              )}
            </div>
          ))}
          {inGarageDrivers.length > 0 && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.lightBorder}` }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: C.lTertiary, marginBottom: 7 }}>
                IN GARAGE · {inGarageDrivers.length}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {inGarageDrivers.map(driver => (
                  <div key={driver.id} title={driver.name} style={{
                    width: 26, height: 26, borderRadius: '50%',
                    background: driver.color, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 700, opacity: 0.55, userSelect: 'none',
                  }}>{driver.id}</div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

// ── App ───────────────────────────────────────────────────────────────

export default function App() {
  const [activeNav,       setActiveNav]       = useState('chat')
  const [activeChannel,   setActiveChannel]   = useState<Channel>('general')
  const [activeInbox,     setActiveInbox]     = useState<string | null>(null)
  const [view,            setView]            = useState<View>('dashboard')
  const [voted,           setVoted]           = useState(false)
  const [debriefState,    setDebriefState]    = useState('pending')
  const [checkpointState, setCheckpointState] = useState('pending')

  const [tasksDone, setTasksDoneState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(TASKS.map(t => [t.id, t.doneByDefault]))
  )
  const setTaskDone = (id: string, done: boolean) =>
    setTasksDoneState(prev => ({ ...prev, [id]: done }))

  // Opening an inbox source clears the view back to feed
  const openInbox = (id: string | null) => {
    setActiveInbox(id)
    if (id) setView('feed')
  }

  const mainContent = activeInbox ? (
    <InboxPane platform={activeInbox} onClose={() => setActiveInbox(null)} />
  ) : view === 'dashboard' ? (
    <Dashboard
      view={view} setView={setView}
      voted={voted} onVote={() => setVoted(v => !v)}
      debriefState={debriefState}
      tasksDone={tasksDone}
    />
  ) : (
    <MainFeed
      view={view} setView={setView}
      channel={activeChannel}
      voted={voted} onVote={() => setVoted(v => !v)}
      checkpointState={checkpointState} setCheckpointState={setCheckpointState}
      debriefState={debriefState} setDebriefState={setDebriefState}
    />
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', minWidth: 1060, overflow: 'hidden' }}>
      <div style={{ height: 3, background: C.red, flexShrink: 0 }} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <LeftNav active={activeNav} setActive={setActiveNav} />
        <Sidebar
          active={activeChannel} setActive={setActiveChannel}
          activeInbox={activeInbox} setActiveInbox={openInbox}
        />

        {mainContent}

        <RightPanel
          tasksDone={tasksDone}
          setTaskDone={setTaskDone}
          debriefState={debriefState}
        />
      </div>
    </div>
  )
}
