import { useCallback, useEffect, useState } from 'react';
import {
  adminCheckSession,
  adminDeleteGift,
  adminDeleteMessage,
  adminFetchOverview,
  adminGenerateClaimLink,
  adminSaveGift,
  adminSaveProfile,
  adminSignOut,
} from '../services/recipientApi';
import type { AdminProfileSummary, RecipientMessage, SocialGift } from '../types/recipient';
import '../styles/admin.css';
import { AdminLogin } from './AdminLogin';
import { MessagesInbox } from './MessagesInbox';
import { RecipientEditor } from './RecipientEditor';

function makeEmptyProfile(): AdminProfileSummary {
  const now = new Date().toISOString();
  return {
    id: '',
    authUserId: null,
    username: '',
    displayName: '',
    avatarUrl: null,
    isAdmin: false,
    aliases: [],
    giftCount: 0,
    openedCount: 0,
    personalizedDialogue: [
      { text: 'Ah, [Name]! I remember you.', expression: 'delighted' },
      { text: 'Someone left a special parcel here with your name on it.', expression: 'fond' },
    ],
    gifts: [],
    createdAt: now,
    updatedAt: now,
  };
}

export default function AdminApp() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [mode, setMode] = useState<'supabase' | 'local'>('local');
  const [tab, setTab] = useState<'profiles' | 'messages'>('profiles');
  const [profiles, setProfiles] = useState<AdminProfileSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [messages, setMessages] = useState<RecipientMessage[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3000);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const overview = await adminFetchOverview();
      setProfiles(overview.profiles);
      setMessages(overview.messages);
      if (overview.profiles.length > 0) {
        setSelectedId((prev) => prev ?? overview.profiles[0].id);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load workshop data.');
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

  const handleSaveProfile = async (payload: Parameters<typeof adminSaveProfile>[0]) => {
    const id = await adminSaveProfile(payload);
    await loadData();
    setCreatingNew(false);
    setSelectedId(id);
    notify('Profile & aliases saved.');
  };

  const handleSaveGift = async (payload: Parameters<typeof adminSaveGift>[0]): Promise<SocialGift> => {
    const gift = await adminSaveGift(payload);
    await loadData();
    notify('Gift saved under the tree.');
    return gift;
  };

  const handleDeleteGift = async (giftId: string) => {
    await adminDeleteGift(giftId);
    await loadData();
    notify('Gift removed.');
  };

  const handleGenerateClaim = async (profileId: string) => {
    const tok = await adminGenerateClaimLink(profileId);
    const url = `${window.location.origin}/?invite=${encodeURIComponent(tok)}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    await loadData();
    notify(`Private claim link copied: ${url}`);
  };

  if (checking) {
    return (
      <div className="admin-login-wrap">
        <p style={{ color: '#e8ba7c', fontFamily: 'var(--font-pixel)', fontSize: '1.35rem' }}>
          Unlocking Santa&apos;s Workshop...
        </p>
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

  const activeProfile = creatingNew
    ? makeEmptyProfile()
    : profiles.find((p) => p.id === selectedId) ?? null;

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
            className={`admin-btn ${tab === 'profiles' ? 'gold' : ''}`}
            onClick={() => setTab('profiles')}
          >
            Profiles ({profiles.length})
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
              setTab('profiles');
              setCreatingNew(true);
              setSelectedId(null);
            }}
          >
            + Add profile
          </button>

          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`admin-recipient-item ${!creatingNew && selectedId === p.id ? 'active' : ''}`}
              onClick={() => {
                setTab('profiles');
                setCreatingNew(false);
                setSelectedId(p.id);
              }}
            >
              <strong style={{ fontSize: '0.98rem' }}>{p.displayName}</strong>
              <div className="admin-recipient-meta">
                <span>
                  {p.giftCount} gift{p.giftCount === 1 ? '' : 's'}
                </span>
                <span className={`status-pill ${p.authUserId ? 'opened' : 'waiting'}`}>
                  {p.authUserId ? 'Claimed' : 'Unclaimed'}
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
          ) : activeProfile ? (
            <RecipientEditor
              profile={activeProfile}
              onSaveProfile={handleSaveProfile}
              onSaveGift={handleSaveGift}
              onDeleteGift={handleDeleteGift}
              onGenerateClaim={handleGenerateClaim}
              onNotify={notify}
            />
          ) : (
            <div className="admin-card">
              <p className="admin-inline-note">
                Select a recipient profile (Chelsea, Raeka, Paul, Ram, Michyla...) to configure aliases, custom Santa dialogue, claim invitations, and gifts.
              </p>
            </div>
          )}
        </main>
      </div>

      {toast && <div className="admin-toast">{toast}</div>}
    </div>
  );
}
