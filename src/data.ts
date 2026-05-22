import type {
  Member, Room, Table, Task, Meet, Announcement, OpenPR, MergedPR, FeedItem, Shoutout,
  CalendarEvent, RoomId, TableMessage,
} from './types'

export const WORKSPACE = {
  name: 'CommonRoom',
  subtitle: 'Demo cohort · Week 2',
}

const COLORS = ['#740001', '#D97706', '#0891B2', '#E11D48', '#0EA5E9', '#65A30D', '#7C3AED', '#C8860A']

export const MEMBERS: Member[] = Array.from({ length: 8 }, (_, i) => {
  const n = i + 1
  return {
    id: `P${n}`,
    name: `Person ${n}`,
    role: n === 2 ? 'facilitator' : 'member',
    color: COLORS[i % COLORS.length],
    inRoom: n <= 4,
    isCurrentUser: n === 1,
  }
})

export const getMember = (id: string): Member | undefined =>
  MEMBERS.find(m => m.id === id)

export const currentUser = MEMBERS.find(m => m.isCurrentUser)!

export const ROOMS: Room[] = [
  { id: 'general',  label: 'general'  },
  { id: 'sessions', label: 'sessions' },
  { id: 'help',     label: 'help'     },
]

export const TABLES: Table[] = [
  { id: 't1', label: 'Table Alpha', memberIds: ['P1', 'P3', 'P4', 'P5'] },
  { id: 't2', label: 'Table Beta',  memberIds: ['P1', 'P6', 'P7'] },
]

export const INITIAL_TABLE_MESSAGES: Record<string, TableMessage[]> = {
  t1: [
    { id: 'tm1', authorId: 'P3', time: '9:30am', content: 'Let us sync on the wireframes before standup.', kind: 'message' },
    { id: 'tm2', authorId: 'P4', time: '9:45am', content: 'Sounds good — I pushed a draft to the repo.', kind: 'message' },
  ],
  t2: [
    { id: 'tm3', authorId: 'P6', time: '10:00am', content: 'Working through the sidebar tasks layout.', kind: 'message' },
  ],
}

export function getTableMembers(table: Table): Member[] {
  return table.memberIds.map(id => getMember(id)).filter((m): m is Member => Boolean(m))
}

