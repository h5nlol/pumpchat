#!/usr/bin/env bun

/**
 * Chat Analytics Example
 * 
 * This example demonstrates real-time chat analytics,
 * tracking message frequency, user activity, and generating insights.
 */

import { 
  PumpChatClient, 
  type ProcessedMessage, 
  type UserEvent,
  ConnectionState
} from '../src/index.js';

interface UserStats {
  username: string;
  messageCount: number;
  firstSeen: Date;
  lastSeen: Date;
  averageMessageLength: number;
  totalCharacters: number;
}

interface ChatAnalytics {
  totalMessages: number;
  uniqueUsers: number;
  messagesPerMinute: number;
  averageMessageLength: number;
  mostActiveUser: string;
  replyPercentage: number;
  sessionStart: Date;
  lastUpdate: Date;
}

class ChatAnalyticsTracker {
  private client: PumpChatClient;
  private userStats = new Map<string, UserStats>();
  private messageTimestamps: Date[] = [];
  private totalMessages = 0;
  private totalReplies = 0;
  private sessionStart = new Date();
  private analyticsInterval: NodeJS.Timeout | null = null;

  constructor(roomId: string) {
    this.client = new PumpChatClient({
      roomId,
      username: 'AnalyticsBot',
      enableDebugLogs: false,
      enableUserEvents: true,
      autoReconnect: true,
      messageHistoryLimit: 100
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.client.on('connection:state', (state) => {
      if (state === ConnectionState.JOINED) {
        console.log('📊 Analytics tracking started');
        this.startPeriodicReports();
      }
    });

    this.client.on('message:new', (message) => {
      this.processMessage(message);
    });

    this.client.on('message:history', (messages) => {
      console.log(`📜 Processing ${messages.length} historical messages for analytics...`);
      messages.forEach(message => this.processMessage(message, true));
      console.log('✅ Historical data processed');
    });

    this.client.on('user:joined', (user) => {
      this.trackUserActivity(user.username, 'joined');
    });

    this.client.on('user:left', (user) => {
      this.trackUserActivity(user.username, 'left');
    });
  }

  private processMessage(message: ProcessedMessage, isHistorical = false): void {
    const username = message.displayName;
    const messageLength = message.message.length;
    const timestamp = new Date(message.timestamp);

    // Update global stats
    this.totalMessages++;
    if (message.isReply) {
      this.totalReplies++;
    }

    if (!isHistorical) {
      this.messageTimestamps.push(new Date());
      // Keep only last hour of timestamps for rate calculation
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      this.messageTimestamps = this.messageTimestamps.filter(ts => ts > oneHourAgo);
    }

    // Update user stats
    if (!this.userStats.has(username)) {
      this.userStats.set(username, {
        username,
        messageCount: 0,
        firstSeen: timestamp,
        lastSeen: timestamp,
        averageMessageLength: 0,
        totalCharacters: 0
      });
    }

    const userStat = this.userStats.get(username)!;
    userStat.messageCount++;
    userStat.totalCharacters += messageLength;
    userStat.averageMessageLength = userStat.totalCharacters / userStat.messageCount;
    userStat.lastSeen = timestamp;

    if (!isHistorical) {
      console.log(`📝 Message from @${username} (${messageLength} chars) - Total: ${this.totalMessages}`);
    }
  }

  private trackUserActivity(username: string, activity: 'joined' | 'left'): void {
    console.log(`👤 User activity: @${username} ${activity}`);
  }

  private calculateAnalytics(): ChatAnalytics {
    const now = new Date();
    const sessionDurationMinutes = (now.getTime() - this.sessionStart.getTime()) / (1000 * 60);
    
    // Calculate messages per minute from recent activity
    const recentMessages = this.messageTimestamps.filter(ts => 
      ts > new Date(Date.now() - 10 * 60 * 1000) // Last 10 minutes
    );
    const messagesPerMinute = recentMessages.length / Math.min(10, sessionDurationMinutes);

    // Find most active user
    let mostActiveUser = 'None';
    let maxMessages = 0;
    this.userStats.forEach((stats, username) => {
      if (stats.messageCount > maxMessages) {
        maxMessages = stats.messageCount;
        mostActiveUser = username;
      }
    });

    // Calculate average message length
    const totalCharacters = Array.from(this.userStats.values())
      .reduce((sum, stats) => sum + stats.totalCharacters, 0);
    const averageMessageLength = this.totalMessages > 0 ? totalCharacters / this.totalMessages : 0;

    // Calculate reply percentage
    const replyPercentage = this.totalMessages > 0 ? (this.totalReplies / this.totalMessages) * 100 : 0;

    return {
      totalMessages: this.totalMessages,
      uniqueUsers: this.userStats.size,
      messagesPerMinute: Math.round(messagesPerMinute * 100) / 100,
      averageMessageLength: Math.round(averageMessageLength * 100) / 100,
      mostActiveUser,
      replyPercentage: Math.round(replyPercentage * 100) / 100,
      sessionStart: this.sessionStart,
      lastUpdate: now
    };
  }

  private printAnalytics(): void {
    const analytics = this.calculateAnalytics();
    const sessionDuration = Math.round((analytics.lastUpdate.getTime() - analytics.sessionStart.getTime()) / (1000 * 60));

    console.log('\n📊 === CHAT ANALYTICS REPORT ===');
    console.log(`🕐 Session Duration: ${sessionDuration} minutes`);
    console.log(`💬 Total Messages: ${analytics.totalMessages}`);
    console.log(`👥 Unique Users: ${analytics.uniqueUsers}`);
    console.log(`⚡ Messages/Minute: ${analytics.messagesPerMinute}`);
    console.log(`📏 Avg Message Length: ${analytics.averageMessageLength} chars`);
    console.log(`🏆 Most Active User: @${analytics.mostActiveUser}`);
    console.log(`↩️  Reply Percentage: ${analytics.replyPercentage}%`);
    
    // Top 5 most active users
    const topUsers = Array.from(this.userStats.values())
      .sort((a, b) => b.messageCount - a.messageCount)
      .slice(0, 5);

    if (topUsers.length > 0) {
      console.log('\n🏅 Top Active Users:');
      topUsers.forEach((user, index) => {
        console.log(`  ${index + 1}. @${user.username}: ${user.messageCount} messages (avg: ${Math.round(user.averageMessageLength)} chars)`);
      });
    }

    console.log('================================\n');
  }

  private printDetailedUserStats(): void {
    console.log('\n👥 === DETAILED USER STATISTICS ===');
    
    const sortedUsers = Array.from(this.userStats.values())
      .sort((a, b) => b.messageCount - a.messageCount);

    sortedUsers.forEach((user, index) => {
      const sessionTime = Math.round((user.lastSeen.getTime() - user.firstSeen.getTime()) / (1000 * 60));
      console.log(`${index + 1}. @${user.username}:`);
      console.log(`   Messages: ${user.messageCount}`);
      console.log(`   Avg Length: ${Math.round(user.averageMessageLength)} chars`);
      console.log(`   Session Time: ${sessionTime} minutes`);
      console.log(`   First Seen: ${user.firstSeen.toLocaleTimeString()}`);
      console.log(`   Last Seen: ${user.lastSeen.toLocaleTimeString()}`);
      console.log('');
    });
    
    console.log('===================================\n');
  }

  private startPeriodicReports(): void {
    // Print analytics every 2 minutes
    this.analyticsInterval = setInterval(() => {
      this.printAnalytics();
    }, 2 * 60 * 1000);

    // Print detailed stats every 10 minutes
    setInterval(() => {
      this.printDetailedUserStats();
    }, 10 * 60 * 1000);
  }

  public async start(): Promise<void> {
    try {
      console.log('🚀 Starting chat analytics tracker...');
      await this.client.connect();
      
      // Graceful shutdown
      process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down analytics tracker...');
        
        if (this.analyticsInterval) {
          clearInterval(this.analyticsInterval);
        }
        
        // Print final report
        console.log('\n📊 === FINAL ANALYTICS REPORT ===');
        this.printAnalytics();
        this.printDetailedUserStats();
        
        this.client.disconnect();
        process.exit(0);
      });
      
    } catch (error) {
      console.error('❌ Failed to start analytics tracker:', error);
      process.exit(1);
    }
  }

  public getAnalytics(): ChatAnalytics {
    return this.calculateAnalytics();
  }

  public getUserStats(): Map<string, UserStats> {
    return new Map(this.userStats);
  }
}

// CLI interface
async function main() {
  const roomId = process.argv[2];
  
  if (!roomId) {
    console.error('Usage: bun run examples/chat-analytics.ts <roomId>');
    console.error('Example: bun run examples/chat-analytics.ts 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');
    process.exit(1);
  }

  const tracker = new ChatAnalyticsTracker(roomId);
  await tracker.start();
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { ChatAnalyticsTracker };
