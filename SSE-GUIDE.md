# Server-Sent Events 技术详解

## 目录

1. [什么是 SSE](#1-什么是-sse)
2. [SSE 的工作原理](#2-sse-的工作原理)
3. [SSE 协议规范](#3-sse-协议规范)
4. [浏览器 EventSource API](#4-浏览器-eventsource-api)
5. [服务端实现](#5-服务端实现)
6. [SSE vs WebSocket vs 轮询](#6-sse-vs-websocket-vs-轮询)
7. [断线重连机制](#7-断线重连机制)
8. [常见问题与陷阱](#8-常见问题与陷阱)
9. [生产环境注意事项](#9-生产环境注意事项)
10. [适用场景](#10-适用场景)

---

## 1. 什么是 SSE

Server-Sent Events（服务端推送事件）是一种基于 HTTP 的**单向实时通信**技术，允许服务端主动向客户端持续推送数据，而无需客户端反复发起请求。

它是 HTML5 规范的一部分，由 W3C 标准化，所有现代浏览器均原生支持。

### 核心特点

- **单向**：只能服务端 → 客户端，客户端不能通过同一连接发送数据
- **基于 HTTP**：复用标准 HTTP 连接，无需升级协议
- **文本协议**：数据格式为纯文本，天然支持 UTF-8
- **自动重连**：浏览器内置断线重连，无需额外代码
- **事件 ID**：支持断点续传，重连后从上次位置继续接收

---

## 2. SSE 的工作原理

```
客户端                              服务端
  │                                   │
  │  GET /api/sse/stream              │
  │──────────────────────────────────>│
  │                                   │
  │  HTTP/1.1 200 OK                  │
  │  Content-Type: text/event-stream  │
  │  Connection: keep-alive           │
  │<──────────────────────────────────│
  │                                   │
  │  event: message                   │
  │  data: {"text": "hello"}          │
  │                                   │
  │<──────────────────────────────────│  ← 第 1 条事件
  │                                   │
  │  event: message                   │
  │  data: {"text": "world"}          │
  │                                   │
  │<──────────────────────────────────│  ← 第 2 条事件（连接持续保持）
  │                                   │
  │         ... 连接持续保持 ...       │
```

与普通 HTTP 请求的区别在于：**响应不会立即结束**，服务端持续向响应流写入数据，客户端持续读取，直到连接关闭。

---

## 3. SSE 协议规范

### 3.1 响应头

服务端必须设置以下响应头：

```http
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

`Content-Type: text/event-stream` 是触发浏览器启用 SSE 解析的关键。

### 3.2 事件格式

每条事件由一个或多个**字段行**组成，以**空行**（`\n\n`）作为结束标志：

```
[字段名]: [值]\n
\n
```

#### 支持的字段

| 字段 | 说明 | 示例 |
|------|------|------|
| `data` | 事件数据，可多行 | `data: hello` |
| `event` | 事件类型名称，默认为 `message` | `event: update` |
| `id` | 事件 ID，用于断点续传 | `id: 42` |
| `retry` | 重连等待时间（毫秒） | `retry: 3000` |
| `: ` | 注释行，客户端忽略，用于保活 | `: heartbeat` |

### 3.3 事件示例

**最简单的事件（无类型）：**
```
data: Hello, World!

```

**带类型和 ID：**
```
id: 100
event: stock-update
data: {"symbol":"AAPL","price":190.32}

```

**多行 data（会被拼接成一个字符串，中间加换行符）：**
```
data: line one
data: line two
data: line three

```
客户端收到的 `e.data` 为 `"line one\nline two\nline three"`

**注释行（保活心跳）：**
```
: this is a comment, browser ignores it

```

---

## 4. 浏览器 EventSource API

### 4.1 建立连接

```js
const es = new EventSource('/api/sse/stream');
// 也支持跨域（需服务端设置 CORS）
const es = new EventSource('https://other.com/stream', { withCredentials: true });
```

### 4.2 监听事件

```js
// 监听默认事件（event 字段为空或 "message"）
es.onmessage = (e) => {
  console.log(e.data);      // 原始字符串
  console.log(e.lastEventId); // 事件 ID
};

// 监听自定义事件类型
es.addEventListener('stock-update', (e) => {
  const stock = JSON.parse(e.data);
  console.log(stock.symbol, stock.price);
});

es.addEventListener('notification', (e) => {
  showToast(JSON.parse(e.data));
});
```

### 4.3 连接状态

```js
es.readyState
// 0 = CONNECTING  正在连接
// 1 = OPEN        已连接
// 2 = CLOSED      已关闭
```

### 4.4 错误处理

```js
es.onerror = (e) => {
  if (es.readyState === EventSource.CLOSED) {
    console.log('连接已关闭，不再重连');
  } else {
    console.log('连接出错，浏览器将自动重连...');
  }
};
```

### 4.5 主动关闭

```js
es.close(); // 关闭连接，不会自动重连
```

### 4.6 完整示例

```js
function createSSEClient(url, handlers) {
  const es = new EventSource(url);

  es.onopen = () => console.log('SSE 已连接');
  es.onerror = () => console.warn('SSE 错误，等待重连...');

  Object.entries(handlers).forEach(([event, handler]) => {
    es.addEventListener(event, (e) => {
      try {
        handler(JSON.parse(e.data));
      } catch (err) {
        console.error('数据解析失败', e.data);
      }
    });
  });

  return () => es.close(); // 返回清理函数
}

// 使用
const cleanup = createSSEClient('/api/sse/logs', {
  log: (data) => appendLog(data),
  error: (data) => showError(data),
});

// 组件卸载时调用
cleanup();
```

---

## 5. 服务端实现

### 5.1 Node.js + Express

```js
app.get('/api/sse/stream', (req, res) => {
  // 1. 设置必要响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  // 如果有 Nginx 反向代理，禁用其缓冲
  res.setHeader('X-Accel-Buffering', 'no');

  // 2. 立即刷新响应头到客户端（关键！）
  res.flushHeaders();

  // 3. 发送事件的辅助函数
  function send(eventType, data) {
    res.write(`event: ${eventType}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  // 4. 开始推送数据
  const timer = setInterval(() => {
    send('update', { time: Date.now(), value: Math.random() });
  }, 1000);

  // 5. 客户端断开时清理资源（重要！）
  req.on('close', () => {
    clearInterval(timer);
    res.end();
  });
});
```

### 5.2 发送带 ID 的事件（支持断点续传）

```js
let eventId = 0;

function sendWithId(res, eventType, data) {
  res.write(`id: ${++eventId}\n`);
  res.write(`event: ${eventType}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}
```

客户端重连时会在请求头中携带 `Last-Event-ID`，服务端可读取并从该位置续传：

```js
app.get('/api/sse/stream', (req, res) => {
  const lastId = parseInt(req.headers['last-event-id'] || '0', 10);
  // 从 lastId 之后开始发送历史数据...
});
```

### 5.3 设置重连间隔

```js
// 告知客户端重连等待 5 秒（默认 3 秒）
res.write('retry: 5000\n\n');
```

---

## 6. SSE vs WebSocket vs 轮询

### 对比总览

| 特性 | 短轮询 | 长轮询 | SSE | WebSocket |
|------|--------|--------|-----|-----------|
| 通信方向 | 单向（客户端拉取） | 单向（客户端拉取） | 单向（服务端推送） | 双向 |
| 协议 | HTTP | HTTP | HTTP | WS（需升级） |
| 实时性 | 低（受轮询间隔限制） | 中 | 高 | 高 |
| 服务端压力 | 高（频繁建连） | 中 | 低（长连接复用） | 低 |
| 浏览器支持 | 全部 | 全部 | 全部现代浏览器 | 全部现代浏览器 |
| 自动重连 | 需手动实现 | 需手动实现 | 浏览器原生支持 | 需手动实现 |
| 代理穿透 | 容易 | 容易 | 容易（标准 HTTP） | 部分代理不支持 |
| 实现复杂度 | 低 | 中 | 低 | 高 |
| 适合场景 | 低频更新 | 低频推送 | 持续推送 | 实时双向交互 |

### 何时选择 SSE

✅ **适合 SSE 的场景：**
- 实时日志、监控数据展示
- 股票行情、体育比分、新闻 Feed
- 进度条、任务状态推送
- 系统通知、消息提醒
- AI 流式输出（如 ChatGPT 打字效果）

❌ **不适合 SSE 的场景：**
- 需要客户端向服务端发送实时数据（如聊天室）
- 需要极低延迟的双向交互（如多人游戏）
- 需要二进制数据传输

---

## 7. 断线重连机制

### 浏览器内置重连

`EventSource` 会在连接断开后**自动重连**，默认等待约 3 秒。重连时：

1. 浏览器向同一 URL 发起新的 GET 请求
2. 如果之前收到过带 `id` 的事件，请求头会携带 `Last-Event-ID: <最后收到的 ID>`
3. 服务端可据此决定是否补发错过的事件

```
重连请求头：
GET /api/sse/stream HTTP/1.1
Last-Event-ID: 42
Accept: text/event-stream
```

### 禁止自动重连

服务端关闭连接时，如果**不想让浏览器重连**，应返回 HTTP `204 No Content` 或在关闭前发送 `retry: 0`。

### 手动控制重连

```js
let es = null;

function connect() {
  es = new EventSource('/api/sse/stream');
  es.onerror = () => {
    es.close();
    // 自定义退避策略：5 秒后重连
    setTimeout(connect, 5000);
  };
}

connect();
```

---

## 8. 常见问题与陷阱

### 问题 1：数据没有实时到达，有延迟

**原因：** 服务端框架或反向代理开启了响应缓冲。

**解决：**
```js
// Express：立即刷新响应头
res.flushHeaders();

// Nginx：禁用代理缓冲
res.setHeader('X-Accel-Buffering', 'no');
// 或在 Nginx 配置中：proxy_buffering off;
```

### 问题 2：连接建立后立刻断开

**原因：** 服务端函数执行完毕后响应自动结束。

**解决：** 必须保持一个异步操作（定时器、事件监听等）阻止函数退出，并在客户端断开时清理：

```js
app.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.flushHeaders();

  const timer = setInterval(() => {
    res.write(`data: ping\n\n`);
  }, 1000);

  req.on('close', () => clearInterval(timer)); // 必须清理！
});
```

### 问题 3：浏览器连接数限制

**原因：** HTTP/1.1 每个域名默认限制 **6 个并发连接**，SSE 会长期占用其中一个，导致同域其他请求被阻塞。

**解决：**
- 使用 **HTTP/2**（连接数限制大幅提升，通常 100+）
- 将 SSE 服务部署到独立子域名

### 问题 4：`scrollIntoView` 导致整页滚动

**原因：** `element.scrollIntoView()` 会让页面视口滚动到该元素，不局限于父容器内部。

**解决：** 改用父容器的 `scrollTop` 属性控制内部滚动：

```js
// 错误做法：会触发整页滚动
logEndRef.current.scrollIntoView({ behavior: 'smooth' });

// 正确做法：只滚动容器内部
containerRef.current.scrollTop = containerRef.current.scrollHeight;
```

### 问题 5：平滑滚动与自动滚动检测冲突

**原因：** `behavior: 'smooth'` 触发动画期间，`onScroll` 会持续触发，`scrollTop` 尚未到达底部，导致误判为"用户向上滚动"，将自动滚动标志置为 `false`。

**解决：** 用标志位区分程序触发的滚动和用户手动滚动：

```js
const isProgrammatic = useRef(false);

// 触发滚动时
isProgrammatic.current = true;
container.scrollTop = container.scrollHeight;
requestAnimationFrame(() => { isProgrammatic.current = false; });

// onScroll 处理时
const handleScroll = () => {
  if (isProgrammatic.current) return; // 忽略程序触发的滚动
  const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 40;
  autoScroll.current = atBottom;
};
```

### 问题 6：跨域请求被拒绝

**解决：** 服务端添加 CORS 头：

```js
res.setHeader('Access-Control-Allow-Origin', '*');
// 或指定域名：
res.setHeader('Access-Control-Allow-Origin', 'https://your-app.com');
```

---

## 9. 生产环境注意事项

### 9.1 连接数管理

每个 SSE 连接都占用一个服务端连接句柄，需要追踪和管理：

```js
const clients = new Set();

app.get('/api/sse/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.flushHeaders();

  clients.add(res);
  console.log(`当前连接数: ${clients.size}`);

  req.on('close', () => {
    clients.delete(res);
    console.log(`连接断开，剩余: ${clients.size}`);
  });
});

// 广播给所有连接的客户端
function broadcast(eventType, data) {
  clients.forEach((res) => {
    res.write(`event: ${eventType}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}
```

### 9.2 Nginx 反向代理配置

```nginx
location /api/sse/ {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Connection '';       # 禁用 keep-alive 超时复用
    proxy_buffering off;                  # 禁用缓冲（关键！）
    proxy_cache off;
    proxy_read_timeout 3600s;             # 延长超时（默认 60s 会断开）
    chunked_transfer_encoding on;
}
```

### 9.3 心跳保活

代理服务器通常会在一段时间没有数据时关闭"空闲"连接，需要定期发送注释保持连接活跃：

```js
// 每 15 秒发送一次心跳
const heartbeat = setInterval(() => {
  res.write(': heartbeat\n\n');
}, 15000);

req.on('close', () => clearInterval(heartbeat));
```

### 9.4 认证

SSE 基于 HTTP，认证方式与普通接口相同，推荐使用 URL 参数或 Cookie：

```js
// 客户端：携带 token（EventSource 不支持自定义请求头）
const es = new EventSource(`/api/sse/stream?token=${authToken}`);
// 或依赖 Cookie（自动携带）
const es = new EventSource('/api/sse/stream', { withCredentials: true });

// 服务端：验证 token
app.get('/api/sse/stream', (req, res) => {
  const token = req.query.token || req.cookies.token;
  if (!isValidToken(token)) {
    return res.status(401).end();
  }
  // ...
});
```

> **注意：** `EventSource` 不支持设置自定义请求头（如 `Authorization: Bearer ...`），这是其相比 WebSocket 的一个局限。如需携带 Token，可使用 URL 参数或 Cookie。

---

## 10. 适用场景

### 实时监控仪表板

```
服务端指标（CPU、内存、QPS）→ SSE → 前端图表实时更新
```

### AI 流式输出

大语言模型生成文字时逐 token 推送，实现"打字机效果"：

```js
// 服务端（伪代码）
for await (const chunk of llm.stream(prompt)) {
  res.write(`data: ${JSON.stringify({ token: chunk })}\n\n`);
}
res.write(`data: [DONE]\n\n`);
res.end();
```

### 实时协作（只读同步）

文档被他人修改时，通过 SSE 通知其他在线用户刷新：

```
用户 A 修改文档 → 服务端保存 → 广播 SSE → 用户 B/C 收到更新通知
```

### CI/CD 构建日志

构建过程实时将日志行推送给用户，无需用户刷新页面：

```
构建进程 stdout → Node.js 进程读取 → SSE → 浏览器实时展示
```

---

## 扩展阅读

- [MDN: Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [MDN: EventSource API](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)
- [W3C: SSE 规范](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [Can I use: EventSource](https://caniuse.com/eventsource)
