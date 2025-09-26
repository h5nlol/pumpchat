# Pump.Fun Chat Client Examples

This directory contains comprehensive examples demonstrating different use cases of the Pump.Fun Chat Client library.

## Examples Overview

### 1. Basic Usage (`basic-usage.ts`)
**Purpose**: Demonstrates the simplest way to connect and listen for messages.

**Features**:
- Minimal configuration
- Basic message listening
- Simple error handling

**Run**:
```bash
bun run examples/basic-usage.ts
```

### 2. Advanced Events (`advanced-events.ts`)
**Purpose**: Comprehensive demonstration of all available events and advanced features.

**Features**:
- All event types (connection, auth, room, messages, users)
- Connection state management
- Reconnection handling
- Raw event debugging
- Error handling with detailed logging

**Run**:
```bash
bun run examples/advanced-events.ts
```

### 3. Message Logger (`message-logger.ts`)
**Purpose**: Build a persistent message logging system that saves chat data to files.

**Features**:
- JSONL format logging
- Message metadata preservation
- User activity tracking
- Automatic log rotation
- Statistics reporting

**Run**:
```bash
bun run examples/message-logger.ts <roomId>
```

**Example**:
```bash
bun run examples/message-logger.ts 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump
```

### 4. Chat Analytics (`chat-analytics.ts`)
**Purpose**: Real-time chat analytics and user behavior tracking.

**Features**:
- Message frequency analysis
- User activity statistics
- Real-time metrics calculation
- Periodic reporting
- Top users ranking

**Run**:
```bash
bun run examples/chat-analytics.ts <roomId>
```

**Example**:
```bash
bun run examples/chat-analytics.ts 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump
```

### 5. LLM Safe Usage (`llm-safe-usage.ts`) 🤖
**Purpose**: Demonstrates safe, compliant usage specifically designed for AI assistants and LLMs.

**Features**:
- Automatic safety validation and monitoring
- Usage pattern tracking and compliance checks
- Read-only operation verification
- Error rate monitoring and circuit breaking
- Comprehensive safety guidelines implementation
- Graceful shutdown and resource management
- Built-in sentiment analysis and spam detection examples

**Run**:
```bash
bun run examples/llm-safe-usage.ts <roomId>
```

**Example**:
```bash
bun run examples/llm-safe-usage.ts 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump
```

**Key Safety Features**:
- ✅ **Read-only compliance** - No message sending capabilities
- ✅ **Rate limiting** - Automatic connection frequency monitoring
- ✅ **Error tracking** - Comprehensive error rate analysis
- ✅ **Safety validation** - Real-time safety check enforcement
- ✅ **Resource management** - Proper cleanup and shutdown procedures

**Perfect for AI assistants** - includes all necessary safety guardrails and monitoring.

## Common Patterns

### Event Handling
All examples demonstrate type-safe event handling:

```typescript
import { PumpChatClient, type ProcessedMessage } from '../src/index.js';

const client = new PumpChatClient({ roomId: 'your-room-id' });

// Type-safe event listeners
client.on('message:new', (message: ProcessedMessage) => {
  console.log(`@${message.displayName}: ${message.message}`);
});

client.on('connection:error', (error) => {
  console.error('Connection error:', error.message);
});
```

### Configuration Options
Examples show different configuration approaches:

```typescript
// Minimal config
const client = new PumpChatClient({
  roomId: 'your-room-id'
});

// Full config
const client = new PumpChatClient({
  roomId: 'your-room-id',
  username: 'MyBot',
  enableDebugLogs: true,
  enableUserEvents: true,
  autoReconnect: true,
  reconnectAttempts: 5,
  reconnectDelay: 3000,
  messageHistoryLimit: 50
});
```

### Error Handling
Robust error handling patterns:

```typescript
try {
  await client.connect();
} catch (error) {
  console.error('Failed to connect:', error);
  process.exit(1);
}

client.on('connection:error', (error) => {
  console.error(`Error [${error.code}]: ${error.message}`);
});
```

### Graceful Shutdown
All examples include proper cleanup:

```typescript
process.on('SIGINT', () => {
  console.log('Shutting down...');
  client.disconnect();
  process.exit(0);
});
```

## Building Your Own Application

### Step 1: Install Dependencies
```bash
bun install
```

### Step 2: Import the Library
```typescript
import { PumpChatClient, type ProcessedMessage } from './src/index.js';
```

### Step 3: Create and Configure Client
```typescript
const client = new PumpChatClient({
  roomId: 'your-room-id',
  username: 'your-username', // optional
  enableDebugLogs: true      // optional
});
```

### Step 4: Set Up Event Listeners
```typescript
client.on('message:new', (message) => {
  // Handle new messages
});

client.on('connection:error', (error) => {
  // Handle errors
});
```

### Step 5: Connect
```typescript
await client.connect();
```

## Tips and Best Practices

1. **Always handle errors**: Use both try/catch and error event listeners
2. **Enable debug logs during development**: Set `enableDebugLogs: true`
3. **Implement graceful shutdown**: Clean up resources on process exit
4. **Use TypeScript**: Take advantage of type safety for events and data
5. **Monitor connection state**: React to connection changes appropriately
6. **Handle reconnections**: Enable auto-reconnect for production applications

## Finding Room IDs

Room IDs can be extracted from pump.fun URLs:
- URL: `https://pump.fun/coin/5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump`
- Room ID: `5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump`

You can also use the utility function:
```typescript
import { extractRoomIdFromUrl } from './src/utils.js';

const roomId = extractRoomIdFromUrl('https://pump.fun/coin/5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');
```
