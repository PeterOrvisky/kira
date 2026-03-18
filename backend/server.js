#!/usr/bin/env node

// Minimal KIRA Backend Server
// This is a simplified version to demonstrate the project structure

import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = 3000;
const HOST = '0.0.0.0';

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: 'OK',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: 'PostgreSQL (not connected - demo mode)'
    }, null, 2));
    return;
  }

  // API routes status
  if (req.url === '/api/' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({
      message: 'KIRA API Server',
      version: '1.0.0',
      endpoints: {
        auth: 'POST /api/auth/register, /api/auth/login, /api/auth/verify-email',
        reservations: 'GET/POST /api/reservations',
        technologies: 'GET /api/technologies',
        calendar: 'GET /api/calendar',
        admin: 'GET /api/admin/dashboard'
      },
      status: 'Running in demo mode - database not connected'
    }, null, 2));
    return;
  }

  // Auth endpoints skeleton
  if (req.url.startsWith('/api/auth/')) {
    if (req.url === '/api/auth/register' && req.method === 'POST') {
      res.writeHead(201);
      res.end(JSON.stringify({
        message: 'Registration endpoint ready',
        note: 'Database needed to complete implementation'
      }, null, 2));
      return;
    }
  }

  // Default 404
  res.writeHead(404);
  res.end(JSON.stringify({
    error: 'Route not found',
    path: req.url,
    method: req.method
  }, null, 2));
});

server.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     KIRA - STEM Workshop Reservation System                ║
║     Backend Server (Demo Mode)                             ║
╚════════════════════════════════════════════════════════════╝

✓ Server running on http://${HOST}:${PORT}
✓ Environment: ${process.env.NODE_ENV || 'development'}
✓ Health check: http://localhost:${PORT}/health
✓ API Info: http://localhost:${PORT}/api/

Note: This is a demo/minimal version.
Full implementation requires:
- Node.js dependencies (npm install)
- PostgreSQL database
- Environment variables configured

Documentation:
- API: docs/API.md
- Database: docs/DATABASE.md
- Deployment: docs/DEPLOYMENT.md
`);
});

process.on('SIGTERM', () => {
  console.log('Server shutting down...');
  server.close();
});
