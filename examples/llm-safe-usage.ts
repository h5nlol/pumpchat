#!/usr/bin/env bun

/**
 * LLM Safe Usage Example
 * 
 * This example demonstrates how AI assistants should safely use
 * the pump.fun chat client with proper safety checks and monitoring.
 */

import {
  PumpChatClient,
  ConnectionState,
  ErrorCode,
  SafetyValidator,
  createSafeConfig,
  validateRoomIdSafety,
  type ProcessedMessage,
  type PumpChatError,
  type SafetyCheckResult
} from '../src/index.js';

class LLMSafeChatMonitor {
  private client: PumpChatClient;
  private safetyValidator: SafetyValidator;
  private isRunning = false;
  private messageCount = 0;
  private startTime = Date.now();

  constructor(roomId: string) {
    // Validate room ID first
    const roomValidation = validateRoomIdSafety(roomId);
    this.logSafetyCheck('Room ID Validation', roomValidation);

    // Create safe configuration
    const config = createSafeConfig(roomId, {
      enableDebugLogs: false, // Always false for LLM usage
      messageHistoryLimit: 20, // Reasonable limit
      autoReconnect: true,
      reconnectAttempts: 3, // Conservative
      reconnectDelay: 5000 // 5 second delay
    });

    // Validate configuration
    this.safetyValidator = SafetyValidator.getInstance();
    const configValidation = this.safetyValidator.validateConfig(config);
    this.logSafetyCheck('Configuration Validation', configValidation);

    if (!configValidation.isValid) {
      throw new Error('Configuration failed safety validation');
    }

    // Create client with safe config
    this.client = new PumpChatClient(config);
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Connection monitoring
    this.client.on('connection:state', (state: ConnectionState) => {
      console.log(`🔌 Connection state: ${state}`);
      
      if (state === ConnectionState.CONNECTED) {
        this.safetyValidator.recordConnection();
      }
    });

    // Error handling with safety tracking
    this.client.on('connection:error', (error: PumpChatError) => {
      console.error(`❌ Connection error [${error.code}]: ${error.message}`);
      this.safetyValidator.recordError();
      
      // Check if we should stop due to too many errors
      const usageCheck = this.safetyValidator.checkUsagePatterns();
      if (!usageCheck.isValid) {
        console.error('🚨 Safety violation detected - stopping client');
        this.stop();
      }
    });

    // Safe message monitoring (READ-ONLY)
    this.client.on('message:new', (message: ProcessedMessage) => {
      this.handleNewMessage(message);
    });

    // User activity monitoring
    this.client.on('user:joined', (user) => {
      console.log(`👋 User joined: ${user.username}`);
    });

    this.client.on('user:left', (user) => {
      console.log(`👋 User left: ${user.username}`);
    });

    // Moderation events
    this.client.on('moderation:messageDeleted', (event) => {
      console.log(`🗑️ Message deleted: ${event.messageId} (reason: ${event.reason})`);
    });

    this.client.on('moderation:userBanned', (event) => {
      console.log(`🚫 User banned: ${event.userAddress} (reason: ${event.reason})`);
    });
  }

  private handleNewMessage(message: ProcessedMessage): void {
    this.messageCount++;
    
    // Example: Safe message analysis (READ-ONLY)
    console.log(`💬 [${message.displayName}]: ${message.message}`);
    
    // Example: Sentiment analysis (safe)
    const sentiment = this.analyzeSentiment(message.message);
    if (sentiment < -0.8) {
      console.log(`📊 High negative sentiment detected: ${sentiment}`);
    }
    
    // Example: Spam detection (safe)
    if (this.isSpamPattern(message.message)) {
      console.log(`🚨 Potential spam pattern detected`);
    }

    // Safety check every 100 messages
    if (this.messageCount % 100 === 0) {
      this.performSafetyCheck();
    }
  }

  private analyzeSentiment(text: string): number {
    // Simple sentiment analysis (placeholder)
    const positiveWords = ['good', 'great', 'awesome', 'moon', 'pump'];
    const negativeWords = ['bad', 'terrible', 'dump', 'rug', 'scam'];
    
    let score = 0;
    const words = text.toLowerCase().split(/\s+/);
    
    for (const word of words) {
      if (positiveWords.includes(word)) score += 1;
      if (negativeWords.includes(word)) score -= 1;
    }
    
    return Math.max(-1, Math.min(1, score / words.length));
  }

  private isSpamPattern(text: string): boolean {
    // Simple spam detection
    const spamIndicators = [
      text.length > 500, // Very long messages
      /(.)\1{10,}/.test(text), // Repeated characters
      (text.match(/[A-Z]/g) || []).length / text.length > 0.7, // Mostly caps
      /telegram|discord|dm\s+me/i.test(text) // External links
    ];
    
    return spamIndicators.filter(Boolean).length >= 2;
  }

