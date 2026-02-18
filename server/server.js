import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import https from 'https';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { cacheService } from './services/cacheService.js';
import bcrypt from 'bcrypt';
import { requestManager } from './services/RequestManager.js';
import routes from './routes/index.js';
import os from 'os';
import { getDiskInfoSync } from 'node-disk-info';
import Docker from 'dockerode';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Create HTTPS agent that ignores SSL errors
const httpsAgent = new https.Agent({
  rejectUnauthorized: false
});

// Proxy middleware for all API requests
const proxyRequest = async (req, res) => {
  try {
    const apiKey = process.env.VITE_OPMANAGER_API_KEY;
    const baseUrl = process.env.VITE_API_BASE_URL;
    const cacheKey = req.originalUrl;

    const fetchFn = async () => {
      const targetPath = req.originalUrl;
      const apiPath = targetPath.replace('/api/json', '');
      const finalUrl = new URL(`/api/json${apiPath}`, baseUrl);
      finalUrl.searchParams.append('apiKey', apiKey);

      const response = await fetch(finalUrl.toString(), {
        method: req.method,
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        agent: httpsAgent
      });

      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      return response.json();
    };

    const data = await requestManager.batchRequest(cacheKey, fetchFn);
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(error.message.includes('Rate limit') ? 429 : 500)
       .json({ error: error.message });
  }
};

// Initialize database connection
const dbPath = path.join(__dirname, '../database.sqlite');
const initDb = async () => {
  try {
    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });

    // Create users table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user'
      )
    `);
    
    // Create roles table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS roles (
        role TEXT PRIMARY KEY,
        permission TEXT
      )
    `);
    
    // Create admin if doesn't exist
    const admin = await db.get('SELECT * FROM users WHERE username = ?', ['admin']);
    if (!admin) {
      const hashedPassword = await bcrypt.hash('admin', 10);
      await db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'admin']
      );
      console.log('Created default admin user');
    }
    
    // Create admin role if doesn't exist
    const adminRole = await db.get('SELECT * FROM roles WHERE role = ?', ['admin']);
    if (!adminRole) {
      await db.run(
        'INSERT INTO roles (role, permission) VALUES (?, ?)',
        ['admin', 'all']
      );
      console.log('Created admin role');
    }
    
    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

