# SSE Demo

基于 **Node.js + Express** 和 **React** 构建的 Server-Sent Events 完整示例项目，演示如何通过 SSE 实现服务端实时数据推送。

## 功能演示

| Demo | 端点 | 描述 | 推送频率 |
|------|------|------|---------|
| 实时日志流 | `GET /api/sse/logs` | 模拟服务端日志输出，包含 INFO / DEBUG / WARN / ERROR 级别 | 800ms |
| 股票行情 | `GET /api/sse/stocks` | 5 支股票实时报价，价格变动高亮闪烁 | 500ms |
| 部署进度 | `GET /api/sse/progress` | 10 步部署流水线，逐步推进并展示进度条 | 步骤间隔 |
| 通知推送 | `GET /api/sse/notifications` | 消息 / 告警 / 成功通知，含右上角 Toast 弹窗 | 2.5s |

## 项目结构

```
sse-demo/
├── package.json              # 根目录脚本（安装 / 启动）
├── server/
│   ├── package.json
│   └── index.js              # Express SSE 服务器（端口 3001）
└── client/
    ├── index.html
    ├── vite.config.js        # 开发代理：/api → localhost:3001
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── hooks/
        │   └── useSSE.js     # 通用 SSE Hook（封装 EventSource API）
        └── components/
            ├── StatusBadge.jsx       # 连接状态徽标
            ├── LogStream.jsx         # 实时日志面板
            ├── StockTicker.jsx       # 股票行情表格
            ├── ProgressDemo.jsx      # 部署进度条
            └── NotificationFeed.jsx  # 通知消息流
```

## 快速开始

**环境要求：** Node.js >= 16、yarn

### 1. 安装依赖

```bash
# 分别进入两个目录安装
yarn --cwd server install
yarn --cwd client install
```

### 2. 启动后端

```bash
cd server
yarn dev      # 使用 nodemon，支持热重启
# 或
yarn start    # 直接用 node 启动
```

服务运行在 `http://localhost:3001`

### 3. 启动前端

```bash
cd client
yarn dev
```

浏览器访问 `http://localhost:5173`

## SSE 协议说明

### 服务端格式

每个事件由以下文本块构成，以**两个换行符**结束：

```
event: <事件类型>
data: <JSON 字符串>

```

示例：

```
event: log
data: {"level":"INFO","message":"Server started","timestamp":"2026-03-17T07:00:00.000Z"}

```

### 客户端接收

浏览器原生支持 `EventSource` API，无需额外依赖：

```js
const es = new EventSource('/api/sse/logs');

es.addEventListener('log', (e) => {
  const data = JSON.parse(e.data);
  console.log(data.level, data.message);
});

es.onerror = () => console.error('连接断开，浏览器将自动重连');
```

### `useSSE` Hook 用法

项目封装了 `useSSE` Hook，简化多事件类型订阅：

```js
import { useSSE } from './hooks/useSSE';

const { messages, status, connect, disconnect, clear } = useSSE(
  '/api/sse/logs',
  ['log'],           // 监听的事件类型列表
  { maxMessages: 100 }
);
// status: 'idle' | 'connecting' | 'connected' | 'error' | 'closed'
```

### 心跳保活

服务端每 15 秒发送一次 SSE 注释行，防止代理 / 负载均衡因空闲超时断开连接：

```
: heartbeat

```

## SSE vs WebSocket

| 特性 | SSE | WebSocket |
|------|-----|-----------|
| 方向 | 单向（服务端 → 客户端） | 双向 |
| 协议 | 标准 HTTP/1.1 | 独立的 WS 协议 |
| 自动重连 | 浏览器原生支持 | 需手动实现 |
| 适用场景 | 实时推送、日志、通知 | 聊天、协同编辑、游戏 |
| 服务端实现 | 保持 HTTP 响应流不关闭 | 需要 WebSocket 库 |

## API 参考

### `GET /api/sse/logs`

推送模拟服务日志，循环播放 20 条预设消息。

**事件类型：** `log`

```json
{
  "id": 1710655200000,
  "level": "INFO",
  "message": "Application started successfully",
  "timestamp": "2026-03-17T07:00:00.000Z",
  "service": "api-server"
}
```

### `GET /api/sse/stocks`

推送 5 支股票（AAPL / TSLA / GOOGL / MSFT / NVDA）实时价格变动，每次随机更新 1–3 支。

**事件类型：** `stock`

```json
{
  "symbol": "AAPL",
  "name": "Apple Inc.",
  "price": 190.32,
  "change": 1.07,
  "changePercent": 0.57,
  "direction": "up",
  "timestamp": "2026-03-17T07:00:00.500Z"
}
```

### `GET /api/sse/progress`

依次推送 10 个部署步骤，最后一步 `status` 为 `"done"`，连接自动关闭。

**事件类型：** `progress`

```json
{
  "step": 3,
  "total": 10,
  "label": "Compiling source files",
  "progress": 30,
  "status": "running",
  "timestamp": "2026-03-17T07:00:03.000Z"
}
```

### `GET /api/sse/notifications`

每 2.5 秒随机推送一条通知，类型为 `message` / `alert` / `success` / `info` 之一。

**事件类型：** `notification`

```json
{
  "id": "notif_1710655200000",
  "type": "alert",
  "title": "System Alert",
  "body": "CPU usage spiked to 92% on prod-server-01",
  "timestamp": "2026-03-17T07:00:02.500Z"
}
```

### `GET /api/health`

健康检查接口，返回服务状态。

```json
{ "status": "ok", "timestamp": "2026-03-17T07:00:00.000Z" }
```
