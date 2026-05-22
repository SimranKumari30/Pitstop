import { useState } from 'react'
import {
  MEMBERS, currentUser, getMember, getTableMembers, getTableOnlineMembers,
} from './data'
import type { Meet, Table, TableMessage } from './types'

const G = {
  stoneMid:   '#2A2218',
  stone:      '#1E1810',
  feedBg:     '#1A1510',
  panelBg:    '#181410',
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
  greenFaint: 'rgba(45,106,79,0.15)',
}

const SERIF: React.CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif" }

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
      background: m?.color ?? G.green,
      border: `1.5px solid ${G.gold}`,
      color: G.parchment, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.round(size * 0.36), fontWeight: 700, flexShrink: 0,
    }}>{id}</div>
  )
}

function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' | 'gold' }) {
  const styles = {
    neutral: { bg: 'rgba(255,255,255,0.05)', col: G.textMuted, bdr: G.border },
    success: { bg: G.greenFaint, col: '#4ADE80', bdr: 'rgba(45,106,79,0.4)' },
    gold:    { bg: G.goldFaint, col: G.goldBright, bdr: G.borderGold },
  }[tone]
  return (
    <span style={{
      display: 'inline-flex', padding: '1px 7px', borderRadius: 12, fontSize: 10, fontWeight: 500,
      background: styles.bg, color: styles.col, border: `1px solid ${styles.bdr}`,
    }}>{children}</span>
  )
}

function MemberPicker({ selected, onChange, excludeIds = [] }: {
  selected: string[]
  onChange: (ids: string[]) => void
  excludeIds?: string[]
}) {
  const pickable = MEMBERS.filter(m => !excludeIds.includes(m.id))
  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])
  }
  return (
    <div style={{ maxHeight: 180, overflowY: 'auto', border: `1px solid ${G.border}`, borderRadius: 6 }}>
      {pickable.map(m => (
        <label key={m.id} style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', cursor: 'pointer',
          borderBottom: `1px solid ${G.border}`, background: selected.includes(m.id) ? G.goldFaint : 'transparent',
        }}>
          <input
            type="checkbox"
            checked={selected.includes(m.id)}
            onChange={() => toggle(m.id)}
          />
          <Avatar id={m.id} size={24} />
          <span style={{ fontSize: 13, color: G.parchment }}>{m.name}</span>
          {m.inRoom && <Pill tone="success">online</Pill>}
        </label>
      ))}
    </div>
  )
}