export function getTableOnlineMembers(table: Table): Member[] {
  return getTableMembers(table).filter(m => m.inRoom)
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const tomorrow = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export const TASKS: Task[] = [
  {
    id: 'task-1',
    label: 'finish wireframes',
    source: 'manual',
    sourceTone: 'neutral',
    due: 'today',
    dueDate: todayISO(),
    doneByDefault: false,
  },
  {
    id: 'task-2',
    label: 'post standup notes',
    source: 'slack',
    sourceTone: 'info',
    due: 'tomorrow',
    dueDate: tomorrow(),
    doneByDefault: false,
  },
]

export const MEETS: Meet[] = [
  {
    id: 'meet-1',
    title: 'cohort standup',
    start: new Date(new Date().setHours(10, 0, 0, 0)).toISOString(),
    end: new Date(new Date().setHours(10, 30, 0, 0)).toISOString(),
    hostId: 'P2',
  },
  {
    id: 'meet-2',
    title: 'pair on calendar view',
    start: new Date(new Date().setHours(14, 0, 0, 0)).toISOString(),
    end: new Date(new Date().setHours(15, 0, 0, 0)).toISOString(),
    hostId: 'P3',
  },
]

function minsFromNow(mins: number): string {
  return new Date(Date.now() + mins * 60_000).toISOString()
}

/** Resolve session window from item fields or linked meet */
export function getSessionWindow(
  item: FeedItem,
  meets: Meet[] = MEETS,
): { start: Date; end: Date } | null {
  if (item.meetStart && item.meetEnd) {
    return { start: new Date(item.meetStart), end: new Date(item.meetEnd) }
  }
  if (item.meetId) {
    const meet = meets.find(m => m.id === item.meetId)
    if (meet) return { start: new Date(meet.start), end: new Date(meet.end) }
  }
  return null
}

/** Upcoming or currently live — past sessions are hidden */
export function isActiveSession(item: FeedItem, meets: Meet[] = MEETS, now = new Date()): boolean {
  const window = getSessionWindow(item, meets)
  if (window) return window.end > now
  return false
}

export function getThreadRoot(threadId: string, feed: FeedItem[] = FEED): FeedItem | undefined {
  return feed.find(item => item.id === threadId)
}

export function getThreadReplies(threadId: string, feed: FeedItem[] = FEED): FeedItem[] {
  return feed.filter(item => item.threadId === threadId)
}

export const FEED: FeedItem[] = [
  {
    id: 'f1',
    authorId: 'P2',
    time: '9:02am',
    roomId: 'general',
    content: 'Week 2 kickoff — build your comms tool mockup. Share progress in #general by Friday.',
  },
  {
    id: 'f2',
    authorId: 'P3',
    time: '9:48am',
    roomId: 'general',
    cardType: 'session-build',
    projectTitle: 'ThreadBase',
    pitch: 'Persistent threads for async cohort work — the gap Slack misses.',
    tags: ['live', 'repo', 'loom'],
    baseVotes: 3,
  },
  {
    id: 'f3',
    authorId: 'P4',
    time: '10:15am',
    roomId: 'general',
    content: 'Anyone free to review my PR this afternoon?',
  },
  {
    id: 'f4',
    authorId: 'P5',
    time: '11:30am',
    roomId: 'general',
    cardType: 'meet',
    meetLabel: 'Office hours',
    meetCount: 4,
    meetStart: minsFromNow(30),
    meetEnd: minsFromNow(90),
  },
  {
    id: 'f6',
    authorId: 'P3',
    time: '1:45pm',
    roomId: 'general',
    content: 'Starting a pair session on the calendar view — jump on the meet if you want to follow along.',
    meetId: 'meet-2',
    meetStart: minsFromNow(120),
    meetEnd: minsFromNow(180),
  },
  {
    id: 'f5',
    authorId: 'P6',
    time: '12:05pm',
    roomId: 'general',
    cardType: 'shoutout',
    shoutoutTargetId: 'P1',
    shoutoutReason: 'helped debug my routing issue in 10 minutes flat',
  },
  {
    id: 's1',
    authorId: 'P2',
    time: '10:00am',
    roomId: 'sessions',
    content: 'Cohort standup starting now — link is in the calendar.',
    meetId: 'meet-1',
    meetStart: minsFromNow(-240),
    meetEnd: minsFromNow(-210),
  },
  {
    id: 's2',
    authorId: 'P3',
    time: '3:00pm',
    roomId: 'sessions',
    content: 'Design review — join if you want feedback on your comms tool layout.',
    meetStart: minsFromNow(45),
    meetEnd: minsFromNow(105),
  },
  {
    id: 'h1',
    authorId: 'P7',
    time: '9:20am',
    roomId: 'help',
    content: 'How do I wire room filtering so each channel shows different messages?',
  },
  {
    id: 'h2',
    authorId: 'P4',
    time: '10:40am',
    roomId: 'help',
    content: 'Stuck on TypeScript errors with my FeedItem type — anyone seen this with optional cardType fields?',
  },
  {
    id: 'h3',
    authorId: 'P8',
    time: '11:10am',
    roomId: 'help',
    content: 'What is the best way to share a Loom link in the build card? Mine is not rendering.',
  },
  {
    id: 'h4',
    authorId: 'P1',
    time: '2:05pm',
    roomId: 'help',
    content: 'Does anyone know if we need a backend for presence, or is local state OK for the demo?',
  },
  {
    id: 'h1-r1',
    authorId: 'P2',
    time: '9:35am',
    roomId: 'general',
    threadId: 'h1',
    content: 'Filter FEED by roomId in getFeedForRoom — happy to pair on it if you are stuck.',
  },
]

const MEETING_PATTERN = /\b(meet(ing)?|office hours|standup|stand-up|sync|call|huddle|zoom|pair session|debrief|jump on)\b/i

const HELP_PATTERN = /(\?|\bhow (do|can|to)\b|\bwhat is\b|\bwhy \b|\bdoes anyone\b|\banyone\b|\bstuck on\b|\bhelp with\b|\bnot working\b|\bhaving trouble\b|\bconfused about\b)/i

function itemRoom(item: FeedItem): RoomId {
  return item.roomId ?? 'general'
}

/** Meet cards or general messages that mention a meeting */
export function mentionsMeeting(item: FeedItem): boolean {
  if (item.cardType === 'meet') return true
  if (!item.content) return false
  return MEETING_PATTERN.test(item.content)
}

/** Help-channel questions — explicit #help posts or question-shaped general messages */
export function isHelpQuery(item: FeedItem): boolean {
  if (itemRoom(item) === 'help') return true
  if (item.cardType === 'meet' || item.cardType === 'shoutout' || item.cardType === 'table') return false
  if (!item.content) return false
  return HELP_PATTERN.test(item.content.trim())
}

export type FeedDisplayItem = FeedItem & { crossPostedFrom?: RoomId }

export function getFeedForRoom(
  roomId: RoomId,
  feed: FeedItem[] = FEED,
  meets: Meet[] = MEETS,
  now = new Date(),
): FeedDisplayItem[] {
  if (roomId === 'general') {
    return feed
      .filter(item => itemRoom(item) === 'general')
      .map(item => ({ ...item }))
  }

  if (roomId === 'sessions') {
    return feed
      .filter(item => {
        if (item.threadId) return false
        const inSessions =
          itemRoom(item) === 'sessions' ||
          (itemRoom(item) === 'general' && mentionsMeeting(item))
        if (!inSessions) return false
        return isActiveSession(item, meets, now)
      })
      .map(item => ({
        ...item,
        crossPostedFrom: itemRoom(item) === 'general' ? 'general' as RoomId : undefined,
      }))
  }

  if (roomId === 'help') {
    return feed
      .filter(item => {
        if (item.threadId || item.helpSolved) return false
        if (itemRoom(item) === 'help') return true
        if (itemRoom(item) === 'general' && isHelpQuery(item)) return true
        return false
      })
      .map(item => ({
        ...item,
        crossPostedFrom: itemRoom(item) === 'general' ? 'general' as RoomId : undefined,
      }))
  }

  return []
}

export function getRoomBadgeCount(
  roomId: RoomId,
  feed: FeedItem[] = FEED,
  meets: Meet[] = MEETS,
): number {
  return getFeedForRoom(roomId, feed, meets).length
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'a1',
    authorId: 'P2',
    text: 'Demo day is next Friday — make sure your live URL is in the submissions doc.',
  },
]

