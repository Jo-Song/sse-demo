import React, { useState, useEffect } from 'react';
import { useSSE } from '../hooks/useSSE';
import StatusBadge from './StatusBadge';

const SYMBOLS = ['AAPL', 'TSLA', 'GOOGL', 'MSFT', 'NVDA'];

const initialStocks = {
  AAPL:  { symbol: 'AAPL',  name: 'Apple Inc.',     price: 189.25, change: 0, changePercent: 0, direction: 'up' },
  TSLA:  { symbol: 'TSLA',  name: 'Tesla Inc.',     price: 248.50, change: 0, changePercent: 0, direction: 'up' },
  GOOGL: { symbol: 'GOOGL', name: 'Alphabet Inc.',  price: 141.80, change: 0, changePercent: 0, direction: 'up' },
  MSFT:  { symbol: 'MSFT',  name: 'Microsoft Corp.',price: 378.90, change: 0, changePercent: 0, direction: 'up' },
  NVDA:  { symbol: 'NVDA',  name: 'NVIDIA Corp.',   price: 495.30, change: 0, changePercent: 0, direction: 'up' },
};

export default function StockTicker() {
  const { messages, status, connect, disconnect } = useSSE('/api/sse/stocks', ['stock']);
  const [stocks, setStocks] = useState(initialStocks);
  const [flash, setFlash] = useState({});

  useEffect(() => {
    if (messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest.type !== 'stock') return;
    const d = latest.data;
    setStocks(prev => ({ ...prev, [d.symbol]: d }));
    setFlash(prev => ({ ...prev, [d.symbol]: d.direction }));
    setTimeout(() => setFlash(prev => ({ ...prev, [d.symbol]: null })), 600);
  }, [messages]);

  const isConnected = status === 'connected';

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      overflow: 'hidden',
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
          <span style={{ fontSize: '16px' }}>📈</span>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Stock Price Ticker</span>
          <StatusBadge status={status} />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {isConnected
            ? <button onClick={disconnect} style={btnStyle('var(--accent-red)')}>Stop</button>
            : <button onClick={connect} style={btnStyle('var(--accent-green)')}>Connect</button>
          }
        </div>
      </div>

      {/* Table Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '80px 1fr 120px 100px',
        padding: '8px 18px',
        borderBottom: '1px solid var(--border)',
        color: 'var(--text-muted)',
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
      }}>
        <span>Symbol</span>
        <span>Company</span>
        <span style={{ textAlign: 'right' }}>Price</span>
        <span style={{ textAlign: 'right' }}>Change</span>
      </div>

      {/* Rows */}
      {SYMBOLS.map((sym) => {
        const s = stocks[sym];
        const flashDir = flash[sym];
        const isUp = s.direction === 'up';
        const color = s.change === 0 ? 'var(--text-secondary)' : isUp ? 'var(--accent-green)' : 'var(--accent-red)';
        const flashBg = flashDir === 'up' ? '#00ff8815' : flashDir === 'down' ? '#ff444415' : 'transparent';

        return (
          <div
            key={sym}
            style={{
              display: 'grid',
              gridTemplateColumns: '80px 1fr 120px 100px',
              padding: '12px 18px',
              borderBottom: '1px solid var(--border)',
              background: flashBg,
              transition: 'background 0.3s ease',
              alignItems: 'center',
            }}
          >
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              fontSize: '13px',
              color: 'var(--accent-cyan)',
              letterSpacing: '0.04em',
            }}>
              {sym}
            </span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{s.name}</span>
            <span style={{
              textAlign: 'right',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              fontSize: '15px',
              color: 'var(--text-primary)',
            }}>
              ${s.price.toFixed(2)}
            </span>
            <div style={{ textAlign: 'right' }}>
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color,
                fontWeight: 500,
              }}>
                {s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}
                {' '}
                ({s.changePercent >= 0 ? '+' : ''}{s.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        );
      })}

      {/* Empty state */}
      {status === 'idle' && (
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
          Click Connect to start receiving live quotes
        </div>
      )}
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
