import { useEffect, useRef } from 'react';

export const useProjectSocket = (projectId, callbacks = {}) => {
  const ws = useRef(null);
  const reconnectTimeout = useRef(null);

  const connect = () => {
    if (!projectId) return;

    // Build the WebSocket URL
    const isDev = import.meta.env.DEV;
    const wsUrl = isDev 
      ? `ws://localhost:5000/ws?projectId=${projectId}`
      : `wss://surevor-go-backend.onrender.com/ws?projectId=${projectId}`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log(`[WS] Connected to project: ${projectId}`);
    };

    ws.current.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.event && callbacks[payload.event]) {
          callbacks[payload.event](payload.data);
        }
      } catch (error) {
        console.error('[WS] Error parsing message:', error);
      }
    };

    ws.current.onclose = () => {
      console.log(`[WS] Disconnected from project: ${projectId}. Reconnecting in 5s...`);
      reconnectTimeout.current = setTimeout(connect, 5000);
    };

    ws.current.onerror = (error) => {
      console.error('[WS] WebSocket error:', error);
      ws.current?.close(); // trigger onclose for reconnect
    };
  };

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        // Prevent reconnect loop when unmounting
        ws.current.onclose = null;
        ws.current.close();
      }
    };
  }, [projectId]);

  return ws;
};
