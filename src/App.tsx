import { useState, CSSProperties, useMemo } from 'react'
import {
  WORKSPACE, MEMBERS, ROOMS, TABLES, TASKS,
  FEED, ANNOUNCEMENTS, OPEN_PRS, MERGED_PRS, IN_ROOM_COUNT, SHOUTOUTS, MEETS,
  getMember, currentUser, getReviewTasks, getFeedForRoom, getRoomBadgeCount,
  getThreadRoot, getThreadReplies, getSessionWindow,
  INITIAL_TABLE_MESSAGES,
} from './data'
import type { FeedDisplayItem } from './data'
import type { PillTone, FeedItem, Shoutout, Meet, RoomId, Table, TableMessage } from './types'
import { CalendarView } from './CalendarView'
import { TableView, CreateTableModal, AddMembersModal } from './TableView'

// ── Gryffindor / castle tokens ─────────────────────────────────────────
const G = {
  stoneDeep:  '#14100C',
  stone:      '#1E1810',
  stoneMid:   '#2A2218',
  stoneLight: '#3D3428',
  burgundy:   '#5C0A0A',
  red:        '#740001',
  gold:       '#D3A625',
  goldBright: '#EFC040',
  goldFaint:  'rgba(211,166,37,0.12)',
  goldMid:    'rgba(211,166,37,0.22)',
  parchment:  '#F4E8C1',
  parchmentDim: '#C4A86A',
  textMuted:  '#9A8870',
  textDim:    '#6B5D48',
  border:     '#3D3428',
  borderGold: 'rgba(211,166,37,0.25)',
  green:      '#2D6A4F',
  greenFaint: 'rgba(45,106,79,0.15)',
  amber:      '#C8860A',
  amberFaint: 'rgba(200,134,10,0.12)',
  feedBg:     '#1A1510',
  panelBg:    '#181410',
}

const MONO: CSSProperties = {
  fontFamily: "'SF Mono','Fira Code',Menlo,Monaco,'Courier New',monospace",
}

const SERIF: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif" }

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

function Avatar({ id, size = 32 }: { id: string; size?: number }) {
  const m = getMember(id)
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: m?.color ?? G.red,
      border: `1.5px solid ${G.gold}`,
      color: G.parchment, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.round(size * 0.36), fontWeight: 700, flexShrink: 0, userSelect: 'none',
    }}>{id}</div>
  )
}

function AvatarStack({ ids, size = 22 }: { ids: string[]; size?: number }) {
  return (
    <div style={{ display: 'flex' }}>
      {ids.map((id, i) => (
        <div key={id} style={{ marginLeft: i > 0 ? -7 : 0, zIndex: ids.length - i }}>
          <Avatar id={id} size={size} />
        </div>
      ))}
    </div>
  )
}

function Pill({ children, tone = 'neutral', sm }: { children: React.ReactNode; tone?: PillTone; sm?: boolean }) {
  const styles: Record<PillTone, { bg: string; col: string; bdr: string }> = {
    neutral: { bg: 'rgba(255,255,255,0.05)', col: G.textMuted,       bdr: G.border       },
    success: { bg: G.greenFaint,              col: '#4ADE80',          bdr: 'rgba(45,106,79,0.4)' },
    info:    { bg: 'rgba(59,130,246,0.12)',   col: '#93C5FD',          bdr: 'rgba(59,130,246,0.3)' },
    warning: { bg: G.amberFaint,              col: G.amber,            bdr: 'rgba(200,134,10,0.35)' },
    gold:    { bg: G.goldFaint,               col: G.goldBright,       bdr: G.borderGold   },
    red:     { bg: 'rgba(116,0,1,0.2)',      col: '#FCA5A5',          bdr: 'rgba(116,0,1,0.4)' },
  }
  const s = styles[tone]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: sm ? '1px 7px' : '2px 9px', borderRadius: 12,
      fontSize: sm ? 10 : 11, fontWeight: 500,
      background: s.bg, color: s.col, border: `1px solid ${s.bdr}`, whiteSpace: 'nowrap',
    }}>{children}</span>
  )
}

function Badge({ n, color = G.red }: { n: number; color?: string }) {
  if (n <= 0) return null
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      minWidth: 17, height: 16, padding: '0 5px', borderRadius: 8,
      background: color, color: G.parchment, fontSize: 9, fontWeight: 700,
    }}>{n}</span>
  )
}

type BtnVariant = 'gold' | 'ghost' | 'green' | 'outline'
function Btn({ children, variant = 'outline', onClick, sm, style, disabled }: {
  children: React.ReactNode; variant?: BtnVariant
  onClick?: () => void; sm?: boolean; style?: CSSProperties; disabled?: boolean
}) {
  const variants: Record<BtnVariant, CSSProperties> = {
    gold:    { background: G.gold, color: G.stoneDeep, border: 'none', fontWeight: 600 },
    green:   { background: G.green, color: '#fff', border: 'none', fontWeight: 600 },
    ghost:   { background: 'transparent', color: G.textMuted, border: `1px solid ${G.border}` },
    outline: { background: 'rgba(255,255,255,0.04)', color: G.parchment, border: `1px solid ${G.border}` },
  }
  return (
    <button className="action-btn" onClick={onClick} disabled={disabled} style={{
      padding: sm ? '4px 11px' : '6px 14px', borderRadius: 6,
      fontSize: sm ? 11 : 12, cursor: disabled ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
      opacity: disabled ? 0.5 : 1,
      ...variants[variant], ...style,
    }}>{children}</button>
  )
}

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 12px 6px', marginTop: 14,
    }}>
      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim }}>
        {children}
      </span>
      {action}
    </div>
  )
}

function PlusBtn({ onClick }: { onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{
      border: 'none', background: 'transparent', cursor: 'pointer',
      color: G.gold, fontSize: 16, lineHeight: 1, padding: 0, opacity: 0.7,
    }}>+</button>
  )
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ padding: '8px 12px', fontSize: 12, color: G.textDim, fontStyle: 'italic' }}>
      {children}
    </div>
  )
}

// ── Left Nav ───────────────────────────────────────────────────────────

