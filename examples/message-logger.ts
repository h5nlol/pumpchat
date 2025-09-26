#!/usr/bin/env bun

/**
 * Message Logger Example
 * 
 * This example demonstrates how to build a message logging system
 * that saves chat messages to a file with timestamps and metadata.
 */

import { writeFile, appendFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import {
  PumpChatClient,
  type ProcessedMessage,
  type UserEvent
} from '../src/index.js';

interface LogEntry {
  timestamp: string;
  type: 'message' | 'user_join' | 'user_leave' | 'system';
  roomId: string;
  username?: string;
  userAddress?: string;
  message?: string;
  messageId?: string;
  isReply?: boolean;
  replyToId?: string;
}

class MessageLogger {
  private client: PumpChatClient;
  private logDir: string;
  private logFile: string;
  private messageCount = 0;
  private userCount = new Set<string>();

  constructor(roomId: string, logDir = './logs') {
    this.logDir = logDir;
    this.logFile = join(logDir, `chat-${roomId}-${Date.now()}.jsonl`);
    
    this.client = new PumpChatClient({
      roomId,
      username: 'MessageLogger',
      enableDebugLogs: false,
      enableUserEvents: true,
      autoReconnect: true,
      reconnectAttempts: 5,
      messageHistoryLimit: 50
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Connection events
    this.client.on('connection:state', (state) => {
      this.logSystemEvent(`Connection state changed to: ${state}`);
    });

    this.client.on('connection:error', (error) => {
      this.logSystemEvent(`Connection error: ${error.message}`, error);
    });

    // Message events
    this.client.on('message:new', (message) => {
      this.logMessage(message);
      this.messageCount++;
      this.userCount.add(message.username || 'Anonymous');
      
      console.log(`📝 Logged message #${this.messageCount} from @${message.displayName}`);
    });

    this.client.on('message:history', (messages) => {
      console.log(`📜 Logging ${messages.length} historical messages...`);
      messages.forEach(message => {
        this.logMessage(message, true);
        this.messageCount++;
        this.userCount.add(message.username || 'Anonymous');
      });
      console.log(`✅ Logged ${messages.length} historical messages`);
    });

    // User events
    this.client.on('user:joined', (user) => {
      this.logUserEvent(user, 'user_join');
      console.log(`👋 Logged user join: ${user.username}`);
    });

    this.client.on('user:left', (user) => {
      this.logUserEvent(user, 'user_leave');
      console.log(`👋 Logged user leave: ${user.username}`);
    });
  }

  private async logMessage(message: ProcessedMessage, _isHistorical = false): Promise<void> {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'message',
      roomId: message.roomId,
      username: message.username,
      userAddress: message.userAddress,
      message: message.message,
      messageId: message.id,
      isReply: message.isReply,
      replyToId: message.replyToId
    };

    await this.writeLogEntry(logEntry);
  }

  private async logUserEvent(user: UserEvent, type: 'user_join' | 'user_leave'): Promise<void> {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      type,
      roomId: this.client.getConfig().roomId,
      username: user.username,
      userAddress: user.userAddress
    };

    await this.writeLogEntry(logEntry);
  }

  private async logSystemEvent(message: string, details?: any): Promise<void> {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'system',
      roomId: this.client.getConfig().roomId,
      message: details ? `${message} - ${JSON.stringify(details)}` : message
    };

    await this.writeLogEntry(logEntry);
  }

  private async writeLogEntry(entry: LogEntry): Promise<void> {
    try {
      const logLine = JSON.stringify(entry) + '\n';
      await appendFile(this.logFile, logLine, 'utf8');
    } catch (error) {
      console.error('Failed to write log entry:', error);
    }
  }

  private async ensureLogDirectory(): Promise<void> {
    if (!existsSync(this.logDir)) {
      await mkdir(this.logDir, { recursive: true });
      console.log(`📁 Created log directory: ${this.logDir}`);
    }
  }

  private async createLogFile(): Promise<void> {
    const metadata = {
      timestamp: new Date().toISOString(),
      roomId: this.client.getConfig().roomId,
      loggerVersion: '1.0.0',
      format: 'jsonl'
    };

    const headerLine = JSON.stringify({ ...metadata, type: 'log_start' }) + '\n';
    await writeFile(this.logFile, headerLine, 'utf8');
    console.log(`📄 Created log file: ${this.logFile}`);
  }

  public async start(): Promise<void> {
    try {
      await this.ensureLogDirectory();
      await this.createLogFile();
      
      console.log('🚀 Starting message logger...');
      await this.client.connect();
      
      console.log('✅ Message logger is running');
      console.log(`📁 Log file: ${this.logFile}`);
      
      // Print stats every 30 seconds
      const statsInterval = setInterval(() => {
        console.log(`📊 Stats - Messages: ${this.messageCount}, Unique users: ${this.userCount.size}`);
      }, 30000);

      // Graceful shutdown
      process.on('SIGINT', async () => {
        console.log('\n🛑 Shutting down message logger...');
        clearInterval(statsInterval);
        
        // Log shutdown event
        await this.logSystemEvent('Logger shutdown');
        
        this.client.disconnect();
        
        console.log(`📊 Final stats - Messages logged: ${this.messageCount}, Unique users: ${this.userCount.size}`);
        console.log(`📄 Log saved to: ${this.logFile}`);
        
        process.exit(0);
      });
      
    } catch (error) {
      console.error('❌ Failed to start message logger:', error);
      process.exit(1);
    }
  }

  public getStats() {
    return {
      messageCount: this.messageCount,
      uniqueUsers: this.userCount.size,
      logFile: this.logFile,
      isConnected: this.client.isConnected()
    };
  }
}

// CLI interface
async function main() {
  const roomId = process.argv[2];
  
  if (!roomId) {
    console.error('Usage: bun run examples/message-logger.ts <roomId>');
    console.error('Example: bun run examples/message-logger.ts 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');
    process.exit(1);
  }

  const logger = new MessageLogger(roomId);
  await logger.start();
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { MessageLogger };
