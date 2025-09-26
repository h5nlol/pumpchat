/**
 * Safety Validator for LLM Integration
 * 
 * This module provides safety checks and validation utilities
 * to ensure LLMs use the library safely and responsibly.
 */

import type { PumpChatConfig } from './types';

export interface SafetyCheckResult {
  isValid: boolean;
  warnings: string[];
  errors: string[];
  recommendations: string[];
}

export interface UsageMetrics {
  connectionsPerHour: number;
  reconnectionAttempts: number;
  errorRate: number;
  lastConnectionTime: Date;
}

export class SafetyValidator {
  private static instance: SafetyValidator;
  private usageMetrics: UsageMetrics = {
    connectionsPerHour: 0,
    reconnectionAttempts: 0,
    errorRate: 0,
    lastConnectionTime: new Date()
  };

  private connectionHistory: Date[] = [];
  private errorHistory: Date[] = [];

  private constructor() {}

  public static getInstance(): SafetyValidator {
    if (!SafetyValidator.instance) {
      SafetyValidator.instance = new SafetyValidator();
    }
    return SafetyValidator.instance;
  }

  /**
   * Validates configuration for safety compliance
   */
  public validateConfig(config: PumpChatConfig): SafetyCheckResult {
    const result: SafetyCheckResult = {
      isValid: true,
      warnings: [],
      errors: [],
      recommendations: []
    };

    // Check room ID
    if (!config.roomId || typeof config.roomId !== 'string') {
      result.errors.push('Room ID is required and must be a string');
      result.isValid = false;
    }

    // Check reconnection settings
    if (config.reconnectAttempts && config.reconnectAttempts > 10) {
      result.warnings.push('High reconnection attempts may cause rate limiting');
      result.recommendations.push('Consider reducing reconnectAttempts to 5 or less');
    }

    if (config.reconnectDelay && config.reconnectDelay < 1000) {
      result.warnings.push('Very short reconnection delay may cause rate limiting');
      result.recommendations.push('Use reconnectDelay of at least 3000ms');
    }

    // Check message history limit
    if (config.messageHistoryLimit && config.messageHistoryLimit > 100) {
      result.warnings.push('Large message history requests may impact performance');
      result.recommendations.push('Consider limiting messageHistoryLimit to 50 or less');
    }

    // Recommend safe defaults
    if (!config.autoReconnect) {
      result.recommendations.push('Enable autoReconnect for better reliability');
    }

    if (config.enableDebugLogs === undefined) {
      result.recommendations.push('Set enableDebugLogs explicitly (false for production)');
    }

    return result;
  }

  /**
   * Checks current usage patterns for safety compliance
   */
  public checkUsagePatterns(): SafetyCheckResult {
    const result: SafetyCheckResult = {
      isValid: true,
      warnings: [],
      errors: [],
      recommendations: []
    };

    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);

    // Clean old entries
    this.connectionHistory = this.connectionHistory.filter(date => date.getTime() > oneHourAgo);
    this.errorHistory = this.errorHistory.filter(date => date.getTime() > oneHourAgo);

    // Check connection frequency
    const connectionsLastHour = this.connectionHistory.length;
    if (connectionsLastHour > 10) {
      result.errors.push('Too many connections per hour (>10)');
      result.isValid = false;
      result.recommendations.push('Implement exponential backoff and reduce connection frequency');
    } else if (connectionsLastHour > 5) {
      result.warnings.push('High connection frequency detected');
      result.recommendations.push('Consider implementing connection pooling or longer delays');
    }

    // Check error rate
    const errorsLastHour = this.errorHistory.length;
    const errorRate = connectionsLastHour > 0 ? errorsLastHour / connectionsLastHour : 0;
    
    if (errorRate > 0.5) {
      result.errors.push('High error rate (>50%)');
      result.isValid = false;
      result.recommendations.push('Review error handling and connection logic');
    } else if (errorRate > 0.2) {
      result.warnings.push('Elevated error rate detected');
      result.recommendations.push('Monitor connection stability and implement better error handling');
    }