let db = null;
// Ensure database is initialized before starting server
const startServer = async () => {
  try {
    db = await initDb();
    console.log('Database initialized at:', dbPath);

    // Make db available to routes
    app.set('db', db);
    
    // Mount routes
    app.use('/api', routes);
    
    // User routes
    app.post('/db/login', async (req, res) => {
      try {
        const { username, password } = req.body;
        
        const user = await db.get(
          'SELECT users.*, roles.permission FROM users LEFT JOIN roles ON users.role = roles.role WHERE users.username = ?',
          [username]
        );

        if (!user || !(await bcrypt.compare(password, user.password))) {
          return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        // Handle permissions based on role
        let permissions;
        if (user.role === 'admin') {
          permissions = 'all';
        } else {
          try {
            permissions = user.permission ? JSON.parse(user.permission) : [];
          } catch (e) {
            console.error('Error parsing permissions:', e);
            permissions = [];
          }
        }
        
        console.log('Login successful:', {
          username: user.username,
          role: user.role,
          permissions,
         timestamp: new Date().toISOString(),
        });

        res.json({
          success: true,
          user: {
            username: user.username,
            role: user.role,
            permissions
          }
        });
      } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, error: 'Server error' });
      }
    });
    
    app.get('/db/users', async (req, res) => {
      try {
        const users = await db.all('SELECT username, role FROM users');
        res.json({ success: true, users });
      } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    app.post('/db/users', async (req, res) => {
      try {
        const { username, password, role } = req.body;
        const existing = await db.get('SELECT username FROM users WHERE username = ?', [username]);
        if (existing) {
          return res.status(400).json({ success: false, error: 'Username already exists' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.run(
          'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
          [username, hashedPassword, role || 'user']
        );
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    app.delete('/db/users/:username', async (req, res) => {
      try {
        const { username } = req.params;
        if (username === 'admin') {
          return res.status(400).json({ success: false, error: 'Cannot delete admin user' });
        }
        const result = await db.run('DELETE FROM users WHERE username = ?', [username]);
        if (result.changes === 0) {
          return res.status(404).json({ success: false, error: 'User not found' });
        }
        res.json({ success: true });
      } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    app.post('/db/reset-password', async (req, res) => {
      try {
        const { username, oldPassword, newPassword } = req.body;
        const user = await db.get(
          'SELECT username, password FROM users WHERE username = ?',
          [username]
        );
        if (!user) {
          return res.status(401).json({ success: false, error: 'User not found' });
        }
        const passwordMatch = await bcrypt.compare(oldPassword, user.password);
        if (!passwordMatch) {
          return res.status(401).json({ success: false, error: 'Current password is incorrect' });
        }
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await db.run(
          'UPDATE users SET password = ? WHERE username = ?',
          [hashedNewPassword, username]
        );
        res.json({ success: true });
      } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    app.post('/db/reset-to-default', async (req, res) => {
      try {
        const { username } = req.body;
        let defaultPassword;

        // Get user's current role
        const user = await db.get('SELECT role FROM users WHERE username = ?', [username]);
        if (!user) {
          return res.status(404).json({ success: false, error: 'User not found' });
        }

        // Set default password
        defaultPassword = await bcrypt.hash('default123', 10);

        await db.run(
          'UPDATE users SET password = ? WHERE username = ?',
          [defaultPassword, username]
        );

        res.json({ success: true });
      } catch (error) {
        console.error('Reset to default error:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    // Cache monitoring endpoints
    app.get('/api/cache/stats', (_, res) => {
      res.json(cacheService.getStats());
    });
    
    app.post('/api/cache/clear', (_, res) => {
      cacheService.clear();
      res.json({ success: true, message: 'Cache cleared' });
    });
    
    // System stats endpoint
    // Improved CPU usage calculation (1 second interval, average across all CPUs)
function getCpuUsage() {
  return new Promise((resolve) => {
    const startMeasures = os.cpus().map(cpu => ({ ...cpu.times }));
    setTimeout(() => {
      const endMeasures = os.cpus().map(cpu => ({ ...cpu.times }));
      let idleDiff = 0, totalDiff = 0;

      for (let i = 0; i < startMeasures.length; i++) {
        const start = startMeasures[i];
        const end = endMeasures[i];
        const idle = end.idle - start.idle;
        const total = Object.keys(start).reduce((acc, key) => acc + (end[key] - start[key]), 0);
        idleDiff += idle;
        totalDiff += total;
      }

      const usage = totalDiff === 0 ? 0 : Math.round(100 - (100 * idleDiff / totalDiff));
      resolve(usage);
    }, 1000); // 1 second interval for more stable reading
  });
}

// Your existing Express app
app.get('/api/system-stats', async (req, res) => {
  try {
    const cpu = await getCpuUsage();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memPercent = Math.round((usedMem / totalMem) * 100);

    // Disk info
    let disks = {};
    try {
      const diskInfo = getDiskInfoSync();
      disks = diskInfo.reduce((acc, d) => {
        acc[d.mounted] = {
          percentage: Math.round((d.used / d.blocks) * 100),
          total: (d.blocks / (1024 ** 3)).toFixed(2) + 'GB',
          used: (d.used / (1024 ** 3)).toFixed(2) + 'GB'
        };
        return acc;
      }, {});
    } catch {
      disks = {};
    }

    // Docker container stats
    let docker = [];
    let dockerPs = [];
    let dockerVersion = '';
    let apiVersion = '';

    try {
      const dockerode = new Docker({ socketPath: '/var/run/docker.sock' });
      const versionInfo = await dockerode.version();
      dockerVersion = versionInfo.Version;
      apiVersion = versionInfo.ApiVersion;

      const containers = await dockerode.listContainers({ all: true });

     dockerPs = await Promise.all(
  containers.map(async (c) => {
    const container = dockerode.getContainer(c.Id);
    let stats = null;
    let cpu = '-';
    let memory = '-';
    let uptime = '-';

    try {
      stats = await container.stats({ stream: false });

      // CPU calculation
      const cpuDelta = stats.cpu_stats.cpu_usage.total_usage - stats.precpu_stats.cpu_usage.total_usage;
      const systemDelta = stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage;
      const cpuPercent = (cpuDelta > 0 && systemDelta > 0)
        ? ((cpuDelta / systemDelta) * stats.cpu_stats.online_cpus * 100.0).toFixed(2) + '%'
        : '-';

      cpu = cpuPercent;

      // Memory calculation
      const usedMem = stats.memory_stats.usage || 0;
      const totalMem = stats.memory_stats.limit || 1;
      const memPercent = ((usedMem / totalMem) * 100).toFixed(2) + '%';
      memory = `${memPercent} (${formatBytes(usedMem)})`;

      // Uptime
      const inspect = await container.inspect();
      uptime = formatUptime(inspect.State.StartedAt);
    } catch (err) {
      console.error(`Error getting stats for container ${c.Id}:`, err.message);
    }

    return {
      name: c.Names?.[0]?.replace(/^\//, '') || c.Id,
      image: c.Image,
      status: c.Status || c.State,
      ports: Array.isArray(c.Ports) && c.Ports.length > 0
        ? c.Ports.map(p =>
            `${p.IP ? p.IP + ':' : ''}${p.PublicPort ? p.PublicPort + '->' : ''}${p.PrivatePort}/${p.Type}`
          ).join(', ')
        : '-',
      cpu,
      memory,
      uptime
    };
  })
);


docker = dockerPs.filter(c => c.status?.toLowerCase().includes('up'));


    } catch (err) {
      console.error('Docker stats error:', err.message);
    }

    const hostname = process.env.HOST_HOSTNAME || os.hostname();
    const mainIp = await getMainIp();

    res.json({
      cpu,
      memory: {
        percentage: memPercent,
        total: formatBytes(totalMem),
        used: formatBytes(usedMem)
      },
      disks,
      docker,
      dockerPs,
      dockerVersion,
      apiVersion,
      hostname,
      mainIp,
      osInfo: `${os.type()} ${os.release()}`
    });
  } catch (err) {
    console.error('Error getting system stats:', err);
    res.status(500).json({ error: 'Failed to get system stats' });
  }
});
    
    // --- Prometheus proxy endpoints ---
function formatBytes(bytes) {
  if (bytes === 0 || isNaN(bytes)) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

const PROMETHEUS_BASE = 'http://10.0.5.77:9090/api/v1/query';

app.get('/api/prometheus/cpu', async (req, res) => {
  try {
    const promQuery = '100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[1m])) * 100)';
    const encoded = encodeURIComponent(promQuery);
    const response = await fetch(`${PROMETHEUS_BASE}?query=${encoded}`);
    const data = await response.json();
    let percent = null;
    if (data.data?.result?.[0]?.value?.[1]) {
      percent = parseFloat(data.data.result[0].value[1]).toFixed(2);
    }
    res.json({ percent: percent !== null ? `${percent}%` : null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch CPU from Prometheus' });
  }
});

app.get('/api/prometheus/memory', async (req, res) => {
  try {
    const totalQuery = 'node_memory_MemTotal_bytes';
    const availQuery = 'node_memory_MemAvailable_bytes';

    const totalRes = await fetch(`${PROMETHEUS_BASE}?query=${encodeURIComponent(totalQuery)}`);
    const availRes = await fetch(`${PROMETHEUS_BASE}?query=${encodeURIComponent(availQuery)}`);

    const total = parseFloat((await totalRes.json()).data.result[0].value[1]);
    const available = parseFloat((await availRes.json()).data.result[0].value[1]);
    const used = total - available;
    const percent = ((used / total) * 100).toFixed(2);

    res.json({
      percent: `${percent}%`,
      humanReadable: `${formatBytes(used)} / ${formatBytes(total)}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch memory data' });
  }
});

app.get('/api/prometheus/disk', async (req, res) => {
  try {
    const sizeQuery = 'node_filesystem_size_bytes{mountpoint="/"}';
    const availQuery = 'node_filesystem_avail_bytes{mountpoint="/"}';

    const sizeRes = await fetch(`${PROMETHEUS_BASE}?query=${encodeURIComponent(sizeQuery)}`);
    const availRes = await fetch(`${PROMETHEUS_BASE}?query=${encodeURIComponent(availQuery)}`);

    const total = parseFloat((await sizeRes.json()).data.result[0].value[1]);
    const available = parseFloat((await availRes.json()).data.result[0].value[1]);
    const used = total - available;
    const percent = ((used / total) * 100).toFixed(2);

    res.json({
      percent: `${percent}%`,
      humanReadable: `${formatBytes(used)} / ${formatBytes(total)}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch disk data' });
  }
});

    // Use the proxy middleware
    app.use('/api/json', proxyRequest);
    
    const PORT = 3001;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Get main IP address
async function getMainIp() {
  // First priority: use the environment variable if provided
  if (process.env.HOST_IP) {
    return process.env.HOST_IP;
  }

  const hostname = process.env.HOST_HOSTNAME || os.hostname();

  try {
    const { address } = await dns.promises.lookup(hostname);
    return address;
  } catch (error) {
    console.error('Failed to resolve IP from hostname:', hostname, error.message);
    return '127.0.0.1'; // fallback
  }
}

// Start the server
startServer();