export const OPEN_PRS: OpenPR[] = [
  {
    id: 'pr-1',
    authorId: 'P4',
    branch: 'feat/calendar-view',
    status: 'ready',
    statusLabel: 'ready for review',
  },
  {
    id: 'pr-2',
    authorId: 'P7',
    branch: 'fix/sidebar-tasks',
    status: 'changes',
    statusLabel: 'changes requested',
  },
]

export const MERGED_PRS: MergedPR[] = [
  { id: 'm1', text: 'Person 3 merged auth stub' },
  { id: 'm2', text: 'Person 5 merged empty-state polish' },
]

export const SHOUTOUTS: Shoutout[] = [
  {
    id: 'so-1',
    fromId: 'P6',
    toId: 'P1',
    reason: 'helped debug my routing issue in 10 minutes flat',
    time: '12:05pm',
  },
  {
    id: 'so-2',
    fromId: 'P1',
    toId: 'P3',
    reason: 'great feedback on the calendar layout',
    time: '2:30pm',
  },
]

export const IN_ROOM_COUNT = () => MEMBERS.filter(m => m.inRoom).length

export function getReviewTasks(): Task[] {
  return OPEN_PRS.map(pr => {
    const author = getMember(pr.authorId)
    const name = author?.name ?? 'Person'
    return {
      id: `review-${pr.id}`,
      label: `review ${name}'s PR`,
      source: 'github · auto',
      sourceTone: 'info' as const,
      due: 'today',
      dueDate: todayISO(),
      doneByDefault: false,
    }
  })
}

function parseDueDate(task: Task): Date | null {
  if (task.dueDate) {
    const [y, m, d] = task.dueDate.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  if (task.due === 'today') return new Date()
  return null
}

export function buildCalendarEvents(
  tasks: Task[],
  taskDone: Record<string, boolean>,
  meets: Meet[],
): CalendarEvent[] {
  const events: CalendarEvent[] = []

  for (const task of tasks) {
    const start = parseDueDate(task)
    if (!start) continue
    const end = new Date(start)
    end.setHours(23, 59, 59, 999)
    events.push({
      id: task.id,
      kind: 'task',
      title: task.label,
      start,
      end,
      allDay: true,
      done: taskDone[task.id] ?? task.doneByDefault,
      source: task.source,
    })
  }

  for (const meet of meets) {
    events.push({
      id: meet.id,
      kind: 'meet',
      title: meet.title,
      start: new Date(meet.start),
      end: new Date(meet.end),
      allDay: false,
    })
  }

  return events.sort((a, b) => a.start.getTime() - b.start.getTime())
}
