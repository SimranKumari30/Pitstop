import type {
  Driver, Message, Task, CalEvent, Circuit,
  ActivityItem, CircuitConfig, LapSubmission, DebriefRequest, InboxMessage,
} from './types'

// ── Current circuit ─────────────────────────────────────────────────────
// Update this object each week to reconfigure the entire app.

export const CURRENT_CIRCUIT: CircuitConfig = {
  number: 2,
  codename: 'COMMS PLATFORM',
  description:
    'Build a comms platform. Same vote-and-pick-a-winner format. ' +
    'Submit repo, loom, and live URL by the deadline.',
  deadline: new Date('2026-05-22T21:00:00Z'), // Fri 22 May, 5 pm EDT
  lapInstructions: 'submit repo, loom + live URL for circuit 2',
}

// ── All circuits ────────────────────────────────────────────────────────
// Add a new entry here to unlock the next circuit in the sidebar.

export const CIRCUITS: Circuit[] = [
  { id: 'c1', label: 'circuit 1 · PM tool',      status: 'done'   },
  { id: 'c2', label: 'circuit 2 · comms',         status: 'active' },
  { id: 'c3', label: 'circuit 3 · mkt',           status: 'locked' },
]

// ── Full cohort roster ──────────────────────────────────────────────────
// 17 real members from Cursor Boston Cohort 1 (sourced from the Week 1
// PM tool at cursor-boston-w1pm-placeholder.vercel.app).
// Roger H. is the external program facilitator / race director.
// Set onTrack/lapSubmitted/prOpen to reflect real-time status.

export const COHORT: Driver[] = [
  // Race director — external facilitator, not counted in driver stats
  {
    id: 'RH', name: 'Roger H.', role: 'RACE DIRECTOR',
    onTrack: true, lapSubmitted: false, prOpen: false,
    color: '#6366F1',
  },

  // ── On track this circuit ────────────────────────────────────────────
  {
    id: 'AL', name: 'Alaska Lam',    role: 'DRIVER',
    onTrack: true, lapSubmitted: true, prOpen: true,
    color: '#0891B2',
  },
  {
    id: 'JF', name: 'James Fleck',   role: 'DRIVER',
    onTrack: true, lapSubmitted: false, prOpen: false,
    color: '#16A34A',
  },
  {
    id: 'SK', name: 'Simran Kumari', role: 'DRIVER',
    onTrack: true, lapSubmitted: false, prOpen: false,
    color: '#8B5CF6', isCurrentUser: true,
  },

  // ── In garage — Week 1 participants not yet active in circuit 2 ──────
  { id: 'AR', name: 'Aarav Raina',     role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#D97706' },
  { id: 'AM', name: 'Antonio Mele',    role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#E11D48' },
  { id: 'BR', name: 'B Raghavendra',  role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#0EA5E9' },
  { id: 'BW', name: 'Bo Wu',           role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#65A30D' },
  { id: 'BE', name: 'Brad Egan',       role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#F97316' },
  { id: 'BM', name: 'Brendan Erhard',  role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#7C3AED' },
  { id: 'JL', name: 'Jon Littel',      role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#DB2777' },
  { id: 'KV', name: 'Kristjan Varnik', role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#059669' },
  { id: 'NC', name: 'Neha Chaudhari',  role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#CA8A04' },
  { id: 'PS', name: 'Paramjeet Singh', role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#DC2626' },
  { id: 'ST', name: 'Siddharth Tewari',role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#2563EB' },
  { id: 'SA', name: 'Steffi Actor',    role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#14B8A6' },
  { id: 'TO', name: 'Thomas Ou',       role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#9333EA' },
  { id: 'YC', name: 'Ying Chen',       role: 'DRIVER', onTrack: false, lapSubmitted: false, prOpen: false, color: '#F59E0B' },
]

// ── Lap submission ──────────────────────────────────────────────────────
// Filled when a driver submits their lap via the #laps channel.

export const LAP_SUBMISSION: LapSubmission = {
  driverId:     '',
  projectTitle: '',
  pitch:        '',
  prBranch:     '',
  prDiff:       '',
  tags:         [],
  baseVotes:    0,
}

// ── Debrief request ─────────────────────────────────────────────────────
// Filled when a driver sends a debrief request via Slack / #general.

export const DEBRIEF_REQUEST: DebriefRequest = {
  requesterId:  '',
  title:        '',
  when:         '',
  duration:     '',
  description:  '',
}

// ── Feed messages ────────────────────────────────────────────────────────
// Populated at runtime when drivers post to channels.
// Shape: { id, authorId (Driver.id), time, channel, content, cardType?, tag?, reactions?, links? }

export const MESSAGES: Message[] = []

// ── Inbox messages per platform ──────────────────────────────────────
// Empty until real OAuth integration is added for each platform.
// Discord: requires discord.com/developers OAuth2 + message.read scope
// Slack:   requires slack.com/oauth/v2 + channels:history scope
// Email:   requires Microsoft Graph / Gmail API integration

export const INBOX_MESSAGES: Record<string, InboxMessage[]> = {
  discord: [],
  slack:   [],
  email:   [],
}

// ── Pit crew checklist ──────────────────────────────────────────────────
// Tasks are added here as they are auto-detected from messages,
// or manually by the user via the + button.

export const TASKS: Task[] = []

// ── Race calendar events ─────────────────────────────────────────────────
// The deadline is always shown. Other events are added as accepted debriefs,
// standups, or announcements come in.

export const CAL_EVENTS: CalEvent[] = [
  {
    label:    `circuit ${CURRENT_CIRCUIT.number} lap deadline`,
    sub:      `${CURRENT_CIRCUIT.deadline.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' })} · 5:00pm EST`,
    barColor: '#E10600',
    date:     CURRENT_CIRCUIT.deadline.getDate(),
  },
]

// ── Recent activity (dashboard timeline) ────────────────────────────────
// Derived from MESSAGES but in compact timeline form.

export const RECENT_ACTIVITY: ActivityItem[] = MESSAGES.slice().reverse().map(m => ({
  time:     m.time,
  driverId: m.authorId,
  label:    m.content.slice(0, 52) + (m.content.length > 52 ? '…' : ''),
  detail:   m.tag ?? '',
  tag:      m.tag,
}))

// ── Inbox sources ────────────────────────────────────────────────────────

export const INBOX_SOURCES = [
  { id: 'discord', glyph: '⊕', badge: 0 },
  { id: 'slack',   glyph: '⊞', badge: 0 },
  { id: 'email',   glyph: '✉', badge: 0 },
]

// ── Helper: look up a driver by id ──────────────────────────────────────
export const getDriver = (id: string): Driver | undefined =>
  COHORT.find(d => d.id === id)

// ── Helper: build a dynamic calendar grid ───────────────────────────────
// Returns an array of day numbers (or null for padding) for a given month.
export function buildCalendarGrid(year: number, month: number): (number | null)[] {
  const firstDow = new Date(year, month, 1).getDay()          // 0=Sun
  const padding  = (firstDow + 6) % 7                         // shift to Mon-first
  const days     = new Date(year, month + 1, 0).getDate()
  return [
    ...Array<null>(padding).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ]
}
