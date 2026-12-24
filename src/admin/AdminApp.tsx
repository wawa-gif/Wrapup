import { useCallback, useEffect, useState } from 'react';
import {
  adminCheckSession,
  adminDeleteMessage,
  adminDeleteRecipient,
  adminListMessages,
  adminListRecipients,
  adminSaveRecipient,
  adminSignOut,
} from '../services/recipientApi';
import type { RecipientMessage, RecipientRecord } from '../types/recipient';
import '../styles/admin.css';
import { AdminLogin } from './AdminLogin';
import { MessagesInbox } from './MessagesInbox';
import { RecipientEditor } from './RecipientEditor';

function makeEmptyRecipient(): RecipientRecord {
  const now = new Date().toISOString();
  return {
    id: '',
    fullName: '',
    displayName: '',
    nicknames: [],
    santaDialogue: [
      { text: 'Ah, [Name]!', expression: 'delighted' },
      { text: 'Of course! I remember seeing your name on my list.', expression: 'checking_list' },
      { text: 'Someone wanted to make sure you received something special this Christmas.', expression: 'fond' },
    ],
    giftTitle: '',
    giftDescription: '',
    wrapping: { paperColor: '#7F312C', ribbonColor: '#E8BA7C', tagColor: '#F0EBDF', pattern: 'stars' },
    gifts: [],
    letter: {
      dateLabel: 'Christmas Eve, 2026',
      greeting: 'Dear friend,',
      paragraphs: ['Write your heartfelt Christmas letter here.'],
      signature: 'Wrapped with love,',
    },
    inviteToken: Math.random().toString(36).slice(2, 12),
    giftOpened: false,
    openedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export default function AdminApp() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [mode, setMode] = useState<'supabase' | 'local'>('local');
  const [tab, setTab] = useState<'recipients' | 'messages'>('recipients');
  const [recipients, setRecipients] = useState<RecipientRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [messages, setMessages] = useState<RecipientMessage[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2800);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [recs, msgs] = await Promise.all([adminListRecipients(), adminListMessages()]);
      setRecipients(recs);
      setMessages(msgs);
      if (recs.length > 0) {
        setSelectedId((prev) => prev ?? recs[0].id);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load workshop data');
    }
  }, [notify]);

  useEffect(() => {
    void adminCheckSession().then((res) => {
      setMode(res.mode);
      setAuthed(res.authenticated);
      setChecking(false);
      if (res.authenticated) void loadData();
    });
  }, [loadData]);

  const handleSave = async (draft: Partial<RecipientRecord> & { clearPin?: boolean }) => {
    const saved = await adminSaveRecipient(draft);
    await loadData();
    setCreatingNew(false);
    setSelectedId(saved.id);
  };

  const handleDelete = async (id: string) => {
    await adminDeleteRecipient(id);
    setSelectedId(null);
    await loadData();
    notify('Recipient removed.');
  };

  if (checking) {
    return (
      <div className="admin-login-wrap">
        <p style={{ color: '#e8ba7c', fontFamily: 'var(--font-hand)', fontSize: '2rem' }}>Unlocking workshop...</p>
      </div>
    );
  }

  if (!authed) {
    return (
      <AdminLogin
        mode={mode}
        onAuthenticated={() => {
          setAuthed(true);
          void loadData();
        }}
      />
    );
  }

  const activeRecipient = creatingNew
    ? makeEmptyRecipient()
    : recipients.find((r) => r.id === selectedId) ?? null;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-brand">
          <h1>Santa&apos;s Workshop</h1>
          <span className="admin-badge">{mode === 'supabase' ? 'Supabase Live' : 'Local Dev Store'}</span>
        </div>

        <nav className="admin-tabs" aria-label="Workshop navigation">
          <button
            type="button"
            className={`admin-btn ${tab === 'recipients' ? 'gold' : ''}`}
            onClick={() => setTab('recipients')}
          >
            Recipients ({recipients.length})
          </button>
          <button
            type="button"
            className={`admin-btn ${tab === 'messages' ? 'gold' : ''}`}
            onClick={() => setTab('messages')}
          >
            Messages ({messages.length})
          </button>
          <a href="/" className="admin-btn" style={{ textDecoration: 'none' }}>
            View cabin
          </a>
          <button
            type="button"
            className="admin-btn"
            onClick={() => void adminSignOut().then(() => setAuthed(false))}
          >
            Sign out
          </button>
        </nav>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <button
            type="button"
            className="admin-btn primary"
            onClick={() => {
              setTab('recipients');
              setCreatingNew(true);
              setSelectedId(null);
            }}
          >
            + Add recipient
          </button>

          {recipients.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`admin-recipient-item ${!creatingNew && selectedId === r.id ? 'active' : ''}`}
              onClick={() => {
                setTab('recipients');
                setCreatingNew(false);
                setSelectedId(r.id);
              }}
            >
              <strong style={{ fontSize: '0.98rem' }}>{r.displayName || r.fullName}</strong>
              <div className="admin-recipient-meta">
                <span>{r.gifts.length} parcel{r.gifts.length === 1 ? '' : 's'}</span>
                <span className={`status-pill ${r.giftOpened ? 'opened' : 'waiting'}`}>
                  {r.giftOpened ? 'Opened' : 'Waiting'}
                </span>
              </div>
            </button>
          ))}
        </aside>

        <main className="admin-main">
          {tab === 'messages' ? (
            <MessagesInbox
              messages={messages}
              onDelete={(id) => void adminDeleteMessage(id).then(() => loadData())}
            />
          ) : activeRecipient ? (
            <RecipientEditor
              recipient={activeRecipient}
              mode={mode}
              onSave={handleSave}
              onDelete={handleDelete}
              onNotify={notify}
            />
          ) : (
            <div className="admin-card">
              <p className="admin-inline-note">Select a recipient on the left or add a new one to prepare a gift.</p>
            </div>
          )}
        </main>
      </div>

      {toast && <div className="admin-toast">{toast}</div>}
    </div>
  );
}
