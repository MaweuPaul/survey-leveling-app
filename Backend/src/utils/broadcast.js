import * as hub from '../websocket/hub.js';

/**
 * Broadcasts a real-time event to every connected client in a project's
 * room. Used to be an HTTP call to a separate Go service; now the hub
 * lives in this same process, so it's a direct call.
 */
export const broadcast = (projectId, event, data) => {
  hub.broadcast(projectId, event, data);
};
