export type PillTone = 'neutral' | 'success' | 'info' | 'warning' | 'gold' | 'red'

export interface Member {
  id: string
  name: string
  role: string
  color: string
  inRoom: boolean
  isCurrentUser?: boolean
}

export interface Room {
  id: RoomId
  label: string
  badge?: number
}

export interface Table {
  id: string
  label: string
  memberIds: string[]
}

export interface TableMessage {
  id: string
  authorId: string
  time: string
  content: string
  kind?: 'message' | 'meet-live' | 'meet-scheduled' | 'system'
  meetLabel?: string
  meetTime?: string
  meetLink?: string
}

export interface Task {
  id: string
  label: string
  source: string
  sourceTone: PillTone
  due: string
  /** ISO date (YYYY-MM-DD) for calendar placement */
  dueDate?: string
  doneByDefault: boolean
}

export interface Meet {
  id: string
  title: string
  start: string
  end: string
  hostId?: string
}

export type CalendarEventKind = 'task' | 'meet' | 'google'

export interface CalendarEvent {
  id: string
  kind: CalendarEventKind
  title: string
  start: Date
  end: Date
  allDay: boolean
  done?: boolean
  source?: string
}

export interface Announcement {
  id: string
  authorId: string
  text: string
}

export interface OpenPR {
  id: string
  authorId: string
  branch: string
  status: 'ready' | 'changes'
  statusLabel: string
}

export interface MergedPR {
  id: string
  text: string
}

export interface Shoutout {
  id: string
  fromId: string
  toId: string
  reason: string
  time: string
}

export type RoomId = 'general' | 'sessions' | 'help'

export type FeedCardType = 'session-build' | 'table' | 'meet' | 'shoutout'

export interface FeedItem {
  id: string
  authorId: string
  time: string
  roomId?: RoomId
  content?: string
  reactions?: string[]
  /** Reply to a help thread (root id); posted in #general */
  threadId?: string
  /** Root help post marked solved by the asker */
  helpSolved?: boolean
  /** Session / meet timing (ISO) */
  meetStart?: string
  meetEnd?: string
  meetId?: string
  cardType?: FeedCardType
  // session-build
  projectTitle?: string
  pitch?: string
  tags?: string[]
  baseVotes?: number
  // table
  tableId?: string
  tableLabel?: string
  tableMemberIds?: string[]
  // meet
  meetLabel?: string
  meetCount?: number
  meetLink?: string
  invitedMemberIds?: string[]
  // shoutout
  shoutoutTargetId?: string
  shoutoutReason?: string
}
