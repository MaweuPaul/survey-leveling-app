import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Project from '../models/projectModel.js';
import { Member } from '../models/member.js';
import * as hub from './hub.js';

const PING_INTERVAL_MS = 30_000;

/**
 * Reads a single cookie value out of a raw `Cookie` header. Upgrade
 * requests never pass through Express/cookie-parser, so this is handled
 * by hand rather than pulling in a dependency for one cookie.
 */
const readCookie = (cookieHeader, name) => {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

const authenticate = (request) => {
  const token = readCookie(request.headers.cookie, 'accessToken');
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
    });
    return decoded.userId;
  } catch {
    return null;
  }
};

const isProjectMember = async (projectId, userId) => {
  const project = await Project.findById(projectId).select('owner').lean();
  if (!project) return false;
  if (project.owner.toString() === userId) return true;

  const member = await Member.findOne({ projectId, userId }).lean();
  return !!member;
};

/**
 * Attaches a WebSocket server to an existing HTTP server on GET /ws.
 * Auth is via the accessToken cookie (same-origin now, unlike the old
 * cross-domain Go service, so this actually works) plus a check that the
 * connecting user is a member of the requested project.
 */
export const attachWebSocketServer = (httpServer) => {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', async (request, socket, head) => {
    const { pathname, searchParams } = new URL(
      request.url,
      `http://${request.headers.host}`
    );

    if (pathname !== '/ws') {
      socket.destroy();
      return;
    }

    const projectId = searchParams.get('projectId');
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      socket.destroy();
      return;
    }

    const userId = authenticate(request);
    if (!userId) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    if (!(await isProjectMember(projectId, userId))) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (client) => {
      client.userId = userId;
      client.isAlive = true;
      client.on('pong', () => {
        client.isAlive = true;
      });

      hub.register(projectId, client);

      client.on('close', () => {
        hub.unregister(projectId, client);
      });
      client.on('error', () => {
        hub.unregister(projectId, client);
      });
    });
  });

  // Ping every client periodically; drop anything that didn't pong back
  // since the last check (mirrors the Go service's keepalive behavior).
  const interval = setInterval(() => {
    for (const client of wss.clients) {
      if (!client.isAlive) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, PING_INTERVAL_MS);

  wss.on('close', () => clearInterval(interval));

  return wss;
};