function ModalShell({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode
}) {
  return (
    <div role="dialog" aria-modal="true" onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(10, 8, 6, 0.72)', padding: 24,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 420, borderRadius: 10, padding: '22px 24px',
        border: `1px solid ${G.borderGold}`,
        background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.stone} 100%)`,
      }}>
        <div style={{ ...SERIF, fontWeight: 700, fontSize: 16, color: G.parchment, marginBottom: 16 }}>{title}</div>
        {children}
      </div>
    </div>
  )
}

export function CreateTableModal({ open, onClose, onCreate }: {
  open: boolean
  onClose: () => void
  onCreate: (label: string, memberIds: string[]) => void
}) {
  const [label, setLabel] = useState('')
  const [selected, setSelected] = useState<string[]>([])

  if (!open) return null

  const handleCreate = () => {
    if (!label.trim()) return
    onCreate(label.trim(), selected)
    setLabel('')
    setSelected([])
    onClose()
  }

  return (
    <ModalShell title="Create a table" onClose={onClose}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
        Table name
      </label>
      <input
        value={label}
        onChange={e => setLabel(e.target.value)}
        placeholder="e.g. Design sync"
        autoFocus
        style={{
          width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 13, marginBottom: 14,
          background: G.stone, color: G.parchment, border: `1px solid ${G.border}`,
        }}
      />
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
        Add members (you are included automatically)
      </label>
      <MemberPicker selected={selected} onChange={setSelected} excludeIds={[currentUser.id]} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
        <button type="button" onClick={onClose} style={ghostBtn}>Cancel</button>
        <button type="button" onClick={handleCreate} style={goldBtn}>Create table</button>
      </div>
    </ModalShell>
  )
}

export function AddMembersModal({ open, onClose, table, onAdd }: {
  open: boolean
  onClose: () => void
  table: Table
  onAdd: (memberIds: string[]) => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  if (!open) return null

  const handleAdd = () => {
    if (selected.length === 0) return
    onAdd(selected)
    setSelected([])
    onClose()
  }

  return (
    <ModalShell title={`Add members · ${table.label}`} onClose={onClose}>
      <MemberPicker selected={selected} onChange={setSelected} excludeIds={table.memberIds} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
        <button type="button" onClick={onClose} style={ghostBtn}>Cancel</button>
        <button type="button" onClick={handleAdd} style={goldBtn}>Add to table</button>
      </div>
    </ModalShell>
  )
}

function TableMeetModal({ open, onClose, onStart }: {
  open: boolean
  onClose: () => void
  onStart: (link: string) => void
}) {
  const [link, setLink] = useState('')
  if (!open) return null

  const handleStart = () => {
    if (!link.trim()) return
    onStart(link.trim())
    setLink('')
    onClose()
  }

  return (
    <ModalShell title="Start a table meet" onClose={onClose}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: G.textMuted, marginBottom: 6 }}>
        Meeting link
      </label>
      <input
        value={link}
        onChange={e => setLink(e.target.value)}
        placeholder="https://meet.google.com/…"
        autoFocus
        style={{
          width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 13, marginBottom: 18,
          background: G.stone, color: G.parchment, border: `1px solid ${G.border}`, boxSizing: 'border-box',
        }}
      />
      <p style={{ fontSize: 11, color: G.textMuted, marginTop: -10, marginBottom: 18 }}>
        All table members will be notified with this link.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" onClick={onClose} style={ghostBtn}>Cancel</button>
        <button type="button" onClick={handleStart} style={{ ...goldBtn, opacity: link.trim() ? 1 : 0.5 }}
          disabled={!link.trim()}>Start meet</button>
      </div>
    </ModalShell>
  )
}

function ScheduleMeetModal({ open, onClose, onSchedule }: {
  open: boolean
  onClose: () => void
  onSchedule: (title: string, date: string, time: string, duration: number) => void
}) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [time, setTime] = useState('14:00')
  const [duration, setDuration] = useState(30)

  if (!open) return null

  return (
    <ModalShell title="Schedule a table meet" onClose={onClose}>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Meet title"
        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, fontSize: 13, marginBottom: 10,
          background: G.stone, color: G.parchment, border: `1px solid ${G.border}` }} />
      <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
        <input type="time" value={time} onChange={e => setTime(e.target.value)} style={inputStyle} />
      </div>
      <select value={duration} onChange={e => setDuration(Number(e.target.value))} style={{ ...inputStyle, marginBottom: 18 }}>
        {[15, 30, 45, 60].map(m => <option key={m} value={m}>{m} min</option>)}
      </select>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" onClick={onClose} style={ghostBtn}>Cancel</button>
        <button type="button" onClick={() => { if (title.trim()) { onSchedule(title.trim(), date, time, duration); onClose() } }}
          style={goldBtn}>Schedule</button>
      </div>
    </ModalShell>
  )
}

function TableMessageRow({ msg }: { msg: TableMessage }) {
  if (msg.kind === 'system') {
    return (
      <div style={{ textAlign: 'center', padding: '10px 0', fontSize: 11, color: G.textDim, fontStyle: 'italic' }}>
        {msg.content}
      </div>
    )
  }

  if (msg.kind === 'meet-live' || msg.kind === 'meet-scheduled') {
    return (
      <div style={{
        margin: '12px 0', padding: '12px 14px', borderRadius: 8,
        border: `1px solid rgba(45,106,79,0.4)`, background: G.greenFaint,
      }}>
        <Pill tone="success">{msg.kind === 'meet-live' ? 'live meet' : 'scheduled'}</Pill>
        <div style={{ fontWeight: 600, fontSize: 13, color: G.parchment, marginTop: 8 }}>{msg.meetLabel}</div>
        {msg.meetTime && <div style={{ fontSize: 11, color: '#4ADE80', marginTop: 4 }}>{msg.meetTime}</div>}
        {msg.kind === 'meet-live' && (
          msg.meetLink ? (
            <a href={msg.meetLink} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
              <button type="button" style={{ ...goldBtn, marginTop: 10 }}>Join meet</button>
            </a>
          ) : (
            <button type="button" style={{ ...goldBtn, marginTop: 10 }}>Join meet</button>
          )
        )}
      </div>
    )
  }

  const author = getMember(msg.authorId)
  if (!author) return null
  return (
    <div style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: `1px solid ${G.border}` }}>
      <Avatar id={author.id} size={34} />
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
          <span style={{ fontWeight: 600, fontSize: 13, color: G.parchment }}>{author.name}</span>
          <span style={{ fontSize: 11, color: G.textDim }}>{msg.time}</span>
        </div>
        <span style={{ fontSize: 13, color: G.parchment, lineHeight: 1.5 }}>{msg.content}</span>
      </div>
    </div>
  )
}

function TableMemberPanel({ table, onAddMembers }: { table: Table; onAddMembers: () => void }) {
  const members = getTableMembers(table)
  const online = getTableOnlineMembers(table)
  const offline = members.filter(m => !m.inRoom)

  return (
    <div style={{
      width: 220, flexShrink: 0, borderLeft: `1px solid ${G.border}`,
      background: G.panelBg, display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '14px 12px', borderBottom: `1px solid ${G.border}` }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: G.textDim, marginBottom: 8 }}>
          IN TABLE · {members.length}
        </div>
        <button type="button" onClick={onAddMembers} style={{
          width: '100%', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600,
          border: `1px solid ${G.borderGold}`, background: G.goldFaint, color: G.goldBright,
        }}>+ Add members</button>
      </div>
      <div className="scroll-feed" style={{ flex: 1, padding: '10px 12px' }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: G.textDim, marginBottom: 6 }}>
          ONLINE · {online.length}
        </div>
        {online.map(m => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
            <div style={{ position: 'relative' }}>
              <Avatar id={m.id} size={24} />
              <div style={{
                position: 'absolute', bottom: -1, right: -1, width: 8, height: 8, borderRadius: '50%',
                background: '#4ADE80', border: `2px solid ${G.panelBg}`,
              }} />
            </div>
            <span style={{ fontSize: 12, color: G.parchment }}>{m.name}</span>
          </div>
        ))}
        {offline.length > 0 && (
          <>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: G.textDim, margin: '12px 0 6px' }}>
              OFFLINE · {offline.length}
            </div>
            {offline.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', opacity: 0.5 }}>
                <Avatar id={m.id} size={24} />
                <span style={{ fontSize: 12, color: G.textMuted }}>{m.name}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}

export function TableView({
  table,
  messages,
  onSendMessage,
  onStartMeet,
  onScheduleMeet,
  onAddMembers,
}: {
  table: Table
  messages: TableMessage[]
  onSendMessage: (content: string) => void
  onStartMeet: (link: string) => void
  onScheduleMeet: (title: string, date: string, time: string, duration: number) => void
  onAddMembers: () => void
}) {
  const [draft, setDraft] = useState('')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [meetOpen, setMeetOpen] = useState(false)
  const online = getTableOnlineMembers(table)

  const handleSend = () => {
    if (!draft.trim()) return
    onSendMessage(draft.trim())
    setDraft('')
  }

  return (
    <div style={{ flex: 1, display: 'flex', minWidth: 0, background: G.feedBg }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{
          height: 50, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 10,
          borderBottom: `1px solid ${G.border}`, flexShrink: 0,
          background: `linear-gradient(180deg, ${G.stoneMid} 0%, ${G.feedBg} 100%)`,
        }}>
          <Svg size={15}><rect x="3" y="3" width="18" height="18" rx="2"/></Svg>
          <span style={{ ...SERIF, fontWeight: 700, fontSize: 15, color: G.parchment }}>{table.label}</span>
          <Pill tone="success">{online.length} online</Pill>
          <div style={{ flex: 1 }} />
          <button type="button" onClick={() => setMeetOpen(true)} style={headerBtn(G.greenFaint, '#4ADE80')}>
            <Svg size={13}><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></Svg>
            Meet
          </button>
          <button type="button" onClick={() => setScheduleOpen(true)} style={headerBtn(G.goldFaint, G.goldBright)}>
            Schedule meet
          </button>
        </div>

        <div className="scroll-feed" style={{ flex: 1, padding: '0 20px' }}>
          <div style={{ textAlign: 'center', padding: '14px 0 6px' }}>
            <span style={{ fontSize: 10, color: G.textDim, letterSpacing: '0.1em' }}>TABLE CHAT</span>
          </div>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: G.textDim, fontSize: 13 }}>
              No messages yet — say hello to your table.
            </div>
          ) : (
            messages.map(msg => <TableMessageRow key={msg.id} msg={msg} />)
          )}
        </div>

        <div style={{ padding: '10px 20px 14px', borderTop: `1px solid ${G.border}`, background: G.stoneMid }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 8,
            border: `1px solid ${G.border}`, background: G.stone,
          }}>
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Message your table…"
              style={{ flex: 1, border: 'none', background: 'transparent', color: G.parchment, fontSize: 13, outline: 'none' }}
            />
            <button type="button" onClick={handleSend} style={{
              width: 30, height: 30, borderRadius: 6, border: 'none', cursor: 'pointer',
              background: G.gold, color: '#14100C', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Svg size={14}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22,2 15,22 11,13 2,9"/></Svg>
            </button>
          </div>
        </div>
      </div>

      <TableMemberPanel table={table} onAddMembers={onAddMembers} />

      <TableMeetModal
        open={meetOpen}
        onClose={() => setMeetOpen(false)}
        onStart={onStartMeet}
      />
      <ScheduleMeetModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSchedule={onScheduleMeet}
      />
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  flex: 1, padding: '8px 10px', borderRadius: 6, fontSize: 12,
  background: G.stone, color: G.parchment, border: `1px solid ${G.border}`,
}

const ghostBtn: React.CSSProperties = {
  padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 12,
  border: `1px solid ${G.border}`, background: 'transparent', color: G.textMuted,
}

const goldBtn: React.CSSProperties = {
  padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600,
  border: `1px solid ${G.borderGold}`, background: G.goldFaint, color: G.goldBright,
}

function headerBtn(bg: string, color: string): React.CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 16,
    cursor: 'pointer', fontSize: 11, fontWeight: 600, border: `1px solid ${G.border}`,
    background: bg, color,
  }
}
