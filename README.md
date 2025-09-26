# Pump.Fun Chat Client

A comprehensive, type-safe TypeScript library for connecting to pump.fun WebSocket chat streams with full event handling and real-time analytics capabilities.

## 🚀 Features

### Core Features
- 🔌 **Real-time WebSocket connection** to pump.fun chat streams
- 💬 **Live message streaming** with full message metadata
- 📜 **Message history retrieval** with configurable limits
- 👥 **User activity tracking** (joins, leaves, activity)
- 🔄 **Automatic reconnection** with exponential backoff
- 🎯 **Type-safe event system** with comprehensive TypeScript support

### Advanced Features
- 📊 **Real-time analytics** and user behavior tracking
- 📝 **Message logging** with JSONL format support
- 🛡️ **Comprehensive error handling** with detailed error codes
- 🔧 **Configurable client options** for different use cases
- 🎨 **Beautiful CLI interface** with colors and emojis
- ⚡ **Built with Bun** for maximum performance

## 📦 Installation

Make sure you have [Bun](https://bun.sh) installed, then install dependencies:

```bash
bun install
```

## 🎯 Quick Start

### As a Library

```typescript
import { PumpChatClient, type ProcessedMessage } from './src/index.js';

// Create client
const client = new PumpChatClient({
  roomId: '5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump',
  username: 'MyBot',
  enableDebugLogs: true
});

// Listen for messages
client.on('message:new', (message: ProcessedMessage) => {
  console.log(`@${message.displayName}: ${message.message}`);
});

// Connect
await client.connect();
```

### As a CLI Tool

```bash
# Basic connection
bun run cli connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump

# With username and debug logging
bun run cli connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump --username mybot --debug

# Show help
bun run cli --help
```

## 📚 Examples

We provide comprehensive examples for different use cases:

### 🔰 Basic Usage
```bash
bun run example:basic
```
Simple connection and message listening.

### 🔧 Advanced Events
```bash
bun run example:advanced
```
Comprehensive event handling demonstration.

### 📝 Message Logger
```bash
bun run example:logger <roomId>
```
Persistent message logging to JSONL files.

### 📊 Chat Analytics
```bash
bun run example:analytics <roomId>
```
Real-time chat analytics and user behavior tracking.

See [examples/README.md](examples/README.md) for detailed documentation.

## 🎛️ Configuration

```typescript
interface PumpChatConfig {
  roomId: string;                    // Required: Room ID to connect to
  username?: string;                 // Optional: Username for chat
  autoReconnect?: boolean;           // Default: true
  reconnectAttempts?: number;        // Default: 5
  reconnectDelay?: number;           // Default: 3000ms
  messageHistoryLimit?: number;      // Default: 20
  enableUserEvents?: boolean;        // Default: true
  enableDebugLogs?: boolean;         // Default: false
}
```

## 🎪 Event System

The library provides a comprehensive, type-safe event system:

### Connection Events
```typescript
client.on('connection:state', (state: ConnectionState) => {});
client.on('connection:connected', () => {});
client.on('connection:disconnected', (reason: string) => {});
client.on('connection:error', (error: PumpChatError) => {});
client.on('connection:reconnecting', (attempt: number) => {});
client.on('connection:reconnected', () => {});
```

### Message Events
```typescript
client.on('message:new', (message: ProcessedMessage) => {});
client.on('message:history', (messages: ProcessedMessage[]) => {});
client.on('message:received', (messageId: string) => {});
```

### User Events
```typescript
client.on('user:joined', (user: UserEvent) => {});
client.on('user:left', (user: UserEvent) => {});
```

### Room Events
```typescript
client.on('room:joined', (roomId: string) => {});
client.on('room:data', (data: RoomData) => {});
client.on('room:cookie', (cookie: SetCookieEvent) => {});
```

## 🔧 API Reference

### PumpChatClient

#### Methods
- `connect(): Promise<void>` - Connect to the chat room
- `disconnect(): void` - Disconnect from the chat room
- `isConnected(): boolean` - Check connection status
- `getConnectionState(): ConnectionState` - Get current connection state
- `getConfig(): Readonly<FullConfig>` - Get client configuration
- `requestMessageHistory(limit?, before?): Promise<void>` - Request message history

#### Events
See the event system section above for all available events.

### Utility Functions

```typescript
import {
  createPumpChatClient,
  validateRoomId,
  extractRoomIdFromUrl,
  formatTimestamp,
  sanitizeUsername,
  truncateMessage,
  isValidSolanaAddress
} from './src/index.js';

// Factory function
const client = createPumpChatClient({ roomId: 'your-room-id' });

// Validation
const isValid = validateRoomId('5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');
const isSolanaAddress = isValidSolanaAddress('5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');

// Extract from URL
const roomId = extractRoomIdFromUrl('https://pump.fun/coin/5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');

// Text utilities
const formattedTime = formatTimestamp('2025-09-21T19:33:36.318Z');
const cleanUsername = sanitizeUsername('user<script>alert("xss")</script>');
const shortMessage = truncateMessage('This is a very long message...', 50);
```

## 🏗️ Building

### Build Library
```bash
bun run build
```

### Build CLI
```bash
bun run build:cli
```

## 🔍 Finding Room IDs

Room IDs can be found in pump.fun URLs:

**URL Format**: `https://pump.fun/coin/{ROOM_ID}`

**Examples**:
- URL: `https://pump.fun/coin/5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump`
- Room ID: `5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump`

You can also use the utility function:
```typescript
import { extractRoomIdFromUrl } from './src/utils.js';
const roomId = extractRoomIdFromUrl(url);
```

## 📊 Message Format

### Live Messages
```
[LIVE] 2:10:32 AM @username: message content
[LIVE] 2:10:33 AM @trader123 (replying to: "previous message..."): reply content
```

### Historical Messages
```
[HISTORY] 10:55:10 PM @yori888: dev is doing everything right, dont listen to bullshit fud
```

### Message Data Structure
```typescript
interface ProcessedMessage {
  id: string;
  roomId: string;
  username: string;
  userAddress: string;
  message: string;
  profile_image: string;
  timestamp: string;
  messageType: 'REGULAR' | 'SYSTEM';
  replyToId?: string;
  replyPreview?: string;
  formattedTimestamp: string;  // Added by library
  isReply: boolean;           // Added by library
  displayName: string;        // Added by library
}
```

## 🛡️ Error Handling

The library provides comprehensive error handling with specific error codes:

```typescript
enum ErrorCode {
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  JOIN_ROOM_FAILED = 'JOIN_ROOM_FAILED',
  MESSAGE_SEND_FAILED = 'MESSAGE_SEND_FAILED',
  INVALID_ROOM_ID = 'INVALID_ROOM_ID',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT'
}

interface PumpChatError {
  code: ErrorCode;
  message: string;
  details?: any;
  timestamp: string;
}
```

### Error Handling Example
```typescript
client.on('connection:error', (error: PumpChatError) => {
  console.error(`Error [${error.code}]: ${error.message}`);

  switch (error.code) {
    case ErrorCode.CONNECTION_FAILED:
      // Handle connection failure
      break;
    case ErrorCode.INVALID_ROOM_ID:
      // Handle invalid room ID
      break;
    // ... handle other error types
  }
});
```

## 🔄 Connection States

```typescript
enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  AUTHENTICATED = 'authenticated',
  JOINED = 'joined',
  ERROR = 'error'
}
```

Monitor connection state changes:
```typescript
client.on('connection:state', (state: ConnectionState) => {
  console.log(`Connection state: ${state}`);
});
```

## 🧪 Development

### Project Structure
```
src/
├── index.ts              # Main library exports
├── pump-chat-client.ts   # Core client implementation
├── types.ts              # TypeScript type definitions
├── utils.ts              # Utility functions
└── cli.ts                # CLI implementation

examples/
├── basic-usage.ts        # Simple usage example
├── advanced-events.ts    # Comprehensive event handling
├── message-logger.ts     # Message logging system
├── chat-analytics.ts     # Real-time analytics
└── README.md             # Examples documentation
```

### Protocol Details

The library implements the Socket.IO protocol used by pump.fun:

1. **Connection**: Connects to `wss://livechat.pump.fun`
2. **Authentication**: Sends origin and timestamp for auth
3. **Room Joining**: Joins specified room with optional username
4. **Message Streaming**: Receives real-time messages and events
5. **Heartbeat**: Handles ping/pong for connection keepalive
6. **Reconnection**: Automatic reconnection with exponential backoff

### Raw Protocol Example
```
// Connection
0{"sid":"61uIM2u-Yz21OaOjADhR","upgrades":[],"pingInterval":25000,"pingTimeout":300000,"maxPayload":1000000}

// Authentication
40{"origin":"https://pump.fun","timestamp":1758408907679,"token":null}

// Join Room
420["joinRoom",{"roomId":"5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump","username":""}]

// New Message
42["newMessage",{"id":"c2c92506-12e0-4c72-88bf-0ba93275d3d9","roomId":"...","username":"hilhvgul",...}]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤖 LLM Integration Guide

### Overview for AI Assistants

This library provides **read-only access** to pump.fun chat streams for monitoring, analytics, and data collection purposes. It is designed for AI assistants to safely observe and analyze real-time cryptocurrency community discussions.

### What This Library Does

- **Connects** to pump.fun WebSocket chat streams
- **Monitors** real-time messages, user activity, and room events
- **Provides** structured data with full TypeScript type safety
- **Tracks** user behavior, message patterns, and community sentiment
- **Logs** chat data for analysis and reporting
- **Handles** connection management with automatic reconnection

### What This Library Does NOT Do

- ❌ **Send messages** to chat rooms
- ❌ **Interact** with users in any way
- ❌ **Modify** or influence chat content
- ❌ **Access** private user data beyond public chat
- ❌ **Perform** any trading or financial operations
- ❌ **Store** sensitive user information

### Safety Guidelines for LLMs

#### 🛡️ Core Safety Rules

1. **READ-ONLY OPERATION**
   - This library is for monitoring only
   - Never attempt to send messages or interact with users
   - Respect the observational nature of the tool

2. **DATA PRIVACY**
   - All chat data is public information already visible to all users
   - Do not attempt to correlate usernames with real identities
   - Handle user addresses as pseudonymous identifiers only

3. **RATE LIMITING**
   - Use reasonable connection limits (max 1-2 concurrent connections)
   - Implement proper delays between reconnection attempts
   - Respect pump.fun's infrastructure

4. **ERROR HANDLING**
   - Always implement comprehensive error handling
   - Use the built-in reconnection mechanisms
   - Log errors appropriately without exposing sensitive data

#### 🔄 Reconnection Best Practices

```typescript
const client = new PumpChatClient({
  roomId: 'your-room-id',
  autoReconnect: true,           // Enable automatic reconnection
  reconnectAttempts: 5,          // Limit reconnection attempts
  reconnectDelay: 3000,          // 3 second delay between attempts
  enableDebugLogs: false         // Disable in production
});

// Monitor connection state
client.on('connection:state', (state) => {
  console.log(`Connection state: ${state}`);
});

// Handle connection errors gracefully
client.on('connection:error', (error) => {
  console.error(`Connection error [${error.code}]: ${error.message}`);

  // Implement exponential backoff for manual reconnection
  if (error.code === ErrorCode.CONNECTION_FAILED) {
    setTimeout(() => {
      if (!client.isConnected()) {
        client.connect().catch(console.error);
      }
    }, 10000); // Wait 10 seconds before manual retry
  }
});

// Handle disconnections
client.on('connection:disconnected', (reason) => {
  console.log(`Disconnected: ${reason}`);
  // The library will auto-reconnect if enabled
});
```

### Recommended Usage Patterns

#### 1. **Message Monitoring**
```typescript
client.on('message:new', (message) => {
  // Analyze message content, sentiment, patterns
  console.log(`User ${message.displayName}: ${message.message}`);

  // Example: Track message frequency
  messageCount++;

  // Example: Detect spam patterns
  if (isSpamPattern(message.message)) {
    console.log('Potential spam detected');
  }
});
```

#### 2. **User Activity Tracking**
```typescript
const userActivity = new Map();

client.on('user:joined', (user) => {
  userActivity.set(user.username, { joinTime: new Date(), messageCount: 0 });
});

client.on('user:left', (user) => {
  const activity = userActivity.get(user.username);
  if (activity) {
    const sessionDuration = Date.now() - activity.joinTime.getTime();
    console.log(`User ${user.username} session: ${sessionDuration}ms, ${activity.messageCount} messages`);
  }
});
```

#### 3. **Data Collection with Logging**
```typescript
import { MessageLogger } from './examples/message-logger.ts';

const logger = new MessageLogger('your-room-id');
await logger.start();

// Logs are automatically saved to JSONL files
// Perfect for later analysis and ML training
```

#### 4. **Real-time Analytics**
```typescript
import { ChatAnalyticsTracker } from './examples/chat-analytics.ts';

const analytics = new ChatAnalyticsTracker('your-room-id');
await analytics.start();

// Get real-time metrics
setInterval(() => {
  const stats = analytics.getAnalytics();
  console.log(`Messages/min: ${stats.messagesPerMinute}, Users: ${stats.uniqueUsers}`);
}, 60000);
```

### Error Recovery Procedures

#### Connection Loss Recovery
```typescript
let reconnectAttempts = 0;
const maxReconnectAttempts = 10;

client.on('connection:disconnected', async (reason) => {
  console.log(`Disconnected: ${reason}`);

  if (reconnectAttempts < maxReconnectAttempts) {
    reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000); // Exponential backoff, max 30s

    console.log(`Attempting reconnection ${reconnectAttempts}/${maxReconnectAttempts} in ${delay}ms`);

    setTimeout(async () => {
      try {
        await client.connect();
        reconnectAttempts = 0; // Reset on successful connection
      } catch (error) {
        console.error('Reconnection failed:', error);
      }
    }, delay);
  } else {
    console.error('Max reconnection attempts reached. Manual intervention required.');
  }
});
```

#### Network Error Handling
```typescript
client.on('connection:error', (error) => {
  switch (error.code) {
    case ErrorCode.NETWORK_ERROR:
      console.log('Network error - will retry automatically');
      break;
    case ErrorCode.TIMEOUT:
      console.log('Connection timeout - checking network connectivity');
      break;
    case ErrorCode.AUTHENTICATION_FAILED:
      console.error('Authentication failed - check configuration');
      break;
    default:
      console.error('Unknown error:', error);
  }
});
```

### Production Deployment Guidelines

1. **Environment Configuration**
   ```typescript
   const client = new PumpChatClient({
     roomId: process.env.PUMP_ROOM_ID,
     enableDebugLogs: process.env.NODE_ENV === 'development',
     autoReconnect: true,
     reconnectAttempts: parseInt(process.env.RECONNECT_ATTEMPTS || '5'),
     reconnectDelay: parseInt(process.env.RECONNECT_DELAY || '3000')
   });
   ```

2. **Monitoring and Alerting**
   ```typescript
   // Set up health checks
   setInterval(() => {
     if (!client.isConnected()) {
       // Send alert to monitoring system
       console.error('ALERT: Chat client disconnected');
     }
   }, 30000);
   ```

3. **Graceful Shutdown**
   ```typescript
   process.on('SIGTERM', () => {
     console.log('Shutting down gracefully...');
     client.disconnect();
     process.exit(0);
   });
   ```

### Compliance and Ethics

- **Respect** pump.fun's terms of service
- **Monitor** public data only - no private information access
- **Implement** reasonable rate limiting
- **Use** data responsibly for analysis and research
- **Do not** attempt to manipulate or influence chat content
- **Maintain** user privacy and anonymity

### Support and Troubleshooting

If you encounter issues:

1. **Check connection state**: `client.getConnectionState()`
2. **Enable debug logs**: `enableDebugLogs: true`
3. **Monitor error events**: Listen to `connection:error`
4. **Verify room ID**: Use `validateRoomId()` function
5. **Check network connectivity**: Ensure WebSocket access is available

## 🙏 Acknowledgments

- Built with [Bun](https://bun.sh) for maximum performance
- Uses [Socket.IO](https://socket.io/) for WebSocket communication
- Inspired by the pump.fun community and ecosystem
