export type PillTone = 'neutral' | 'success' | 'info' | 'warning' | 'red'
export type DriverRole = 'RACE DIRECTOR' | 'DRIVER'
export type CircuitStatus = 'done' | 'active' | 'locked'
export type CardType = 'checkpoint' | 'lap' | 'pit-lane' | 'debrief'

export interface Driver {
  id: string          // two-letter initials — also the avatar display
  name: string
  role: DriverRole
  onTrack: boolean    // currently active this circuit
  lapSubmitted: boolean
  prOpen: boolean
  color: string       // avatar background
  isCurrentUser?: boolean
}

export type ChannelId = 'general' | 'laps' | 'pit-lane' | 'help'

export interface Message {
  id: string
  authorId: string    // references Driver.id
  time: string
  tag?: string
  content: string
  channel: ChannelId
  cardType?: CardType
  reactions?: number
  links?: number
}

export interface InboxMessage {
  id: string
  authorId: string
  content: string
  time: string
  platform: string
}

export interface Task {
  id: string
  label: string
  source: string
  sourceTone: PillTone
  due: string
  doneByDefault: boolean
  linkedToDebrief?: boolean   // auto-completes when debrief is accepted
  linkedToPR?: boolean        // auto-completes when prDone is true
}

export interface CalEvent {
  label: string
  sub: string
  barColor: string
  date?: number               // day of month, for dot on calendar
}

export interface Circuit {
  id: string
  label: string
  status: CircuitStatus
}

export interface ActivityItem {
  time: string
  driverId: string
  label: string
  detail: string
  tag?: string
}

export interface CircuitConfig {
  number: number
  codename: string
  description: string
  deadline: Date
  lapInstructions: string
}

export interface LapSubmission {
  driverId: string
  projectTitle: string
  pitch: string
  prBranch: string
  prDiff: string
  tags: string[]
  baseVotes: number     // current vote count before current user votes
}

export interface DebriefRequest {
  requesterId: string
  title: string
  when: string
  duration: string
  description: string
}
