# LLM Integration Guide for Pump.Fun Chat Client

## 🤖 For AI Assistants and Language Models

This document provides comprehensive guidelines for AI assistants integrating with the Pump.Fun Chat Client library.

## ⚠️ CRITICAL SAFETY NOTICE

**THIS LIBRARY IS READ-ONLY ONLY**
- You can OBSERVE chat streams
- You CANNOT send messages
- You CANNOT interact with users directly
- You CANNOT modify chat content

## 🎯 Primary Objectives

### What You Should Use This For:
1. **Market Sentiment Analysis** - Monitor community discussions about tokens
2. **User Behavior Analytics** - Track patterns in user activity and engagement
3. **Content Moderation Research** - Analyze spam, toxic content, and moderation patterns
4. **Community Health Metrics** - Measure activity levels, user retention, engagement
5. **Research and Data Collection** - Gather public chat data for analysis
6. **Real-time Monitoring** - Track specific tokens or communities
7. **Automation and fun** - Trigger commands or functions based on user messages

### What You Should NOT Use This For:
1. ❌ Sending messages or participating in chat

## 🛡️ Safety Ruleset

### Rule 1: Read-Only Operation
```typescript
// ✅ CORRECT - Monitoring only
client.on('message:new', (message) => {
  analyzeMessage(message);
});

// ❌ WRONG - This library cannot send messages
// client.sendMessage() // This method doesn't exist
```

### Rule 2: Respect Rate Limits
```typescript
// ✅ CORRECT - Single connection per room
const client = new PumpChatClient({
  roomId: 'single-room-id',
  reconnectDelay: 3000 // Reasonable delay
});

// ❌ WRONG - Multiple rapid connections
// Don't create multiple clients for the same room
```

### Rule 3: Handle Errors Gracefully
```typescript
// ✅ CORRECT - Proper error handling
client.on('connection:error', (error) => {
  console.error(`Error: ${error.message}`);
  // Implement exponential backoff
  setTimeout(() => reconnect(), getBackoffDelay());
});

// ❌ WRONG - Ignoring errors or aggressive retries
// client.connect().catch(() => client.connect()) // Don't do this
```

### Rule 4: Data Privacy Compliance
```typescript
// ✅ CORRECT - Treat usernames as pseudonymous
const userStats = new Map();
userStats.set(message.username, { messageCount: 1 });

// ❌ WRONG - Don't attempt to identify real people
// Don't correlate usernames with real identities
```

## 🔄 Reconnection Guide

### Automatic Reconnection (Recommended)
```typescript
const client = new PumpChatClient({
  roomId: 'your-room-id',
  autoReconnect: true,
  reconnectAttempts: 5,
  reconnectDelay: 3000
});

// Monitor reconnection events
client.on('connection:reconnecting', (attempt) => {
  console.log(`Reconnection attempt ${attempt}/5`);
});

client.on('connection:reconnected', () => {
  console.log('Successfully reconnected');
});
```

### Manual Reconnection with Exponential Backoff
```typescript
class SafeReconnectionManager {
  private client: PumpChatClient;
  private reconnectAttempts = 0;
  private maxAttempts = 10;
  private baseDelay = 1000;
  private maxDelay = 30000;

  constructor(roomId: string) {
    this.client = new PumpChatClient({
      roomId,
      autoReconnect: false // We'll handle it manually
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    this.client.on('connection:disconnected', (reason) => {
      console.log(`Disconnected: ${reason}`);
      this.scheduleReconnection();
    });

    this.client.on('connection:error', (error) => {
      console.error(`Connection error: ${error.message}`);
      this.scheduleReconnection();
    });

    this.client.on('connection:connected', () => {
      this.reconnectAttempts = 0; // Reset on success
    });
  }

  private scheduleReconnection() {
    if (this.reconnectAttempts >= this.maxAttempts) {
      console.error('Max reconnection attempts reached. Stopping.');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(
      this.baseDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxDelay
    );

    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);

    setTimeout(async () => {
      try {
        await this.client.connect();
      } catch (error) {
        console.error('Reconnection failed:', error);
        // Will trigger another reconnection attempt
      }
    }, delay);
  }

  async start() {
    await this.client.connect();
  }

  stop() {
    this.client.disconnect();
  }
}
```

