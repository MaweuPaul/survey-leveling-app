/**
 * In-process room hub for project real-time updates.
 * One room per projectId; clients are plain `ws` WebSocket instances.
 *
 * Node is single-threaded, so unlike the Go version this doesn't need
 * locking around register/unregister/broadcast.
 */
const rooms = new Map(); // projectId -> Set<WebSocket>

const send = (client, event, data) => {
  if (client.readyState !== client.OPEN) return;
  client.send(JSON.stringify({ event, data }));
};

// projectId arrives as a plain string from the WS query param but as a
// Mongoose ObjectId from Mongoose documents elsewhere in the app —
// normalize to a string so both sides always hit the same room.
const key = (projectId) => String(projectId);

export const register = (projectId, client) => {
  const roomId = key(projectId);
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Set());
  }
  rooms.get(roomId).add(client);
  broadcast(roomId, 'user.joined', { userId: client.userId });
};

export const unregister = (projectId, client) => {
  const roomId = key(projectId);
  const room = rooms.get(roomId);
  if (!room) return;

  room.delete(client);
  if (room.size === 0) {
    rooms.delete(roomId);
  }

  broadcast(roomId, 'user.left', { userId: client.userId });
};

export const broadcast = (projectId, event, data) => {
  const room = rooms.get(key(projectId));
  if (!room) return;

  for (const client of room) {
    send(client, event, data);
  }
};