  private performSafetyCheck(): void {
    console.log('\n🔍 Performing safety check...');
    
    // Check usage patterns
    const usageCheck = this.safetyValidator.checkUsagePatterns();
    this.logSafetyCheck('Usage Patterns', usageCheck);
    
    // Check read-only compliance
    const complianceCheck = this.safetyValidator.validateReadOnlyCompliance();
    this.logSafetyCheck('Read-Only Compliance', complianceCheck);
    
    // Get current metrics
    const metrics = this.safetyValidator.getUsageMetrics();
    console.log(`📊 Usage metrics:`, {
      connectionsPerHour: metrics.connectionsPerHour,
      errorRate: (metrics.errorRate * 100).toFixed(1) + '%',
      messagesProcessed: this.messageCount,
      uptimeMinutes: Math.round((Date.now() - this.startTime) / 60000)
    });
    
    // Get recommendations
    const recommendations = this.safetyValidator.getSafetyRecommendations();
    if (recommendations.length > 0) {
      console.log('💡 Safety recommendations:');
      recommendations.forEach(rec => console.log(`  - ${rec}`));
    }
    
    console.log('✅ Safety check completed\n');
  }

  private logSafetyCheck(checkName: string, result: SafetyCheckResult): void {
    console.log(`\n🛡️ ${checkName}:`);
    console.log(`  Valid: ${result.isValid ? '✅' : '❌'}`);
    
    if (result.errors.length > 0) {
      console.log('  Errors:');
      result.errors.forEach(error => console.log(`    ❌ ${error}`));
    }
    
    if (result.warnings.length > 0) {
      console.log('  Warnings:');
      result.warnings.forEach(warning => console.log(`    ⚠️ ${warning}`));
    }
    
    if (result.recommendations.length > 0) {
      console.log('  Recommendations:');
      result.recommendations.forEach(rec => console.log(`    💡 ${rec}`));
    }
  }

  public async start(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ Client is already running');
      return;
    }

    console.log('🚀 Starting LLM Safe Chat Monitor...');
    console.log('📋 Safety Guidelines:');
    console.log('  ✅ READ-ONLY operation only');
    console.log('  ✅ No message sending capabilities');
    console.log('  ✅ Respects rate limits and safety checks');
    console.log('  ✅ Automatic safety monitoring enabled');
    
    try {
      await this.client.connect();
      this.isRunning = true;
      console.log('✅ Successfully connected and monitoring chat');
      
      // Perform initial safety check
      this.performSafetyCheck();
      
    } catch (error) {
      console.error('❌ Failed to start:', error);
      this.safetyValidator.recordError();
      throw error;
    }
  }

  public stop(): void {
    if (!this.isRunning) {
      console.log('⚠️ Client is not running');
      return;
    }

    console.log('🛑 Stopping LLM Safe Chat Monitor...');
    this.client.disconnect();
    this.isRunning = false;
    
    // Final safety report
    console.log('\n📊 Final Session Report:');
    console.log(`  Messages processed: ${this.messageCount}`);
    console.log(`  Session duration: ${Math.round((Date.now() - this.startTime) / 60000)} minutes`);
    console.log(`  Average messages/minute: ${(this.messageCount / ((Date.now() - this.startTime) / 60000)).toFixed(1)}`);
    
    const finalMetrics = this.safetyValidator.getUsageMetrics();
    console.log(`  Final error rate: ${(finalMetrics.errorRate * 100).toFixed(1)}%`);
    
    console.log('✅ Stopped safely');
  }

  public getStats() {
    return {
      messageCount: this.messageCount,
      isRunning: this.isRunning,
      connectionState: this.client.getConnectionState(),
      uptime: Date.now() - this.startTime
    };
  }
}

// Example usage
async function main() {
  const roomId = process.argv[2] || '5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump';
  
  console.log('🤖 LLM Safe Usage Example');
  console.log('==========================');
  console.log(`Room ID: ${roomId}`);
  
  const monitor = new LLMSafeChatMonitor(roomId);
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Received SIGINT, shutting down gracefully...');
    monitor.stop();
    process.exit(0);
  });
  
  try {
    await monitor.start();
    
    // Run for demonstration (in real usage, this would run indefinitely)
    console.log('\n⏰ Running for 2 minutes for demonstration...');
    setTimeout(() => {
      console.log('\n⏰ Demo time completed');
      monitor.stop();
    }, 120000); // 2 minutes
    
  } catch (error) {
    console.error('❌ Failed to start monitor:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { LLMSafeChatMonitor };
