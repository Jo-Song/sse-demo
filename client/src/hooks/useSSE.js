import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for Server-Sent Events
 * @param {string} url - SSE endpoint URL
 * @param {string[]} eventTypes - Array of event type names to listen to
 * @param {object} options
 * @param {boolean} options.autoConnect - Connect immediately (default: true)
 * @param {number} options.maxMessages - Max messages to keep in history (default: 100)
 */
export function useSSE(url, eventTypes = ['message'], options = {}) {
  const { autoConnect = true, maxMessages = 100 } = options;

  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | connecting | connected | error | closed
  const [error, setError] = useState(null);

  const esRef = useRef(null);
  const isConnectedRef = useRef(false);

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
    }

    setStatus('connecting');
    setError(null);

    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => {
      setStatus('connected');
      isConnectedRef.current = true;
    };

    es.onerror = (e) => {
      setStatus('error');
      setError('Connection lost. Retrying...');
      isConnectedRef.current = false;
    };

    eventTypes.forEach((type) => {
      es.addEventListener(type, (e) => {
        try {
          const data = JSON.parse(e.data);
          setMessages((prev) => {
            const next = [...prev, { type, data, id: Date.now() + Math.random() }];
            return next.length > maxMessages ? next.slice(-maxMessages) : next;
          });
        } catch (err) {
          console.error('Failed to parse SSE data:', err);
        }
      });
    });
  }, [url, eventTypes.join(','), maxMessages]);

  const disconnect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    setStatus('closed');
    isConnectedRef.current = false;
  }, []);

  const clear = useCallback(() => {
    setMessages([]);
  }, []);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => {
      if (esRef.current) {
        esRef.current.close();
      }
    };
  }, []);

  return { messages, status, error, connect, disconnect, clear };
}