    return result;
  }

  /**
   * Records a connection attempt
   */
  public recordConnection(): void {
    this.connectionHistory.push(new Date());
    this.usageMetrics.lastConnectionTime = new Date();
  }

  /**
   * Records an error occurrence
   */
  public recordError(): void {
    this.errorHistory.push(new Date());
  }

  /**
   * Gets current usage metrics
   */
  public getUsageMetrics(): UsageMetrics {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);

    return {
      connectionsPerHour: this.connectionHistory.filter(date => date.getTime() > oneHourAgo).length,
      reconnectionAttempts: this.usageMetrics.reconnectionAttempts,
      errorRate: this.calculateErrorRate(),
      lastConnectionTime: this.usageMetrics.lastConnectionTime
    };
  }

  /**
   * Validates that the usage is read-only compliant
   */
  public validateReadOnlyCompliance(): SafetyCheckResult {
    const result: SafetyCheckResult = {
      isValid: true,
      warnings: [],
      errors: [],
      recommendations: []
    };

    // This is a compile-time check - the library doesn't have send methods
    result.recommendations.push('Ensure you are only using event listeners, not attempting to send messages');
    result.recommendations.push('Remember: This library is read-only - you cannot interact with chat');

    return result;
  }

  /**
   * Provides safety recommendations based on current usage
   */
  public getSafetyRecommendations(): string[] {
    const recommendations: string[] = [];
    const metrics = this.getUsageMetrics();

    if (metrics.connectionsPerHour > 3) {
      recommendations.push('Consider implementing connection pooling to reduce connection frequency');
    }

    if (metrics.errorRate > 0.1) {
      recommendations.push('Implement better error handling and exponential backoff');
    }

    recommendations.push('Always use autoReconnect with reasonable delays (3000ms+)');
    recommendations.push('Implement proper graceful shutdown handling');
    recommendations.push('Monitor connection health and implement circuit breakers');
    recommendations.push('Respect rate limits and implement exponential backoff');
    recommendations.push('Use debug logging only in development environments');

    return recommendations;
  }

  private calculateErrorRate(): number {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);
    
    const recentConnections = this.connectionHistory.filter(date => date.getTime() > oneHourAgo).length;
    const recentErrors = this.errorHistory.filter(date => date.getTime() > oneHourAgo).length;
    
    return recentConnections > 0 ? recentErrors / recentConnections : 0;
  }

  /**
   * Resets usage metrics (useful for testing)
   */
  public resetMetrics(): void {
    this.connectionHistory = [];
    this.errorHistory = [];
    this.usageMetrics = {
      connectionsPerHour: 0,
      reconnectionAttempts: 0,
      errorRate: 0,
      lastConnectionTime: new Date()
    };
  }
}

/**
 * Utility function to validate room ID format
 */
export function validateRoomIdSafety(roomId: string): SafetyCheckResult {
  const result: SafetyCheckResult = {
    isValid: true,
    warnings: [],
    errors: [],
    recommendations: []
  };

  if (!roomId || typeof roomId !== 'string') {
    result.errors.push('Room ID must be a non-empty string');
    result.isValid = false;
    return result;
  }

  const trimmed = roomId.trim();
  
  if (trimmed.length < 40 || trimmed.length > 50) {
    result.warnings.push('Room ID length is unusual for pump.fun format');
  }

  if (!/^[A-Za-z0-9]+$/.test(trimmed)) {
    result.warnings.push('Room ID contains non-alphanumeric characters');
  }

  if (!trimmed.endsWith('pump')) {
    result.warnings.push('Room ID does not end with "pump" (unusual for pump.fun)');
  }

  return result;
}

/**
 * Creates a safety-compliant configuration
 */
export function createSafeConfig(roomId: string, options: Partial<PumpChatConfig> = {}): PumpChatConfig {
  return {
    roomId,
    username: options.username || '',
    autoReconnect: options.autoReconnect ?? true,
    reconnectAttempts: Math.min(options.reconnectAttempts ?? 5, 5), // Cap at 5
    reconnectDelay: Math.max(options.reconnectDelay ?? 3000, 3000), // Min 3 seconds
    messageHistoryLimit: Math.min(options.messageHistoryLimit ?? 20, 50), // Cap at 50
    enableUserEvents: options.enableUserEvents ?? true,
    enableDebugLogs: options.enableDebugLogs ?? false
  };
}
