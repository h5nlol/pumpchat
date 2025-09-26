#!/usr/bin/env bun

/**
 * Basic Usage Example
 * 
 * This example shows the simplest way to connect to a pump.fun chat
 * and listen for messages.
 */

import { PumpChatClient, type ProcessedMessage } from '../src/index.js';

async function basicExample() {
  // Create a client with minimal configuration
  const client = new PumpChatClient({
    roomId: '5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump',
    username: 'BasicBot',
    enableDebugLogs: true
  });

  // Listen for new messages
  client.on('message:new', (message: ProcessedMessage) => {
    console.log(`[${message.formattedTimestamp}] @${message.displayName}: ${message.message}`);
  });

  // Listen for connection events
  client.on('connection:connected', () => {
    console.log('✅ Connected to pump.fun chat!');
  });

  client.on('connection:error', (error) => {
    console.error('❌ Connection error:', error.message);
  });

  // Connect to the chat
  try {
    await client.connect();
    console.log('🎉 Successfully joined the chat room!');
    
    // Keep the process alive
    process.on('SIGINT', () => {
      console.log('\n👋 Disconnecting...');
      client.disconnect();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Failed to connect:', error);
    process.exit(1);
  }
}

// Run the example
basicExample().catch(console.error);
