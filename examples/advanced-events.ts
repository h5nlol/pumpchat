#!/usr/bin/env bun

/**
 * Advanced Events Example
 * 
 * This example demonstrates comprehensive event handling,
 * including connection management, user events, and error handling.
 */

import { 
  PumpChatClient, 
  ConnectionState,
  type ProcessedMessage, 
  type UserEvent,
  type PumpChatError,
  type RoomData,
  type SetCookieEvent
} from '../src/index.js';

async function advancedEventsExample() {
  const client = new PumpChatClient({
    roomId: '5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump',
    username: 'AdvancedBot',
    enableDebugLogs: true,
    enableUserEvents: true,
    autoReconnect: true,
    reconnectAttempts: 10,
    reconnectDelay: 2000
  });

  // Connection state management
  client.on('connection:state', (state: ConnectionState) => {
    console.log(`🔄 Connection state: ${state}`);
    
    switch (state) {
      case ConnectionState.CONNECTING:
        console.log('🔌 Establishing connection...');
        break;
      case ConnectionState.CONNECTED:
        console.log('✅ WebSocket connected');
        break;
      case ConnectionState.AUTHENTICATED:
        console.log('🔐 Authentication successful');
        break;
      case ConnectionState.JOINED:
        console.log('🏠 Joined chat room');
        break;
      case ConnectionState.ERROR:
        console.log('❌ Connection error state');
        break;
      case ConnectionState.DISCONNECTED:
        console.log('🔌 Disconnected');
        break;
    }
  });

  // Detailed connection events
  client.on('connection:connected', () => {
    console.log('🎉 Successfully connected to pump.fun!');
  });

  client.on('connection:disconnected', (reason: string) => {
    console.log(`👋 Disconnected: ${reason}`);
  });

  client.on('connection:error', (error: PumpChatError) => {
    console.error(`❌ Connection error [${error.code}]: ${error.message}`);
    if (error.details) {
      console.error('Error details:', error.details);
    }
  });

  client.on('connection:reconnecting', (attempt: number) => {
    console.log(`🔄 Reconnection attempt ${attempt}...`);
  });

  client.on('connection:reconnected', () => {
    console.log('✅ Successfully reconnected!');
  });

  // Authentication events
  client.on('auth:success', () => {
    console.log('🔐 Authentication successful');
  });

  client.on('auth:failed', (error: PumpChatError) => {
    console.error(`🔐❌ Authentication failed: ${error.message}`);
  });

  // Room events
  client.on('room:joined', (roomId: string) => {
    console.log(`🏠 Joined room: ${roomId}`);
  });

  client.on('room:data', (data: RoomData) => {
    console.log(`📊 Room data - Messages: ${data.messages.length}, Authenticated: ${data.authenticated}`);
    if (data.pinnedMessageId) {
      console.log(`📌 Pinned message: ${data.pinnedMessageId}`);
    }
  });

  client.on('room:cookie', (cookie: SetCookieEvent) => {
    console.log(`🍪 Cookie set: ${cookie.name} = ${cookie.value} (expires in ${cookie.maxAge}s)`);
  });

  // Message events
  client.on('message:new', (message: ProcessedMessage) => {
    const replyInfo = message.isReply ? ` (reply to: "${message.replyPreview}")` : '';
    console.log(`💬 [${message.formattedTimestamp}] @${message.displayName}: ${message.message}${replyInfo}`);
  });

  client.on('message:history', (messages: ProcessedMessage[]) => {
    console.log(`📜 Received ${messages.length} historical messages`);
    messages.forEach((msg, index) => {
      console.log(`  ${index + 1}. [${msg.formattedTimestamp}] @${msg.displayName}: ${msg.message.substring(0, 50)}...`);
    });
  });

  client.on('message:received', (messageId: string) => {
    console.log(`✅ Message acknowledged: ${messageId}`);
  });

  // User events
  client.on('user:joined', (user: UserEvent) => {
    const userInfo = user.userAddress ? ` (${user.userAddress.substring(0, 8)}...)` : '';
    console.log(`👋 User joined: ${user.username}${userInfo}`);
  });

  client.on('user:left', (user: UserEvent) => {
    const userInfo = user.userAddress ? ` (${user.userAddress.substring(0, 8)}...)` : '';
    console.log(`👋 User left: ${user.username}${userInfo}`);
  });

  // Ping/Pong events
  client.on('ping', () => {
    console.log('🏓 Ping received');
  });

  client.on('pong', () => {
    console.log('🏓 Pong sent');
  });

  // Raw events for debugging
  client.on('raw:message', (data: any) => {
    console.log('🔍 Raw message:', JSON.stringify(data, null, 2));
  });

  client.on('raw:sent', (data: any) => {
    console.log('📤 Raw sent:', JSON.stringify(data, null, 2));
  });

  // Connect to the chat
  try {
    console.log('🚀 Starting advanced events example...');
    await client.connect();
    
    // Request additional message history after 2 seconds
    setTimeout(async () => {
      try {
        console.log('📜 Requesting additional message history...');
        await client.requestMessageHistory(10);
      } catch (error) {
        console.error('Failed to request message history:', error);
      }
    }, 2000);
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down gracefully...');
      client.disconnect();
      process.exit(0);
    });
    
    // Keep alive
    console.log('✨ Advanced events example is running. Press Ctrl+C to exit.');
    
  } catch (error) {
    console.error('❌ Failed to start:', error);
    process.exit(1);
  }
}

// Run the example
advancedEventsExample().catch(console.error);
