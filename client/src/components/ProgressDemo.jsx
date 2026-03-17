import React, { useState, useEffect } from 'react';
import StatusBadge from './StatusBadge';

export default function ProgressDemo() {
  const [steps, setSteps] = useState([]);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [currentLabel, setCurrentLabel] = useState('');
  const [sseStatus, setSseStatus] = useState('idle');
  const [esRef, setEsRef] = useState(null);

  const connect = () => {
    if (esRef) {
      esRef.close();
    }
    setSteps([]);
    setCurrentProgress(0);
    setCurrentLabel('');
    setSseStatus('connecting');

    const es = new EventSource('/api/sse/progress');
    setEsRef(es);

    es.onopen = () => setSseStatus('connected');
    es.onerror = () => setSseStatus('error');

    es.addEventListener('progress', (e) => {
      const data = JSON.parse(e.data);
      setCurrentProgress(data.progress);
      setCurrentLabel(data.label);
      setSteps(prev => {
        const exists = prev.find(s => s.step === data.step);
        if (exists) return prev;
        return [...prev, data];
      });
      if (data.status === 'done') {
        setSseStatus('closed');
        es.close();
      }
    });
  };

  const totalSteps = 10;
  const isDone = sseStatus === 'closed' && currentProgress === 100;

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
          <span style={{ fontSize: '16px' }}>🚀</span>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Deployment Progress</span>
          <StatusBadge status={sseStatus} />
        </div>
        <button
          onClick={connect}
          disabled={sseStatus === 'connected' || sseStatus === 'connecting'}
          style={{
            padding: '4px 14px',
            borderRadius: '6px',
            border: '1px solid var(--accent-cyan)44',
            background: sseStatus === 'connected' ? 'transparent' : 'var(--accent-cyan)11',
            color: sseStatus === 'connected' ? 'var(--text-muted)' : 'var(--accent-cyan)',
            fontSize: '11px',
            fontWeight: 500,
            cursor: sseStatus === 'connected' ? 'not-allowed' : 'pointer',
            fontFamily: 'var(--font-sans)',
          }}
        >
          {isDone ? 'Run Again' : sseStatus === 'connected' ? 'Running...' : 'Deploy'}
        </button>
      </div>

      <div style={{ padding: '20px 18px' }}>
        {/* Big progress bar */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '8px',
            alignItems: 'baseline',
          }}>
            <span style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)',
            }}>
              {currentLabel || (sseStatus === 'idle' ? 'Ready to deploy' : '...')}
            </span>
            <span style={{
              fontSize: '20px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              color: isDone ? 'var(--accent-green)' : 'var(--accent-cyan)',
            }}>
              {currentProgress}%
            </span>
          </div>
          <div style={{
            height: '6px',
            background: 'var(--bg-elevated)',
            borderRadius: '3px',
            overflow: 'hidden',
            border: '1px solid var(--border)',
          }}>
            <div style={{
              height: '100%',
              width: `${currentProgress}%`,
              background: isDone
                ? 'linear-gradient(90deg, var(--accent-green), #00ff88cc)'
                : 'linear-gradient(90deg, var(--accent-cyan), #00d4ffcc)',
              borderRadius: '3px',
              transition: 'width 0.4s ease',
              boxShadow: `0 0 8px ${isDone ? 'var(--accent-green)' : 'var(--accent-cyan)'}66`,
            }} />
          </div>
        </div>

        {/* Step list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map((stepNum) => {
            const stepData = steps.find(s => s.step === stepNum);
            const isCompleted = !!stepData;
            const isRunning = sseStatus === 'connected' && steps.length === stepNum - 1;

            return (
              <div
                key={stepNum}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: isCompleted ? 'var(--bg-elevated)' : 'transparent',
                  opacity: isCompleted || isRunning ? 1 : 0.35,
                  transition: 'all 0.3s ease',
                }}
              >
                <span style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  border: isCompleted
                    ? '2px solid var(--accent-green)'
                    : isRunning
                    ? '2px solid var(--accent-cyan)'
                    : '2px solid var(--border-bright)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                  flexShrink: 0,
                  background: isCompleted ? 'var(--accent-green)22' : 'transparent',
                  animation: isRunning ? 'pulse-dot 1s ease-in-out infinite' : 'none',
                }}>
                  {isCompleted ? '✓' : stepNum}
                </span>
                <span style={{
                  fontSize: '12px',
                  fontFamily: 'var(--font-mono)',
                  color: isCompleted ? 'var(--text-primary)' : 'var(--text-muted)',
                }}>
                  {stepData?.label || `Step ${stepNum}`}
                </span>
                {isCompleted && stepData?.timestamp && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}>
                    {new Date(stepData.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {sseStatus === 'idle' && steps.length === 0 && (
          <div style={{ marginTop: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
            Click Deploy to watch the deployment pipeline run in real-time
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { box-shadow: 0 0 0 0 var(--accent-cyan)66; }
          50%       { box-shadow: 0 0 0 5px var(--accent-cyan)00; }
        }
      `}</style>
    </div>
  );
}
