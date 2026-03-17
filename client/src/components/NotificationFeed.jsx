import React, { useState, useEffect } from 'react';
import { useSSE } from '../hooks/useSSE';
import StatusBadge from './StatusBadge';

const typeConfig = {
  message: { icon: '💬', color: 'var(--accent-cyan)',   bg: '#00d4ff' },
  alert:   { icon: '⚠️', color: 'var(--accent-orange)', bg: '#ff8c00' },
  success: { icon: '✅', color: 'var(--accent-green)',  bg: '#00ff88' },
  info:    { icon: 'ℹ️',  color: 'var(--accent-purple)', bg: '#a78bfa' },
};

export default function NotificationFeed() {
  const { messages, status, connect, disconnect, clear } = useSSE('/api/sse/notifications', ['notification']);
  const [toast, setToast] = useState(null);

  // Show toast for latest notification
  useEffect(() => {
    if (messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest.type !== 'notification') return;
    setToast(latest.data);
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [messages]);

  const isConnected = status === 'connected';
  // Show most recent first, limit to display
  const displayed = [...messages].reverse().slice(0, 15);

  return (
    <div style={{ position: 'relative' }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 1000,
          background: 'var(--bg-elevated)',
          border: `1px solid ${typeConfig[toast.type]?.bg ?? '#fff'}44`,
          borderRadius: '10px',
          padding: '12px 16px',
          maxWidth: '320px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          animation: 'toastIn 0.25s ease',
          display: 'flex',
          gap: '10px',
          alignItems: 'flex-start',
        }}>
          <span style={{ fontSize: '18px', flexShrink: 0 }}>{typeConfig[toast.type]?.icon}</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '3px' }}>{toast.title}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: 1.4 }}>{toast.body}</div>
          </div>
        </div>
      )}

      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        overflow: 'hidden',
        height: '420px',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '16px' }}>🔔</span>
            <span style={{ fontWeight: 600, fontSize: '13px' }}>Notification Feed</span>
            <StatusBadge status={status} />
            {messages.length > 0 && (
              <span style={{
                background: 'var(--accent-red)',
                color: '#fff',
                borderRadius: '100px',
                padding: '1px 7px',
                fontSize: '10px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
              }}>
                {messages.length}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={clear} style={btnStyle('var(--text-muted)')}>Clear</button>
            {isConnected
              ? <button onClick={disconnect} style={btnStyle('var(--accent-red)')}>Stop</button>
              : <button onClick={connect} style={btnStyle('var(--accent-green)')}>Connect</button>
            }
          </div>
        </div>

        {/* Feed */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {displayed.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              {status === 'idle' ? 'Click Connect to receive notifications' : 'Waiting for notifications...'}
            </div>
          )}
          {displayed.map(({ id, data }) => {
            const cfg = typeConfig[data.type] || typeConfig.info;
            return (
              <div
                key={id}
                style={{
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start',
                  padding: '12px 18px',
                  borderBottom: '1px solid var(--border)',
                  animation: 'fadeInLog 0.2s ease',
                  transition: 'background 0.15s',
                }}
              >
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  background: `${cfg.bg}18`,
                  border: `1px solid ${cfg.bg}33`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  flexShrink: 0,
                }}>
                  {cfg.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px',
                  }}>
                    <span style={{ fontWeight: 600, fontSize: '13px' }}>{data.title}</span>
                    <span style={{
                      color: 'var(--text-muted)',
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      flexShrink: 0,
                    }}>
                      {new Date(data.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                    </span>
                  </div>
                  <p style={{
                    margin: '3px 0 0',
                    color: 'var(--text-secondary)',
                    fontSize: '12px',
                    lineHeight: 1.4,
                  }}>
                    {data.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeInLog {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

function btnStyle(color) {
  return {
    padding: '4px 12px',
    borderRadius: '6px',
    border: `1px solid ${color}44`,
    background: `${color}11`,
    color: color,
    fontSize: '11px',
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
  };
}
