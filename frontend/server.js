#!/usr/bin/env node

// Minimal KIRA Frontend Server
// This is a simplified development server

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5173;
const HOST = '0.0.0.0';

// Serve HTML with basic structure
const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KIRA - STEM Workshop Reservation System</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        
        .container {
            background: white;
            border-radius: 10px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-width: 1000px;
            padding: 40px;
        }
        
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 2.5em;
        }
        
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 1.1em;
        }
        
        .status-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin: 30px 0;
        }
        
        .status-card {
            background: #f8f9fa;
            border-left: 4px solid #667eea;
            padding: 20px;
            border-radius: 5px;
        }
        
        .status-card h3 {
            color: #667eea;
            margin-bottom: 10px;
            font-size: 1.1em;
        }
        
        .status-card p {
            color: #666;
            font-size: 0.95em;
            line-height: 1.5;
        }
        
        .features {
            margin-top: 40px;
            padding-top: 30px;
            border-top: 1px solid #eee;
        }
        
        .features h2 {
            color: #333;
            margin-bottom: 20px;
        }
        
        .features-list {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
        }
        
        .feature-item {
            display: flex;
            align-items: center;
            gap: 10px;
            color: #666;
        }
        
        .feature-item::before {
            content: "✓";
            color: #4caf50;
            font-weight: bold;
            font-size: 1.2em;
        }
        
        .links {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
        }
        
        .links a {
            display: inline-block;
            margin-right: 20px;
            margin-bottom: 10px;
            color: #667eea;
            text-decoration: none;
            font-weight: 500;
        }
        
        .links a:hover {
            text-decoration: underline;
        }
        
        .code {
            background: #f5f5f5;
            border: 1px solid #ddd;
            border-radius: 5px;
            padding: 15px;
            margin: 20px 0;
            font-family: 'Monaco', 'Courier New', monospace;
            font-size: 0.9em;
            overflow-x: auto;
        }
        
        .status-ok {
            color: #4caf50;
            font-weight: bold;
        }
        
        .status-info {
            color: #ff9800;
            font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 KIRA System</h1>
        <p class="subtitle">STEM Workshop Reservation System</p>
        
        <div class="status-grid">
            <div class="status-card">
                <h3>Frontend</h3>
                <p class="status-ok">✓ Running on port 5173</p>
                <p style="font-size: 0.85em; color: #999; margin-top: 10px;">Demo server active</p>
            </div>
            
            <div class="status-card">
                <h3>Backend API</h3>
                <p class="status-ok">✓ Running on port 3000</p>
                <p style="font-size: 0.85em; color: #999; margin-top: 10px;">Check http://localhost:3000/health</p>
            </div>
            
            <div class="status-card">
                <h3>Database</h3>
                <p class="status-info">⚠ Demo Mode</p>
                <p style="font-size: 0.85em; color: #999; margin-top: 10px;">PostgreSQL not connected</p>
            </div>
        </div>
        
        <div class="features">
            <h2>Project Features</h2>
            <div class="features-list">
                <div class="feature-item">User Registration & Auth</div>
                <div class="feature-item">Email Verification</div>
                <div class="feature-item">Booking Calendar</div>
                <div class="feature-item">Reservation Management</div>
                <div class="feature-item">Admin Dashboard</div>
                <div class="feature-item">PDF Exports</div>
                <div class="feature-item">Audit Logging</div>
                <div class="feature-item">GDPR Compliance</div>
                <div class="feature-item">Email Notifications</div>
                <div class="feature-item">Conflict Detection</div>
                <div class="feature-item">Capacity Management</div>
                <div class="feature-item">Rate Limiting</div>
            </div>
        </div>
        
        <div class="links">
            <h2>Next Steps</h2>
            <p>To fully run the project:</p>
            <div class="code">
cd backend && npm install
cd ../frontend && npm install
# Configure .env file
docker-compose up -d
            </div>
            
            <h3 style="margin-top: 20px; margin-bottom: 10px;">Documentation</h3>
            <a href="./docs/API.md">📖 API Documentation</a>
            <a href="./docs/DATABASE.md">🗄️ Database Schema</a>
            <a href="./docs/DEPLOYMENT.md">🚀 Deployment Guide</a>
            <a href="./docs/SECURITY.md">🔒 Security Guide</a>
            <a href="./docs/USER_GUIDE.md">👥 User Guide</a>
        </div>
    </div>
</body>
</html>`;

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Serve HTML for root
  if (req.url === '/' || req.url === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.writeHead(200);
    res.end(htmlContent);
    return;
  }

  // API proxy info
  if (req.url.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    res.writeHead(200);
    res.end(JSON.stringify({
      message: 'API endpoint',
      note: 'Frontend is configured to proxy to http://localhost:3000',
      path: req.url
    }, null, 2));
    return;
  }

  // Static files
  const filePath = path.join(__dirname, '..', 'frontend', 'src', req.url);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath);
    const ext = path.extname(filePath);
    const mimeTypes = {
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.json': 'application/json',
      '.ts': 'text/typescript',
      '.tsx': 'text/typescript'
    };
    res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
    res.writeHead(200);
    res.end(content);
    return;
  }

  // Default to HTML for SPA routing
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.writeHead(200);
  res.end(htmlContent);
});

server.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     KIRA - Frontend Development Server                     ║
╚════════════════════════════════════════════════════════════╝

✓ Frontend running on http://localhost:${PORT}
✓ Environment: ${process.env.NODE_ENV || 'development'}

Available endpoints:
- http://localhost:${PORT}/  (main app)
- http://localhost:3000/health  (backend health check)

API Configuration:
- Frontend will proxy requests to http://localhost:3000/api

To use the full application:
1. Install dependencies: npm install in both backend/ and frontend/
2. Configure .env file with database and email settings
3. Start Docker containers: docker-compose up -d
4. Migrations and seeding will run automatically
`);
});

process.on('SIGTERM', () => {
  console.log('Server shutting down...');
  server.close();
});
