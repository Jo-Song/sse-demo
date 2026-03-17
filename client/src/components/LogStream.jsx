import React, { useEffect, useRef } from 'react';
import { useSSE } from '../hooks/useSSE';
import StatusBadge from './StatusBadge';

const levelConfig = {
  INFO:    { color: 'var(--accent-cyan)',   bg: '#00d4ff11', label: 'INFO ' },
  DEBUG:   { color: 'var(--accent-purple)', bg: '#a78bfa11', label: 'DEBUG' },
  WARNING: { color: 'var(--accent-yellow)', bg: '#fbbf2411', label: 'WARN ' },
  ERROR:   { color: 'var(--accent-red)',    bg: '#ff444411', label: 'ERROR' },
};

export default function LogStream() {
  const { messages, status, connect, disconnect, clear } = useSSE('/api/sse/logs', ['log']);
  const containerRef = useRef(null);
  const autoScrollRef = useRef(true);
  const isProgrammaticScrollRef = useRef(false);

  useEffect(() => {
    if (!autoScrollRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    isProgrammaticScrollRef.current = true;
    el.scrollTop = el.scrollHeight;
    // 下一个事件循环重置标志，避免误触发 handleScroll 判断
    requestAnimationFrame(() => {
      isProgrammaticScrollRef.current = false;
    });
  }, [messages]);

  const handleScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    autoScrollRef.current = atBottom;
  };

  const isConnected = status === 'connected';

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      height: '420px',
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
          <span style={{ fontSize: '16px' }}>📋</span>
          <span style={{ fontWeight: 600, fontSize: '13px', letterSpacing: '0.02em' }}>
            Real-time Log Stream
          </span>
          <StatusBadge status={status} />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={clear} style={btnStyle('var(--text-muted)')}>Clear</button>
          {isConnected
            ? <button onClick={disconnect} style={btnStyle('var(--accent-red)')}>Stop</button>
            : <button onClick={connect} style={btnStyle('var(--accent-green)')}>Connect</button>
          }
        </div>
      </div>

      {/* Log Body */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 0',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
        }}
      >
        {messages.length === 0 && (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            {status === 'idle' ? 'Click Connect to start streaming' : 'Waiting for logs...'}
          </div>
        )}
        {messages.map(({ id, data }) => {
          const cfg = levelConfig[data.level] || levelConfig.INFO;
          const time = new Date(data.timestamp).toLocaleTimeString('en-US', { hour12: false });
          return (
            <div
              key={id}
              style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'baseline',
                padding: '3px 18px',
                animation: 'fadeInLog 0.2s ease',
              }}
            >
              <span style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: '11px' }}>
                {time}
              </span>
              <span style={{
                flexShrink: 0,
                padding: '1px 6px',
                borderRadius: '3px',
                background: cfg.bg,
                color: cfg.color,
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.04em',
                minWidth: '42px',
                textAlign: 'center',
              }}>
                {cfg.label}
              </span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '11px', flexShrink: 0 }}>
                [{data.service}]
              </span>
              <span style={{ color: 'var(--text-primary)' }}>{data.message}</span>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes fadeInLog {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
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
    transition: 'all 0.15s',
  };
}