### Network Health Monitoring
```typescript
class NetworkHealthMonitor {
  private client: PumpChatClient;
  private lastMessageTime = Date.now();
  private healthCheckInterval: NodeJS.Timeout;

  constructor(client: PumpChatClient) {
    this.client = client;
    
    // Update last message time when we receive data
    client.on('message:new', () => {
      this.lastMessageTime = Date.now();
    });

    client.on('user:joined', () => {
      this.lastMessageTime = Date.now();
    });

    client.on('user:left', () => {
      this.lastMessageTime = Date.now();
    });

    // Check health every 30 seconds
    this.healthCheckInterval = setInterval(() => {
      this.checkHealth();
    }, 30000);
  }

  private checkHealth() {
    const timeSinceLastMessage = Date.now() - this.lastMessageTime;
    const isStale = timeSinceLastMessage > 300000; // 5 minutes

    if (isStale && this.client.isConnected()) {
      console.warn('Connection appears stale, forcing reconnection');
      this.client.disconnect();
      // Auto-reconnection will handle the rest
    }
  }

  destroy() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}
```

## 📊 Recommended Implementation Patterns

### 1. Sentiment Analysis Bot
```typescript
class SentimentAnalyzer {
  private client: PumpChatClient;
  private sentimentData: Array<{timestamp: Date, sentiment: number}> = [];

  constructor(roomId: string) {
    this.client = new PumpChatClient({ roomId });
    
    this.client.on('message:new', (message) => {
      const sentiment = this.analyzeSentiment(message.message);
      this.sentimentData.push({
        timestamp: new Date(message.timestamp),
        sentiment
      });
    });
  }

  private analyzeSentiment(text: string): number {
    // Implement your sentiment analysis logic
    // Return value between -1 (negative) and 1 (positive)
    return 0;
  }

  getAverageSentiment(timeWindow: number = 300000): number {
    const cutoff = Date.now() - timeWindow;
    const recentData = this.sentimentData.filter(
      d => d.timestamp.getTime() > cutoff
    );
    
    if (recentData.length === 0) return 0;
    
    return recentData.reduce((sum, d) => sum + d.sentiment, 0) / recentData.length;
  }
}
```

### 2. Activity Monitor
```typescript
class ActivityMonitor {
  private client: PumpChatClient;
  private metrics = {
    messagesPerMinute: 0,
    activeUsers: new Set<string>(),
    peakActivity: 0
  };

  constructor(roomId: string) {
    this.client = new PumpChatClient({ roomId });
    
    this.client.on('message:new', (message) => {
      this.metrics.activeUsers.add(message.username);
    });

    // Calculate metrics every minute
    setInterval(() => {
      this.calculateMetrics();
    }, 60000);
  }

  private calculateMetrics() {
    // Implementation for calculating activity metrics
    console.log(`Active users: ${this.metrics.activeUsers.size}`);
    this.metrics.activeUsers.clear(); // Reset for next minute
  }
}
```

## 🚨 Emergency Procedures

### Connection Failure Recovery
1. **Check network connectivity**
2. **Verify room ID is valid**
3. **Implement exponential backoff**
4. **Log errors for debugging**
5. **Alert monitoring systems if needed**

### Rate Limiting Response
1. **Immediately stop connection attempts**
2. **Wait for extended period (5+ minutes)**
3. **Reduce connection frequency**
4. **Review usage patterns**

### Data Integrity Issues
1. **Validate all incoming data**
2. **Handle malformed messages gracefully**
3. **Log anomalies for investigation**
4. **Continue operation with valid data**

## ✅ Best Practices Checklist

- [ ] Implemented proper error handling
- [ ] Using exponential backoff for reconnections
- [ ] Respecting rate limits (max 1-2 connections)
- [ ] Validating all incoming data
- [ ] Logging errors appropriately
- [ ] Not attempting to send messages
- [ ] Treating user data as pseudonymous
- [ ] Implementing graceful shutdown
- [ ] Monitoring connection health
- [ ] Following pump.fun terms of service

## 📞 Support

If you encounter issues:
1. Enable debug logging: `enableDebugLogs: true`
2. Check connection state: `client.getConnectionState()`
3. Monitor error events: `client.on('connection:error', ...)`
4. Verify room ID: `validateRoomId(roomId)`
5. Review network connectivity

Remember: This library is for observation and analysis only. 
