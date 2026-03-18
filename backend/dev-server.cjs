#!/usr/bin/env node

const http = require('http');

const PORT = 3000;
const HOST = '0.0.0.0';

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.url === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'KIRA Backend API',
      environment: process.env.NODE_ENV || 'development',
      database: 'PostgreSQL (not connected in demo mode)'
    }, null, 2));
    return;
  }

  if (req.url === '/api/') {
    res.writeHead(200);
    res.end(JSON.stringify({
      message: 'KIRA Backend API',
      version: '1.0.0',
      status: 'Server running in demo mode',
      endpoints: {
        health: 'GET /health',
        auth: 'POST /api/auth/register, /api/auth/login, /api/auth/verify-email',
        reservations: 'GET/POST /api/reservations',
        technologies: 'GET /api/technologies',
        calendar: 'GET /api/calendar',
        admin: 'GET /api/admin/dashboard'
      },
      note: 'Database not connected. Full setup requires npm install and PostgreSQL'
    }, null, 2));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({
    error: 'Not found',
    path: req.url
  }));
});

server.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     KIRA Backend API Server (Demo Mode)                    ║
╚════════════════════════════════════════════════════════════╝

✓ Server listening on http://localhost:${PORT}
✓ Health check: http://localhost:${PORT}/health
✓ API info: http://localhost:${PORT}/api/

Environment: ${process.env.NODE_ENV || 'development'}

Full implementation requires:
- npm install (install dependencies)
- PostgreSQL database
- Configuration in .env file
`);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down backend server...');
  server.close();
});