const NAV = [
  { id: 'pull-requests', title: 'Pull Requests', badge: true,
    icon: <><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 9v12"/><path d="M18 15V9a6 6 0 0 0-6-6H9"/></> },
  { id: 'rooms',   title: 'Rooms',
    icon: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></> },
  { id: 'calendar', title: 'Calendar',
    icon: <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></> },
  { id: 'shoutouts', title: 'Kudos',
    icon: <><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></> },
]

function LeftNav({ active, setActive, shoutoutsToYou }: {
  active: string; setActive: (id: string) => void; shoutoutsToYou: number
}) {
  return (
    <nav className="castle-bg" style={{
      width: 52, display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '14px 0 12px', flexShrink: 0,
      borderRight: `1px solid ${G.border}`,
    }}>
      {/* Gryffindor crest logo */}
      <div style={{
        width: 34, height: 34, borderRadius: 8,
        background: `linear-gradient(145deg, ${G.red} 0%, ${G.burgundy} 100%)`,
        border: `1.5px solid ${G.gold}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16, flexShrink: 0,
        boxShadow: '0 2px 8px rgba(116,0,1,0.4)',
      }}>
        <span style={{ ...SERIF, color: G.goldBright, fontWeight: 900, fontSize: 15, letterSpacing: '-1px' }}>CR</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {NAV.map(item => (
          <div key={item.id} style={{ position: 'relative' }}>
            <button title={item.title} className="nav-btn"
              onClick={() => setActive(item.id)} style={{
                width: 38, height: 38, borderRadius: 8, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: active === item.id ? G.goldMid : 'transparent',
                color: active === item.id ? G.goldBright : G.textDim,
              }}>
              <Svg size={16}>{item.icon}</Svg>
            </button>
            {item.id === 'pull-requests' && item.badge && OPEN_PRS.length > 0 && (
              <div style={{
                position: 'absolute', top: 4, right: 4,
                width: 7, height: 7, borderRadius: '50%', background: G.green,
              }} />
            )}
            {item.id === 'shoutouts' && shoutoutsToYou > 0 && (
              <div style={{
                position: 'absolute', top: 4, right: 4,
                width: 7, height: 7, borderRadius: '50%', background: G.amber,
              }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />
      <button title="Settings" className="nav-btn" style={{
        width: 38, height: 38, borderRadius: 8, border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'transparent', color: G.textDim, marginBottom: 10,
      }}>
        <Svg size={15}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></Svg>
      </button>
      <Avatar id={currentUser.id} size={30} />
    </nav>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────

function Sidebar({
  activeRoom, setActiveRoom, activeTableId, setActiveTableId,
  tables, onOpenCreateTable, onSelectTable, onSelectRoom, taskDone, setTaskDone,
  feed, meets,
}: {
  activeRoom: RoomId
  setActiveRoom: (id: RoomId) => void
  activeTableId: string | null
  setActiveTableId: (id: string | null) => void
  tables: Table[]
  onOpenCreateTable: () => void
  onSelectTable: (id: string) => void
  onSelectRoom: (id: RoomId) => void
  taskDone: Record<string, boolean>
  setTaskDone: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  feed: FeedItem[]
  meets: Meet[]
}) {
  return (
    <div className="castle-bg" style={{
      width: 228, flexShrink: 0, display: 'flex', flexDirection: 'column',
      borderRight: `1px solid ${G.border}`,
    }}>
      {/* Header */}
      <div style={{ padding: '16px 14px 12px', borderBottom: `1px solid ${G.border}` }}>
        <div style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment, letterSpacing: '-0.3px' }}>
          {WORKSPACE.name}
        </div>
        <div style={{ fontSize: 11, color: G.textMuted, marginTop: 3 }}>{WORKSPACE.subtitle}</div>
      </div>

      <div className="scroll-dark" style={{ flex: 1, padding: '4px 8px 12px' }}>
        {/* Rooms */}
        <SectionLabel>ROOMS</SectionLabel>
        {ROOMS.map(room => {
          const isActive = !activeTableId && activeRoom === room.id
          return (
            <button key={room.id} className="room-btn" onClick={() => onSelectRoom(room.id)} style={{
              display: 'flex', alignItems: 'center', gap: 7, width: '100%',
              padding: '6px 12px', border: 'none', borderRadius: 6, cursor: 'pointer', textAlign: 'left',
              marginBottom: 2,
              background: isActive ? G.goldMid : 'transparent',
              borderLeft: isActive ? `2px solid ${G.gold}` : '2px solid transparent',
              color: isActive ? G.parchment : G.textMuted, fontSize: 13,
            }}>
              <span style={{ color: G.textDim, fontWeight: 300 }}>#</span>
              <span style={{ flex: 1 }}>{room.label}</span>
              {room.id !== 'general' && getRoomBadgeCount(room.id, feed, meets) > 0 && (
                <Badge n={getRoomBadgeCount(room.id, feed, meets)} color={room.id === 'help' ? G.amber : G.green} />
              )}
            </button>
          )
        })}

        {/* Tables */}
        <SectionLabel action={<PlusBtn onClick={onOpenCreateTable} />}>TABLES</SectionLabel>
        {tables.length === 0 ? (
          <EmptyHint>No tables yet</EmptyHint>
        ) : (
          tables.map(table => {
            const isActive = activeTableId === table.id
            return (
            <button key={table.id} type="button" className="room-btn" onClick={() => onSelectTable(table.id)} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', width: '100%',
              borderRadius: 6, marginBottom: 2, cursor: 'pointer', textAlign: 'left',
              border: 'none',
              background: isActive ? G.goldMid : 'transparent',
              borderLeft: isActive ? `2px solid ${G.gold}` : '2px solid transparent',
              color: isActive ? G.parchment : G.textMuted,
            }}>
              <Svg size={13}><rect x="3" y="3" width="18" height="18" rx="2"/></Svg>
              <span style={{ flex: 1, fontSize: 13 }}>{table.label}</span>
              <AvatarStack ids={table.memberIds} size={20} />
            </button>
            )
          })
        )}

        {/* My tasks */}
        <SectionLabel>MY TASKS</SectionLabel>
        <SidebarTasks taskDone={taskDone} setTaskDone={setTaskDone} />
      </div>

      <div style={{
        padding: '12px 14px', borderTop: `1px solid ${G.border}`,
        display: 'flex', alignItems: 'center', gap: 10,
        background: 'rgba(0,0,0,0.2)',
      }}>
        <Avatar id={currentUser.id} size={32} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: G.parchment }}>{currentUser.name}</div>
          <div style={{ fontSize: 11, color: G.textMuted }}>{currentUser.role}</div>
        </div>
      </div>
    </div>
  )
}

function SidebarTasks({ taskDone, setTaskDone }: {
  taskDone: Record<string, boolean>
  setTaskDone: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
}) {
  const allTasks = useMemo(() => [...TASKS, ...getReviewTasks()], [])
  return (
    <div style={{ padding: '0 4px' }}>
      {allTasks.length === 0 ? (
        <EmptyHint>No tasks yet</EmptyHint>
      ) : (
        allTasks.map(task => {
        const isDone = taskDone[task.id] ?? task.doneByDefault
        return (
          <div key={task.id} style={{
            display: 'flex', gap: 8, padding: '6px 8px', borderRadius: 6, marginBottom: 2,
          }}>
            <button className="check-box" onClick={() => setTaskDone(d => ({ ...d, [task.id]: !isDone }))} style={{
              width: 14, height: 14, marginTop: 2, flexShrink: 0,
              borderRadius: 3, border: `1.5px solid ${isDone ? G.green : G.border}`,
              background: isDone ? G.green : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {isDone && <span style={{ color: '#fff', fontSize: 8, fontWeight: 700 }}>✓</span>}
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 12, color: isDone ? G.textDim : G.parchment,
                textDecoration: isDone ? 'line-through' : 'none', marginBottom: 3,
              }}>{task.label}</div>
              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                <Pill tone={task.sourceTone} sm>{task.source}</Pill>
                {task.due && <span style={{ fontSize: 10, color: G.textDim }}>{task.due}</span>}
              </div>
            </div>
          </div>
        )
      })
      )}
    </div>
  )
}

// ── Feed cards ─────────────────────────────────────────────────────────

function SessionBuildCard({ item, voted, onVote }: { item: FeedItem; voted: boolean; onVote: () => void }) {
  return (
    <div className="card-hover" style={{
      marginTop: 10, borderRadius: 8, overflow: 'hidden',
      border: `1px solid ${G.border}`, background: G.stoneMid,
    }}>
      <div style={{ padding: '10px 14px 6px', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600, fontSize: 13, color: G.parchment, flex: 1 }}>{item.projectTitle}</span>
        {item.tags?.map(tag => (
          <Pill key={tag} tone={tag === 'live' ? 'success' : 'neutral'} sm>{tag}</Pill>
        ))}
      </div>
      <div style={{ padding: '0 14px 8px' }}>
        <span style={{ fontSize: 12.5, color: G.textMuted, fontStyle: 'italic' }}>{item.pitch}</span>
      </div>
      <div style={{ padding: '8px 14px 10px', borderTop: `1px solid ${G.border}`, display: 'flex', gap: 8 }}>
        <Btn variant={voted ? 'gold' : 'outline'} sm onClick={onVote}>
          {voted ? `↑ voted · ${(item.baseVotes ?? 0) + 1}` : `↑ vote · ${item.baseVotes ?? 0}`}
        </Btn>
        <Btn variant="ghost" sm>view live</Btn>
      </div>
    </div>
  )
}

function TableCard({ item }: { item: FeedItem }) {
  return (
    <div className="card-hover" style={{
      marginTop: 10, borderRadius: 8, overflow: 'hidden',
      border: `1px solid ${G.borderGold}`, background: G.stoneMid,
    }}>
      <div style={{ padding: '12px 14px' }}>
        <div style={{ fontWeight: 600, fontSize: 13.5, color: G.parchment, marginBottom: 8 }}>
          {item.tableLabel}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <AvatarStack ids={item.tableMemberIds ?? []} size={26} />
          <span style={{ fontSize: 12, color: G.textMuted }}>
            {(item.tableMemberIds ?? []).length} in table
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="gold" sm>join table</Btn>
          <Btn variant="ghost" sm>view</Btn>
        </div>
      </div>
    </div>
  )
}

function MeetCard({ item }: { item: FeedItem }) {
  return (
    <div className="card-hover" style={{
      marginTop: 10, borderRadius: 8, overflow: 'hidden',
      border: `1px solid rgba(45,106,79,0.4)`, background: G.greenFaint,
    }}>
      <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8, background: G.green,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Svg size={18}><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></Svg>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: G.parchment }}>{item.meetLabel}</div>
          <div style={{ fontSize: 11, color: '#4ADE80', marginTop: 2 }}>
            {item.meetCount ? `${item.meetCount} invited` : 'live now'}
          </div>
          {item.invitedMemberIds && item.invitedMemberIds.length > 0 && (
            <div style={{ fontSize: 11, color: G.textMuted, marginTop: 4 }}>
              Notified {item.invitedMemberIds.map(id => getMember(id)?.name ?? id).join(', ')}
            </div>
          )}
        </div>
        {item.meetLink ? (
          <Btn variant="green" sm onClick={() => window.open(item.meetLink, '_blank', 'noopener,noreferrer')}>join</Btn>
        ) : (
          <Btn variant="green" sm>join</Btn>
        )}
      </div>
    </div>
  )
}

function ShoutoutCard({ item }: { item: FeedItem }) {
  const target = getMember(item.shoutoutTargetId ?? '')
  return (
    <div className="card-hover" style={{
      marginTop: 10, borderRadius: 8, overflow: 'hidden',
      border: `1px solid rgba(200,134,10,0.35)`, background: G.amberFaint,
    }}>
      <div style={{ padding: '12px 14px' }}>
        <Pill tone="gold" sm>shoutout</Pill>
        <div style={{ fontWeight: 600, fontSize: 13.5, color: G.parchment, marginTop: 8 }}>
          {target?.name ?? 'member'}
        </div>
        <div style={{ fontSize: 12.5, color: G.textMuted, marginTop: 4 }}>{item.shoutoutReason}</div>
      </div>
    </div>
  )
}

// ── Main Feed ──────────────────────────────────────────────────────────

function HelpThreadCard({ item, replyCount, onClick }: {
  item: FeedDisplayItem
  replyCount: number
  onClick: () => void
}) {
  const author = getMember(item.authorId)
  return (
    <button type="button" className="card-hover" onClick={onClick} style={{
      display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer',
      borderRadius: 8, padding: '14px 16px', marginBottom: 10,
      border: `1px solid rgba(200,134,10,0.35)`, background: G.amberFaint,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {author && <Avatar id={author.id} size={28} />}
        <span style={{ fontWeight: 600, fontSize: 13, color: G.parchment }}>{author?.name}</span>
        <span style={{ fontSize: 11, color: G.textDim }}>{item.time}</span>
        {item.crossPostedFrom && <Pill tone="neutral" sm>from #{item.crossPostedFrom}</Pill>}
        <div style={{ flex: 1 }} />
        {replyCount > 0 && (
          <span style={{ fontSize: 11, color: G.goldBright }}>{replyCount} {replyCount === 1 ? 'reply' : 'replies'}</span>
        )}
      </div>
      <div style={{ fontSize: 13.5, color: G.parchmentDim, lineHeight: 1.5 }}>{item.content}</div>
      <div style={{ fontSize: 11, color: G.textMuted, marginTop: 10 }}>Click to view thread →</div>
    </button>
  )
}

function HelpThreadView({ threadId, feed, onBack, onReply, onMarkSolved }: {
  threadId: string
  feed: FeedItem[]
  onBack: () => void
  onReply: (content: string) => void
  onMarkSolved: () => void
}) {
  const [draft, setDraft] = useState('')
  const root = getThreadRoot(threadId, feed)
  const replies = getThreadReplies(threadId, feed)

  if (!root) return null

  const author = getMember(root.authorId)
  const canMarkSolved = root.authorId === currentUser.id && !root.helpSolved

  const submitReply = () => {
    const text = draft.trim()
    if (!text) return
    onReply(text)
    setDraft('')
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: G.feedBg }}>
      <div style={{
        height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${G.border}`, flexShrink: 0,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.feedBg} 100%)`,
      }}>
        <button type="button" className="feed-action" onClick={onBack} style={{
          padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12,
          border: `1px solid ${G.border}`, background: 'transparent', color: G.textMuted,
        }}>← back</button>
        <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment }}>Help thread</span>
        <div style={{ flex: 1 }} />
        {canMarkSolved && (
          <Btn variant="green" sm onClick={onMarkSolved}>Mark solved</Btn>
        )}
      </div>

      <div className="scroll-feed" style={{ flex: 1, padding: '16px 22px' }}>
        <div style={{
          borderRadius: 8, padding: '14px 16px', marginBottom: 16,
          border: `1px solid rgba(200,134,10,0.35)`, background: G.amberFaint,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {author && <Avatar id={author.id} size={32} />}
            <span style={{ fontWeight: 600, fontSize: 13.5, color: G.parchment }}>{author?.name}</span>
            <Pill tone="warning" sm>question</Pill>
            <span style={{ fontSize: 11, color: G.textDim, marginLeft: 'auto' }}>{root.time}</span>
          </div>
          <div style={{ fontSize: 14, color: G.parchmentDim, lineHeight: 1.55 }}>{root.content}</div>
        </div>

        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, marginBottom: 10 }}>
          REPLIES · {replies.length}
        </div>
        {replies.length === 0 ? (
          <EmptyHint>No replies yet — be the first to help</EmptyHint>
        ) : (
          replies.map(reply => {
            const replyAuthor = getMember(reply.authorId)
            return (
              <div key={reply.id} style={{
                display: 'flex', gap: 12, padding: '12px 0',
                borderBottom: `1px solid ${G.border}`,
              }}>
                {replyAuthor && <Avatar id={replyAuthor.id} size={32} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: G.parchment }}>{replyAuthor?.name}</span>
                    <span style={{ fontSize: 11, color: G.textDim }}>{reply.time}</span>
                    <Pill tone="neutral" sm>posted in #general</Pill>
                  </div>
                  <div style={{ fontSize: 13.5, color: G.parchmentDim, lineHeight: 1.5 }}>{reply.content}</div>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div style={{ padding: '10px 20px 14px', borderTop: `1px solid ${G.border}`, flexShrink: 0, background: G.stoneMid }}>
        <div style={{
          display: 'flex', alignItems: 'flex-end', gap: 8,
          padding: '8px 14px', borderRadius: 8,
          border: `1px solid ${G.border}`, background: G.stone,
        }}>
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="Reply to this thread — posts to #general…"
            rows={2}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitReply() } }}
            style={{
              flex: 1, fontSize: 13, color: G.parchment, background: 'transparent',
              border: 'none', outline: 'none', resize: 'none', fontFamily: 'inherit',
            }}
          />
          <Btn variant="gold" sm onClick={submitReply} disabled={!draft.trim()}>Reply</Btn>
        </div>
      </div>
    </div>
  )
}

function FeedMessage({ item, voted, onVote, feed, meets, onOpenHelpThread }: {
  item: FeedDisplayItem
  voted: boolean
  onVote: () => void
  feed: FeedItem[]
  meets: Meet[]
  onOpenHelpThread?: (threadId: string) => void
}) {
  const author = getMember(item.authorId)
  if (!author) return null

  const threadRoot = item.threadId ? getThreadRoot(item.threadId, feed) : undefined
  const sessionWindow = getSessionWindow(item, meets)
  const now = new Date()
  const sessionLive = sessionWindow && sessionWindow.start <= now && sessionWindow.end > now
  const sessionUpcoming = sessionWindow && sessionWindow.start > now

  return (
    <div style={{ display: 'flex', gap: 12, padding: '14px 0', borderBottom: `1px solid ${G.border}` }}>
      <Avatar id={author.id} size={36} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: 13.5, color: G.parchment }}>{author.name}</span>
          <span style={{ fontSize: 11, color: G.textDim }}>{item.time}</span>
          {item.crossPostedFrom && (
            <Pill tone="neutral" sm>from #{item.crossPostedFrom}</Pill>
          )}
          {item.roomId === 'help' && !item.crossPostedFrom && (
            <Pill tone="warning" sm>help</Pill>
          )}
          {sessionLive && <Pill tone="success" sm>live</Pill>}
          {sessionUpcoming && <Pill tone="gold" sm>upcoming</Pill>}
        </div>

        {item.threadId && threadRoot && (
          <div style={{
            marginBottom: 10, padding: '10px 12px', borderRadius: 6,
            borderLeft: `3px solid ${G.amber}`,
            background: 'rgba(200,134,10,0.08)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Pill tone="warning" sm>reply · help</Pill>
              {onOpenHelpThread && (
                <button type="button" className="feed-action" onClick={() => onOpenHelpThread(item.threadId!)}
                  style={{
                    padding: 0, border: 'none', background: 'none', cursor: 'pointer',
                    fontSize: 11, color: G.goldBright, textDecoration: 'underline',
                  }}>
                  view thread
                </button>
              )}
            </div>
            <div style={{ fontSize: 11, color: G.textMuted, lineHeight: 1.4 }}>
              Re: {threadRoot.content}
            </div>
          </div>
        )}

        {item.content && (
          <span style={{ fontSize: 13.5, color: G.parchmentDim, lineHeight: 1.55, display: 'block' }}>
            {item.content}
          </span>
        )}
        {item.reactions && (
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            {item.reactions.map(r => <Pill key={r} sm>{r}</Pill>)}
          </div>
        )}
        {item.cardType === 'session-build' && <SessionBuildCard item={item} voted={voted} onVote={onVote} />}
        {item.cardType === 'table'       && <TableCard item={item} />}
        {item.cardType === 'meet'        && <MeetCard item={item} />}
        {item.cardType === 'shoutout'    && <ShoutoutCard item={item} />}
      </div>
    </div>
  )
}

function MainFeed({ room, feed, meets, voted, onVote, onOpenShoutoutForm, onOpenMeetForm, activeHelpThreadId, onSelectHelpThread, onBackFromHelpThread, onHelpReply, onMarkHelpSolved, onOpenHelpThreadFromGeneral }: {
  room: RoomId
  feed: FeedItem[]
  meets: Meet[]
  voted: boolean
  onVote: () => void
  onOpenShoutoutForm: () => void
  onOpenMeetForm: () => void
  activeHelpThreadId: string | null
  onSelectHelpThread: (id: string) => void
  onBackFromHelpThread: () => void
  onHelpReply: (threadId: string, content: string) => void
  onMarkHelpSolved: (threadId: string) => void
  onOpenHelpThreadFromGeneral: (threadId: string) => void
}) {
  if (room === 'help' && activeHelpThreadId) {
    return (
      <HelpThreadView
        threadId={activeHelpThreadId}
        feed={feed}
        onBack={onBackFromHelpThread}
        onReply={content => onHelpReply(activeHelpThreadId, content)}
        onMarkSolved={() => onMarkHelpSolved(activeHelpThreadId)}
      />
    )
  }

  const items = getFeedForRoom(room, feed, meets)

  const emptyHint = room === 'sessions'
    ? 'No upcoming sessions — start one in #general or schedule from the calendar.'
    : room === 'help'
    ? 'No open help requests — ask a question in #general or post in #help.'
    : 'No messages yet — be the first to speak.'

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: G.feedBg }}>
      {/* Feed header */}
      <div style={{
        height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${G.border}`, flexShrink: 0,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.feedBg} 100%)`,
      }}>
        <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment }}># {room}</span>
        <div style={{ width: 1, height: 14, background: G.border }} />
        <span style={{ fontSize: 12, color: G.textMuted }}>{IN_ROOM_COUNT()} in the room</span>
        <div style={{ flex: 1 }} />
        {[
          { label: 'Meet', icon: <><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></>, action: onOpenMeetForm },
          { label: 'shoutout', icon: <><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></>, action: onOpenShoutoutForm },
        ].map(btn => (
          <button key={btn.label} className="feed-action" onClick={btn.action} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '5px 12px', borderRadius: 16, cursor: 'pointer',
            border: `1px solid ${G.border}`, background: 'transparent',
            color: G.textMuted, fontSize: 12,
          }}>
            <Svg size={13}>{btn.icon}</Svg>
            {btn.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="scroll-feed" style={{ flex: 1, padding: '0 22px 16px' }}>
        <div style={{ textAlign: 'center', padding: '14px 0 6px' }}>
          <span style={{ fontSize: 10, color: G.textDim, letterSpacing: '0.1em' }}>TODAY</span>
        </div>
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: G.textDim, fontSize: 13 }}>
            {emptyHint}
          </div>
        ) : room === 'help' ? (
          items.map(item => (
            <HelpThreadCard
              key={item.id}
              item={item}
              replyCount={getThreadReplies(item.id, feed).length}
              onClick={() => onSelectHelpThread(item.id)}
            />
          ))
        ) : (
          items.map(item => (
            <FeedMessage
              key={item.id}
              item={item}
              voted={voted}
              onVote={onVote}
              feed={feed}
              meets={meets}
              onOpenHelpThread={onOpenHelpThreadFromGeneral}
            />
          ))
        )}
      </div>

      {/* Message input */}
      <div style={{
        padding: '10px 20px 14px', borderTop: `1px solid ${G.border}`, flexShrink: 0,
        background: G.stoneMid,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px', borderRadius: 8,
          border: `1px solid ${G.border}`, background: G.stone,
        }}>
          <span style={{ flex: 1, fontSize: 13, color: G.textDim }}>
            say something to the room...
          </span>
          {[
            { title: 'Start table', onClick: undefined as (() => void) | undefined, icon: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></> },
            { title: 'Meet', onClick: onOpenMeetForm, icon: <><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></> },
            { title: 'Attach', onClick: undefined, icon: <><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></> },
            { title: 'Send', onClick: undefined, icon: <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22,2 15,22 11,13 2,9"/></> },
          ].map(btn => (
            <button key={btn.title} title={btn.title} className="nav-btn" onClick={btn.onClick} style={{
              width: 30, height: 30, borderRadius: 6, border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: btn.title === 'Send' ? G.gold : 'transparent',
              color: btn.title === 'Send' ? G.stoneDeep : G.textDim,
            }}>
              <Svg size={14}>{btn.icon}</Svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function KudosCard({ shoutout }: { shoutout: Shoutout }) {
  const from = getMember(shoutout.fromId)
  const to = getMember(shoutout.toId)
  return (
    <div className="card-hover" style={{
      borderRadius: 8, padding: '14px 16px', marginBottom: 10,
      border: `1px solid rgba(200,134,10,0.35)`, background: G.amberFaint,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Svg size={14}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></Svg>
        <Pill tone="gold" sm>kudos</Pill>
        <span style={{ fontSize: 11, color: G.textDim, marginLeft: 'auto' }}>{shoutout.time}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        {from && <Avatar id={from.id} size={28} />}
        <span style={{ fontSize: 12, color: G.textMuted }}>→</span>
        {to && <Avatar id={to.id} size={28} />}
        <span style={{ fontSize: 13, color: G.parchment }}>
          <span style={{ fontWeight: 600 }}>{from?.name}</span>
          {' shouted out '}
          <span style={{ fontWeight: 600, color: G.goldBright }}>{to?.name}</span>
        </span>
      </div>
      <div style={{ fontSize: 13, color: G.parchmentDim, lineHeight: 1.5, fontStyle: 'italic' }}>
        "{shoutout.reason}"
      </div>
    </div>
  )
}

type ShoutoutFilter = 'all' | 'to-you' | 'from-you'

function RoomMeetModal({ open, onClose, onStart }: {
  open: boolean
  onClose: () => void
  onStart: (link: string, memberIds: string[]) => void
}) {
  const [link, setLink] = useState('')
  const [selected, setSelected] = useState<string[]>([])

  if (!open) return null

  const pickable = MEMBERS.filter(m => m.id !== currentUser.id)
  const canSubmit = link.trim().length > 0 && selected.length > 0

  const handleClose = () => {
    setLink('')
    setSelected([])
    onClose()
  }

  const handleStart = () => {
    if (!canSubmit) return
    onStart(link.trim(), selected)
    setLink('')
    setSelected([])
    onClose()
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="room-meet-title" onClick={handleClose} style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(10, 8, 6, 0.72)', padding: 24,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 420, borderRadius: 10, padding: '22px 24px',
        border: `1px solid ${G.borderGold}`,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.stone} 100%)`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <Svg size={18}><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></Svg>
          <span id="room-meet-title" style={{ ...SERIF, fontWeight: 700, fontSize: 16, color: G.parchment }}>
            Start a meet
          </span>
          <button type="button" aria-label="Close" onClick={handleClose} style={{
            marginLeft: 'auto', width: 28, height: 28, borderRadius: 6, cursor: 'pointer',
            border: `1px solid ${G.border}`, background: 'transparent', color: G.textMuted,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, lineHeight: 1,
          }}>×</button>
        </div>

        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
          Meeting link
        </label>
        <input
          value={link}
          onChange={e => setLink(e.target.value)}
          placeholder="https://meet.google.com/…"
          autoFocus
          style={{
            width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 13, marginBottom: 14,
            background: G.stone, color: G.parchment, border: `1px solid ${G.border}`, boxSizing: 'border-box',
          }}
        />

        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
          Invite members
        </label>
        <select
          multiple
          value={selected}
          onChange={e => setSelected(Array.from(e.target.selectedOptions, o => o.value))}
          style={{
            width: '100%', minHeight: 120, padding: '8px 10px', borderRadius: 6, fontSize: 12,
            background: G.stone, color: G.parchment, border: `1px solid ${G.border}`,
          }}
        >
          {pickable.map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <div style={{ fontSize: 10, color: G.textDim, marginTop: 6, marginBottom: 18 }}>
          Hold ⌘ or Ctrl to select multiple members
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn variant="ghost" sm onClick={handleClose}>Cancel</Btn>
          <Btn variant="gold" sm onClick={handleStart} disabled={!canSubmit}>Start meet</Btn>
        </div>
      </div>
    </div>
  )
}

