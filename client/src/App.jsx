import React, { useState } from 'react';
import LogStream from './components/LogStream';
import StockTicker from './components/StockTicker';
import ProgressDemo from './components/ProgressDemo';
import NotificationFeed from './components/NotificationFeed';

const tabs = [
  { id: 'all',      label: 'All Demos',   icon: '⚡' },
  { id: 'logs',     label: 'Log Stream',  icon: '📋' },
  { id: 'stocks',   label: 'Stock Ticker',icon: '📈' },
  { id: 'progress', label: 'Progress',    icon: '🚀' },
  { id: 'notifs',   label: 'Notifications',icon: '🔔' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('all');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Background grid */}
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundImage: `
          linear-gradient(var(--border) 1px, transparent 1px),
          linear-gradient(90deg, var(--border) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        opacity: 0.3,
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* Glow orbs */}
      <div style={{
        position: 'fixed',
        top: '-200px',
        left: '-100px',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, #00d4ff0a 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />
      <div style={{
        position: 'fixed',
        bottom: '-100px',
        right: '-100px',
        width: '500px',
        height: '500px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, #a78bfa0a 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
        {/* Header */}
        <header style={{ padding: '36px 0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              boxShadow: '0 0 20px var(--accent-cyan)44',
            }}>
              ⚡
            </div>
            <div>
              <h1 style={{
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                background: 'linear-gradient(135deg, var(--text-primary) 30%, var(--accent-cyan))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                lineHeight: 1.2,
              }}>
                Server-Sent Events Demo
              </h1>
              <p style={{
                color: 'var(--text-muted)',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                marginTop: '2px',
              }}>
                Node.js Express + React · Real-time Streaming
              </p>
            </div>
          </div>

          {/* Info banner */}
          <div style={{
            marginTop: '16px',
            padding: '10px 16px',
            borderRadius: '8px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            display: 'flex',
            gap: '24px',
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
            flexWrap: 'wrap',
          }}>
            {[
              ['SSE Endpoint', 'http://localhost:3001/api/sse/*'],
              ['Protocol', 'text/event-stream'],
              ['Transport', 'HTTP/1.1 keep-alive'],
              ['Direction', 'Server → Client (unidirectional)'],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}:</span>
                <span style={{ color: 'var(--accent-cyan)' }}>{value}</span>
              </div>
            ))}
          </div>
        </header>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          marginBottom: '24px',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '0',
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '8px 16px',
                border: 'none',
                background: 'transparent',
                color: activeTab === tab.id ? 'var(--accent-cyan)' : 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: activeTab === tab.id ? 600 : 400,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                borderBottom: activeTab === tab.id ? '2px solid var(--accent-cyan)' : '2px solid transparent',
                marginBottom: '-1px',
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <main style={{ paddingBottom: '60px' }}>
          {/* SSE Concept Explainer */}
          {activeTab === 'all' && (
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '24px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}>
              {[
                {
                  title: 'How SSE Works',
                  icon: '🔌',
                  desc: 'Client opens a single HTTP connection. Server streams events as text/event-stream. Connection stays open.',
                },
                {
                  title: 'vs WebSockets',
                  icon: '⚖️',
                  desc: 'SSE is unidirectional (server → client). Simpler, works over HTTP/1.1, auto-reconnects natively.',
                },
                {
                  title: 'EventSource API',
                  icon: '📡',
                  desc: 'Built into all modern browsers. new EventSource(url) opens the stream. Listen with addEventListener().',
                },
                {
                  title: 'Event Format',
                  icon: '📄',
                  desc: 'Each event: event: type\\ndata: json\\n\\n — blank line terminates the event.',
                },
              ].map(({ title, icon, desc }) => (
                <div key={title}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                    <span>{icon}</span>
                    <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--accent-cyan)' }}>{title}</span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: 1.5 }}>{desc}</p>
                </div>
              ))}
            </div>
          )}

          {/* Demo Grid */}
          {(activeTab === 'all' || activeTab === 'logs') && (activeTab === 'all' || activeTab === 'logs') && (
            <div style={{ marginBottom: '24px' }}>
              {activeTab === 'all' && <SectionLabel>Real-time Log Stream · <code>/api/sse/logs</code></SectionLabel>}
              <LogStream />
            </div>
          )}

          {activeTab === 'all' && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: '24px',
              marginBottom: '24px',
            }}>
              <div>
                <SectionLabel>Notification Feed · <code>/api/sse/notifications</code></SectionLabel>
                <NotificationFeed />
              </div>
              <div>
                <SectionLabel>Deployment Progress · <code>/api/sse/progress</code></SectionLabel>
                <ProgressDemo />
              </div>
            </div>
          )}

          {activeTab === 'all' && (
            <div>
              <SectionLabel>Stock Ticker · <code>/api/sse/stocks</code></SectionLabel>
              <StockTicker />
            </div>
          )}

          {activeTab === 'stocks' && <StockTicker />}
          {activeTab === 'progress' && <ProgressDemo />}
          {activeTab === 'notifs' && <NotificationFeed />}
        </main>
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      marginBottom: '10px',
      fontSize: '11px',
      color: 'var(--text-muted)',
      fontFamily: 'var(--font-mono)',
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    }}>
      {children}
    </div>
  );
}
