const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ─── SSE Helper ────────────────────────────────────────────────────────────────
function setupSSE(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Send a comment to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
  });

  return heartbeat;
}

function sendEvent(res, eventType, data) {
  res.write(`event: ${eventType}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

// ─── Route 1: Real-time Log Stream ─────────────────────────────────────────────
const logMessages = [
  { level: 'INFO',    msg: 'Application started successfully' },
  { level: 'INFO',    msg: 'Database connection established' },
  { level: 'DEBUG',   msg: 'Cache warmed up: 1,024 entries loaded' },
  { level: 'INFO',    msg: 'HTTP server listening on port 8080' },
  { level: 'WARNING', msg: 'Memory usage above 70% threshold' },
  { level: 'INFO',    msg: 'New user registered: user_8821' },
  { level: 'DEBUG',   msg: 'Query executed in 12ms: SELECT * FROM orders' },
  { level: 'INFO',    msg: 'Email notification dispatched to user_8821' },
  { level: 'ERROR',   msg: 'Failed to fetch external API: timeout after 5000ms' },
  { level: 'INFO',    msg: 'Retry attempt 1/3 for external API' },
  { level: 'INFO',    msg: 'External API request succeeded on retry' },
  { level: 'WARNING', msg: 'Rate limit approaching: 850/1000 requests' },
  { level: 'DEBUG',   msg: 'Background job "cleanup" completed: 234 records removed' },
  { level: 'INFO',    msg: 'Scheduled report generated and uploaded' },
  { level: 'ERROR',   msg: 'Unhandled exception in worker thread #4' },
  { level: 'INFO',    msg: 'Worker thread #4 restarted gracefully' },
  { level: 'INFO',    msg: 'Health check passed: all services nominal' },
  { level: 'DEBUG',   msg: 'WebSocket client disconnected: client_002' },
  { level: 'INFO',    msg: 'Configuration reload triggered by signal SIGHUP' },
  { level: 'INFO',    msg: 'Graceful shutdown initiated...' },
];

app.get('/api/sse/logs', (req, res) => {
  const heartbeat = setupSSE(req, res);
  let index = 0;

  const interval = setInterval(() => {
    if (index >= logMessages.length) {
      index = 0; // loop
    }
    const log = logMessages[index++];
    sendEvent(res, 'log', {
      id: Date.now(),
      level: log.level,
      message: log.msg,
      timestamp: new Date().toISOString(),
      service: 'api-server',
    });
  }, 800);

  req.on('close', () => {
    clearInterval(interval);
    clearInterval(heartbeat);
  });
});

// ─── Route 2: Stock Price Stream ───────────────────────────────────────────────
const stocks = {
  AAPL: { price: 189.25, name: 'Apple Inc.' },
  TSLA: { price: 248.50, name: 'Tesla Inc.' },
  GOOGL: { price: 141.80, name: 'Alphabet Inc.' },
  MSFT: { price: 378.90, name: 'Microsoft Corp.' },
  NVDA: { price: 495.30, name: 'NVIDIA Corp.' },
};

app.get('/api/sse/stocks', (req, res) => {
  const heartbeat = setupSSE(req, res);
  const localStocks = JSON.parse(JSON.stringify(stocks));

  const interval = setInterval(() => {
    const symbols = Object.keys(localStocks);
    // Update 1-3 random stocks each tick
    const count = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < count; i++) {
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      const stock = localStocks[symbol];
      const change = (Math.random() - 0.48) * 3; // Slight upward bias
      const prevPrice = stock.price;
      stock.price = Math.max(1, parseFloat((stock.price + change).toFixed(2)));
      const changePercent = parseFloat((((stock.price - prevPrice) / prevPrice) * 100).toFixed(2));

      sendEvent(res, 'stock', {
        symbol,
        name: stock.name,
        price: stock.price,
        change: parseFloat(change.toFixed(2)),
        changePercent,
        direction: change >= 0 ? 'up' : 'down',
        timestamp: new Date().toISOString(),
      });
    }
  }, 500);

  req.on('close', () => {
    clearInterval(interval);
    clearInterval(heartbeat);
  });
});

// ─── Route 3: Progress Stream ──────────────────────────────────────────────────
app.get('/api/sse/progress', (req, res) => {
  const heartbeat = setupSSE(req, res);

  const steps = [
    { step: 1, label: 'Initializing environment',    duration: 600 },
    { step: 2, label: 'Fetching dependencies',        duration: 1200 },
    { step: 3, label: 'Compiling source files',       duration: 1500 },
    { step: 4, label: 'Running test suite',           duration: 2000 },
    { step: 5, label: 'Building production bundle',   duration: 1800 },
    { step: 6, label: 'Optimizing assets',            duration: 1000 },
    { step: 7, label: 'Uploading to CDN',             duration: 1300 },
    { step: 8, label: 'Updating deployment manifest', duration: 700 },
    { step: 9, label: 'Running smoke tests',          duration: 900 },
    { step: 10, label: 'Deployment complete!',         duration: 0 },
  ];

  let currentStep = 0;

  function runNextStep() {
    if (currentStep >= steps.length) {
      clearInterval(heartbeat);
      res.end();
      return;
    }

    const step = steps[currentStep];
    const progress = Math.round(((currentStep + 1) / steps.length) * 100);

    sendEvent(res, 'progress', {
      step: step.step,
      total: steps.length,
      label: step.label,
      progress,
      status: currentStep === steps.length - 1 ? 'done' : 'running',
      timestamp: new Date().toISOString(),
    });

    currentStep++;

    if (currentStep < steps.length) {
      setTimeout(runNextStep, step.duration);
    } else {
      clearInterval(heartbeat);
      setTimeout(() => res.end(), 500);
    }
  }

  runNextStep();

  req.on('close', () => {
    clearInterval(heartbeat);
  });
});

// ─── Route 4: Notifications Stream ─────────────────────────────────────────────
const notifTypes = ['message', 'alert', 'success', 'info'];
const notifData = {
  message: [
    { title: 'New Message', body: 'Alice: Hey, are you available for a quick sync?' },
    { title: 'New Message', body: 'Bob: The PR is ready for review.' },
    { title: 'New Message', body: 'Carol: Can you check the staging deployment?' },
  ],
  alert: [
    { title: 'System Alert', body: 'CPU usage spiked to 92% on prod-server-01' },
    { title: 'Security Alert', body: 'Unusual login detected from IP 203.0.113.42' },
    { title: 'Disk Alert', body: 'Storage at 85% capacity on db-server-02' },
  ],
  success: [
    { title: 'Deployment Successful', body: 'v2.4.1 is live on production' },
    { title: 'Build Passed', body: 'All 247 tests passed in CI pipeline' },
    { title: 'Backup Complete', body: 'Database backup completed (3.2 GB)' },
  ],
  info: [
    { title: 'Scheduled Maintenance', body: 'Maintenance window starts in 30 minutes' },
    { title: 'New Feature Available', body: 'Dark mode is now available in settings' },
    { title: 'Weekly Report Ready', body: 'Your analytics report for last week is ready' },
  ],
};

app.get('/api/sse/notifications', (req, res) => {
  const heartbeat = setupSSE(req, res);

  const interval = setInterval(() => {
    const type = notifTypes[Math.floor(Math.random() * notifTypes.length)];
    const items = notifData[type];
    const item = items[Math.floor(Math.random() * items.length)];

    sendEvent(res, 'notification', {
      id: `notif_${Date.now()}`,
      type,
      title: item.title,
      body: item.body,
      timestamp: new Date().toISOString(),
    });
  }, 2500);

  req.on('close', () => {
    clearInterval(interval);
    clearInterval(heartbeat);
  });
});

// ─── Health Check ───────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`\n  SSE Demo Server running at http://localhost:${PORT}`);
  console.log(`  Endpoints:`);
  console.log(`    GET /api/sse/logs           → Real-time log stream`);
  console.log(`    GET /api/sse/stocks         → Stock price ticker`);
  console.log(`    GET /api/sse/progress       → Deployment progress`);
  console.log(`    GET /api/sse/notifications  → Push notifications\n`);
});