function ShoutoutModal({ open, onClose, onGive }: {
  open: boolean
  onClose: () => void
  onGive: (toId: string, reason: string) => void
}) {
  const [toId, setToId] = useState('')
  const [reason, setReason] = useState('')

  if (!open) return null

  const pickable = MEMBERS.filter(m => m.id !== currentUser.id)

  const handleClose = () => {
    setToId('')
    setReason('')
    onClose()
  }

  const handleGive = () => {
    if (!toId || !reason.trim()) return
    onGive(toId, reason.trim())
    setToId('')
    setReason('')
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shoutout-modal-title"
      onClick={handleClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(10, 8, 6, 0.72)', padding: 24,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 420,
          borderRadius: 10, padding: '22px 24px',
          border: `1px solid ${G.borderGold}`,
          background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.stone} 100%)`,
          boxShadow: '0 24px 48px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <Svg size={18}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></Svg>
          <span id="shoutout-modal-title" style={{ ...SERIF, fontWeight: 700, fontSize: 16, color: G.parchment }}>
            Give kudos
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={handleClose}
            style={{
              marginLeft: 'auto', width: 28, height: 28, borderRadius: 6, cursor: 'pointer',
              border: `1px solid ${G.border}`, background: 'transparent', color: G.textMuted,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, lineHeight: 1,
            }}
          >×</button>
        </div>

        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
          Shout out to
        </label>
        <select
          value={toId}
          onChange={e => setToId(e.target.value)}
          style={{
            width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 12, marginBottom: 14,
            background: G.stone, color: G.parchment, border: `1px solid ${G.border}`,
          }}
        >
          <option value="">Choose a member…</option>
          {pickable.map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
          Reason
        </label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="What did they do? Be specific…"
          rows={4}
          autoFocus
          style={{
            width: '100%', padding: '10px 12px', borderRadius: 6, fontSize: 13,
            background: G.stone, color: G.parchment, border: `1px solid ${G.border}`,
            resize: 'vertical', marginBottom: 18, fontFamily: 'inherit',
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn variant="ghost" sm onClick={handleClose}>Cancel</Btn>
          <Btn variant="gold" sm onClick={handleGive} disabled={!toId || !reason.trim()}>
            Send kudos ♥
          </Btn>
        </div>
      </div>
    </div>
  )
}

function ShoutoutsView({ shoutouts, onOpenForm }: {
  shoutouts: Shoutout[]
  onOpenForm: () => void
}) {
  const [filter, setFilter] = useState<ShoutoutFilter>('all')

  const filtered = shoutouts.filter(s => {
    if (filter === 'to-you')   return s.toId === currentUser.id
    if (filter === 'from-you') return s.fromId === currentUser.id
    return true
  })

  const filters: { id: ShoutoutFilter; label: string }[] = [
    { id: 'all',      label: 'all' },
    { id: 'to-you',   label: 'to you' },
    { id: 'from-you', label: 'from you' },
  ]

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: G.feedBg }}>
      <div style={{
        height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${G.border}`, flexShrink: 0,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.feedBg} 100%)`,
      }}>
        <Svg size={16}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></Svg>
        <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment }}>Kudos</span>
        <div style={{ width: 1, height: 14, background: G.border }} />
        <span style={{ fontSize: 12, color: G.textMuted }}>{shoutouts.length} shoutouts</span>
        <div style={{ flex: 1 }} />
        <button className="feed-action" onClick={onOpenForm} style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '5px 14px', borderRadius: 16, cursor: 'pointer',
          border: `1px solid ${G.borderGold}`, background: G.goldFaint,
          color: G.goldBright, fontSize: 12, fontWeight: 600,
        }}>
          <Svg size={13}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></Svg>
          Give kudos
        </button>
      </div>

      <div className="scroll-feed" style={{ flex: 1, padding: '20px 24px' }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {filters.map(f => (
            <button key={f.id} className="feed-action" onClick={() => setFilter(f.id)} style={{
              padding: '5px 14px', borderRadius: 16, cursor: 'pointer', fontSize: 11,
              fontWeight: 600, letterSpacing: '0.04em',
              border: `1px solid ${filter === f.id ? G.gold : G.border}`,
              background: filter === f.id ? G.goldMid : 'transparent',
              color: filter === f.id ? G.goldBright : G.textMuted,
            }}>{f.label}</button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyHint>
            {filter === 'all' ? 'No shoutouts yet — click Give kudos to send one'
              : filter === 'to-you' ? 'No shoutouts directed at you yet'
              : "You haven't given any shoutouts yet"}
          </EmptyHint>
        ) : (
          filtered.map(s => <KudosCard key={s.id} shoutout={s} />)
        )}
      </div>
    </div>
  )
}

// ── Pull Requests (main view) ──────────────────────────────────────────

function OpenPRCard({ pr }: { pr: typeof OPEN_PRS[number] }) {
  const author = getMember(pr.authorId)
  return (
    <div className="card-hover" style={{
      borderRadius: 8, padding: '14px 16px', marginBottom: 10,
      border: `1px solid ${G.border}`, background: G.stoneMid,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        {author && <Avatar id={author.id} size={32} />}
        <div>
          <div style={{ fontWeight: 600, fontSize: 13.5, color: G.parchment }}>
            {author?.name} opened a PR
          </div>
          <div style={{ fontSize: 11, color: G.textDim, marginTop: 2 }}>needs your review</div>
        </div>
      </div>
      <div style={{
        ...MONO, fontSize: 11, padding: '4px 9px', borderRadius: 4,
        background: G.stone, color: G.parchmentDim,
        border: `1px solid ${G.border}`, display: 'inline-block', marginBottom: 8,
      }}>
        {pr.branch}
      </div>
      <div style={{ fontSize: 12, color: pr.status === 'ready' ? '#4ADE80' : G.amber, marginBottom: 12 }}>
        {pr.statusLabel}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Btn variant="outline" sm>review</Btn>
        <Btn variant="gold" sm>approve</Btn>
      </div>
    </div>
  )
}

function PullRequestsView() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: G.feedBg }}>
      <div style={{
        height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${G.border}`, flexShrink: 0,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.feedBg} 100%)`,
      }}>
        <Svg size={16}><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 9v12"/><path d="M18 15V9a6 6 0 0 0-6-6H9"/></Svg>
        <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment }}>Pull Requests</span>
        <div style={{ width: 1, height: 14, background: G.border }} />
        <span style={{ fontSize: 12, color: G.textMuted }}>
          {OPEN_PRS.length} open · {MERGED_PRS.length} merged
        </span>
      </div>

      <div className="scroll-feed" style={{ flex: 1, padding: '20px 24px' }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, marginBottom: 12 }}>
          OPEN
        </div>
        {OPEN_PRS.length === 0 ? (
          <EmptyHint>No open pull requests</EmptyHint>
        ) : (
          OPEN_PRS.map(pr => <OpenPRCard key={pr.id} pr={pr} />)
        )}

        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, margin: '24px 0 12px' }}>
          MERGED
        </div>
        {MERGED_PRS.length === 0 ? (
          <EmptyHint>No merged pull requests yet</EmptyHint>
        ) : (
          MERGED_PRS.map(m => (
            <div key={m.id} style={{
              borderRadius: 8, padding: '12px 16px', marginBottom: 8,
              border: `1px solid rgba(45,106,79,0.35)`, background: G.greenFaint,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ color: '#4ADE80', fontSize: 14 }}>✓</span>
              <span style={{ fontSize: 13, color: G.parchment, flex: 1 }}>{m.text}</span>
              <Pill tone="success" sm>merged</Pill>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ── Right panel (announcements + presence) ───────────────────────────

function RightPanel() {
  const inRoom = MEMBERS.filter(m => m.inRoom)
  const steppedOut = MEMBERS.filter(m => !m.inRoom)

  return (
    <div style={{
      width: 280, background: G.panelBg, flexShrink: 0,
      borderLeft: `1px solid ${G.border}`,
      display: 'flex', flexDirection: 'column',
    }}>
      <div className="scroll-dark" style={{ flex: 1, padding: '16px 14px 12px' }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, marginBottom: 10 }}>
            ANNOUNCEMENTS
          </div>
          {ANNOUNCEMENTS.map(a => {
            const author = getMember(a.authorId)
            return (
              <div key={a.id} className="card-hover" style={{
                borderRadius: 8, padding: '12px 14px',
                border: `1px solid rgba(200,134,10,0.3)`,
                background: G.amberFaint,
              }}>
                <Pill tone="gold" sm>announcement</Pill>
                <div style={{ fontSize: 13, color: G.parchment, lineHeight: 1.5, marginTop: 8 }}>
                  {a.text}
                </div>
                <div style={{ fontSize: 11, color: G.textDim, marginTop: 8 }}>
                  — {author?.name}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="scroll-dark" style={{ padding: '12px 14px', borderTop: `1px solid ${G.border}`, background: 'rgba(0,0,0,0.25)' }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, marginBottom: 8 }}>
          IN THE ROOM · {inRoom.length}
        </div>
        {inRoom.length === 0 ? (
          <EmptyHint>No one in the room yet</EmptyHint>
        ) : (
          inRoom.map(m => (
            <div key={m.id} className="presence-row" style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px',
            }}>
              <div style={{ position: 'relative' }}>
                <Avatar id={m.id} size={24} />
                <div style={{
                  position: 'absolute', bottom: -1, right: -1,
                  width: 8, height: 8, borderRadius: '50%', background: '#4ADE80',
                  border: `2px solid ${G.panelBg}`,
                }} />
              </div>
              <span style={{ fontSize: 12, color: G.parchment }}>{m.name}</span>
            </div>
          ))
        )}
        {inRoom.length > 0 && steppedOut.length > 0 && (
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, margin: '10px 0 6px' }}>
            STEPPED OUT · {steppedOut.length}
          </div>
        )}
        {inRoom.length > 0 && steppedOut.map(m => (
          <div key={m.id} className="presence-row" style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', opacity: 0.45,
          }}>
            <Avatar id={m.id} size={24} />
            <span style={{ fontSize: 12, color: G.textMuted }}>{m.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [activeNav,   setActiveNav]   = useState('rooms')
  const [activeRoom,  setActiveRoom]  = useState<RoomId>('general')
  const [activeTableId, setActiveTableId] = useState<string | null>(null)
  const [tables, setTables] = useState<Table[]>(TABLES)
  const [tableMessages, setTableMessages] = useState<Record<string, TableMessage[]>>(INITIAL_TABLE_MESSAGES)
  const [createTableOpen, setCreateTableOpen] = useState(false)
  const [addMembersTableId, setAddMembersTableId] = useState<string | null>(null)
  const [voted,       setVoted]       = useState(false)
  const [feed,        setFeed]        = useState<FeedItem[]>(FEED)
  const [activeHelpThreadId, setActiveHelpThreadId] = useState<string | null>(null)
  const [shoutouts,   setShoutouts]   = useState<Shoutout[]>(SHOUTOUTS)
  const [shoutoutFormOpen, setShoutoutFormOpen] = useState(false)
  const [meetFormOpen, setMeetFormOpen] = useState(false)
  const [meets, setMeets] = useState<Meet[]>([])
  const allTasks = useMemo(() => [...TASKS, ...getReviewTasks()], [])
  const [taskDone, setTaskDone] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(allTasks.map(t => [t.id, t.doneByDefault]))
  )

  const activeTable = tables.find(t => t.id === activeTableId) ?? null
  const addMembersTable = tables.find(t => t.id === addMembersTableId) ?? null
  const allMeets = useMemo(() => [...MEETS, ...meets], [meets])

  const nowTime = () => new Date().toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).toLowerCase()

  const appendTableMessage = (tableId: string, msg: TableMessage) => {
    setTableMessages(prev => ({
      ...prev,
      [tableId]: [...(prev[tableId] ?? []), msg],
    }))
  }

  const handleCreateTable = (label: string, memberIds: string[]) => {
    const id = `t-${Date.now()}`
    const members = [...new Set([currentUser.id, ...memberIds])]
    setTables(prev => [...prev, { id, label, memberIds: members }])
    setTableMessages(prev => ({ ...prev, [id]: [] }))
    setActiveTableId(id)
    setActiveNav('rooms')
  }

  const handleAddMembers = (tableId: string, memberIds: string[]) => {
    setTables(prev => prev.map(t => {
      if (t.id !== tableId) return t
      return { ...t, memberIds: [...new Set([...t.memberIds, ...memberIds])] }
    }))
    appendTableMessage(tableId, {
      id: `tm-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      content: `Added ${memberIds.map(id => getMember(id)?.name ?? id).join(', ')} to the table.`,
      kind: 'system',
    })
  }

  const handleTableSend = (tableId: string, content: string) => {
    appendTableMessage(tableId, {
      id: `tm-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      content,
      kind: 'message',
    })
  }

  const handleTableStartMeet = (table: Table, link: string) => {
    appendTableMessage(table.id, {
      id: `tm-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      content: '',
      kind: 'meet-live',
      meetLabel: `${table.label} meet`,
      meetLink: link,
    })
    const notified = table.memberIds.filter(id => id !== currentUser.id)
    if (notified.length > 0) {
      appendTableMessage(table.id, {
        id: `tm-${Date.now()}-n`,
        authorId: currentUser.id,
        time: nowTime(),
        content: `Meet link sent to ${notified.map(id => getMember(id)?.name ?? id).join(', ')}.`,
        kind: 'system',
      })
    }
  }

  const handleRoomMeet = (link: string, memberIds: string[]) => {
    const now = new Date()
    const end = new Date(now.getTime() + 60 * 60_000)
    setFeed(prev => [...prev, {
      id: `f-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      roomId: 'general',
      cardType: 'meet',
      meetLabel: 'Room meet',
      meetCount: memberIds.length,
      meetLink: link,
      meetStart: now.toISOString(),
      meetEnd: end.toISOString(),
      invitedMemberIds: memberIds,
    }])
  }

  const handleTableScheduleMeet = (table: Table, title: string, date: string, time: string, duration: number) => {
    const start = new Date(`${date}T${time}`)
    const end = new Date(start.getTime() + duration * 60_000)
    const meet: Meet = {
      id: `meet-${Date.now()}`,
      title: `${table.label}: ${title}`,
      start: start.toISOString(),
      end: end.toISOString(),
      hostId: currentUser.id,
    }
    setMeets(prev => [...prev, meet])
    appendTableMessage(table.id, {
      id: `tm-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      content: '',
      kind: 'meet-scheduled',
      meetLabel: title,
      meetTime: start.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
    })
  }

  const giveShoutout = (toId: string, reason: string) => {
    const time = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit', hour12: true,
    }).toLowerCase()
    setShoutouts(prev => [{
      id: `so-${Date.now()}`,
      fromId: currentUser.id,
      toId,
      reason,
      time,
    }, ...prev])
  }

  const handleHelpReply = (threadId: string, content: string) => {
    setFeed(prev => [...prev, {
      id: `f-${Date.now()}`,
      authorId: currentUser.id,
      time: nowTime(),
      roomId: 'general',
      content,
      threadId,
    }])
  }

  const handleMarkHelpSolved = (threadId: string) => {
    setFeed(prev => prev.map(item =>
      item.id === threadId ? { ...item, helpSolved: true } : item
    ))
    setActiveHelpThreadId(null)
  }

  const handleSelectRoom = (id: RoomId) => {
    setActiveTableId(null)
    setActiveRoom(id)
    setActiveHelpThreadId(null)
  }

  const handleOpenHelpThreadFromGeneral = (threadId: string) => {
    setActiveRoom('help')
    setActiveTableId(null)
    setActiveNav('rooms')
    setActiveHelpThreadId(threadId)
  }

  const shoutoutsToYou = shoutouts.filter(s => s.toId === currentUser.id).length

  const mainView = activeNav === 'pull-requests'
    ? <PullRequestsView />
    : activeNav === 'shoutouts'
    ? <ShoutoutsView shoutouts={shoutouts} onOpenForm={() => setShoutoutFormOpen(true)} />
    : activeNav === 'calendar'
    ? <CalendarView meets={meets} onAddMeet={m => setMeets(prev => [...prev, m])} taskDone={taskDone} />
    : activeNav === 'rooms'
    ? activeTable
      ? <TableView
          table={activeTable}
          messages={tableMessages[activeTable.id] ?? []}
          onSendMessage={c => handleTableSend(activeTable.id, c)}
          onStartMeet={link => handleTableStartMeet(activeTable, link)}
          onScheduleMeet={(title, date, time, dur) => handleTableScheduleMeet(activeTable, title, date, time, dur)}
          onAddMembers={() => setAddMembersTableId(activeTable.id)}
        />
      : <MainFeed
          room={activeRoom}
          feed={feed}
          meets={allMeets}
          voted={voted}
          onVote={() => setVoted(v => !v)}
          onOpenShoutoutForm={() => setShoutoutFormOpen(true)}
          onOpenMeetForm={() => setMeetFormOpen(true)}
          activeHelpThreadId={activeHelpThreadId}
          onSelectHelpThread={setActiveHelpThreadId}
          onBackFromHelpThread={() => setActiveHelpThreadId(null)}
          onHelpReply={handleHelpReply}
          onMarkHelpSolved={handleMarkHelpSolved}
          onOpenHelpThreadFromGeneral={handleOpenHelpThreadFromGeneral}
        />
    : (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: G.feedBg }}>
        <EmptyHint>Coming soon</EmptyHint>
      </div>
    )

  const isStandaloneView = activeNav === 'pull-requests' || activeNav === 'calendar' || activeNav === 'shoutouts'
  const hideSidebar = isStandaloneView
  const hideRightPanel = isStandaloneView || Boolean(activeTable)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', minWidth: 1060, overflow: 'hidden' }}>
      <div style={{
        height: 3, flexShrink: 0,
        background: `linear-gradient(90deg, ${G.red} 0%, ${G.gold} 50%, ${G.red} 100%)`,
      }} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <LeftNav active={activeNav} setActive={setActiveNav} shoutoutsToYou={shoutoutsToYou} />
        {!hideSidebar && (
          <Sidebar
            activeRoom={activeRoom}
            setActiveRoom={setActiveRoom}
            activeTableId={activeTableId}
            setActiveTableId={setActiveTableId}
            tables={tables}
            onOpenCreateTable={() => setCreateTableOpen(true)}
            onSelectTable={id => { setActiveTableId(id); setActiveNav('rooms'); setActiveHelpThreadId(null) }}
            onSelectRoom={handleSelectRoom}
            feed={feed}
            meets={allMeets}
            taskDone={taskDone}
            setTaskDone={setTaskDone}
          />
        )}
        {mainView}
        {!hideRightPanel && <RightPanel />}

      <CreateTableModal
        open={createTableOpen}
        onClose={() => setCreateTableOpen(false)}
        onCreate={handleCreateTable}
      />
      {addMembersTable && (
        <AddMembersModal
          open={Boolean(addMembersTableId)}
          onClose={() => setAddMembersTableId(null)}
          table={addMembersTable}
          onAdd={ids => handleAddMembers(addMembersTable.id, ids)}
        />
      )}
      </div>

      <ShoutoutModal
        open={shoutoutFormOpen}
        onClose={() => setShoutoutFormOpen(false)}
        onGive={giveShoutout}
      />
      <RoomMeetModal
        open={meetFormOpen}
        onClose={() => setMeetFormOpen(false)}
        onStart={handleRoomMeet}
      />
    </div>
  )
}
