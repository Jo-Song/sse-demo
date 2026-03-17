import React from 'react';

const statusConfig = {
  idle:       { label: 'Idle',       color: 'var(--text-muted)',    dot: '#4a5568' },
  connecting: { label: 'Connecting', color: 'var(--accent-yellow)', dot: '#fbbf24', pulse: true },
  connected:  { label: 'Live',       color: 'var(--accent-green)',  dot: '#00ff88', pulse: true },
  error:      { label: 'Error',      color: 'var(--accent-red)',    dot: '#ff4444' },
  closed:     { label: 'Closed',     color: 'var(--text-muted)',    dot: '#4a5568' },
};

export default function StatusBadge({ status }) {
  const cfg = statusConfig[status] || statusConfig.idle;

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '2px 10px',
      borderRadius: '100px',
      border: `1px solid ${cfg.dot}33`,
      background: `${cfg.dot}11`,
      fontSize: '11px',
      fontFamily: 'var(--font-mono)',
      fontWeight: 500,
      color: cfg.color,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    }}>
      <span style={{
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: cfg.dot,
        boxShadow: cfg.pulse ? `0 0 0 0 ${cfg.dot}88` : 'none',
        animation: cfg.pulse ? 'pulse-dot 1.5s ease-in-out infinite' : 'none',
      }} />
      <style>{`
        @keyframes pulse-dot {
          0%   { box-shadow: 0 0 0 0 ${cfg.dot}88; }
          70%  { box-shadow: 0 0 0 6px ${cfg.dot}00; }
          100% { box-shadow: 0 0 0 0 ${cfg.dot}00; }
        }
      `}</style>
      {cfg.label}
    </span>
  );
}
