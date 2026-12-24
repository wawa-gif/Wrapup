import React from 'react';
import type { RecipientMessage } from '../types/recipient';

interface MessagesInboxProps {
  messages: RecipientMessage[];
  onDelete: (id: string) => void;
}

export const MessagesInbox: React.FC<MessagesInboxProps> = ({ messages, onDelete }) => (
  <div>
    <h2 style={{ fontFamily: 'var(--font-hand)', fontSize: '2.2rem', color: '#e8ba7c', marginTop: 0 }}>
      Notes Left Under the Tree
    </h2>
    {messages.length === 0 ? (
      <div className="admin-card">
        <p className="admin-inline-note">No recipient messages yet. Notes left during the ending scene will appear here.</p>
      </div>
    ) : (
      messages.map((m) => (
        <div key={m.id} className="admin-card">
          <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div>
              <strong style={{ color: '#f0ebdf', fontSize: '1.05rem' }}>{m.senderName}</strong>
              <span className="admin-inline-note" style={{ marginLeft: 10 }}>
                {new Date(m.createdAt).toLocaleString()}
              </span>
            </div>
            <button type="button" className="admin-btn danger" onClick={() => onDelete(m.id)}>
              Delete
            </button>
          </div>
          <p style={{ margin: 0, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{m.message}</p>
        </div>
      ))
    )}
  </div>
);
