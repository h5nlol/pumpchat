// Main library exports
export { PumpChatClient } from './pump-chat-client';

// Type exports
export type {
  // Core types
  ChatMessage,
  ProcessedMessage,
  PumpChatConfig,
  PumpChatError,
  PumpChatEvents,
  EventListener,

  // Socket types
  SocketResponse,
  AuthPayload,
  JoinRoomPayload,
  MessageHistoryPayload,

  // Event types
  UserEvent,
  SetCookieEvent,
  RoomData,

  // Utility types
  Optional,
  RequiredConfig,
  FullConfig
} from './types';

// Enum exports
export {
  ConnectionState,
  ErrorCode
} from './types';

// Utility functions
export {
  createPumpChatClient,
  validateRoomId,
  extractRoomIdFromUrl,
  formatTimestamp,
  sanitizeUsername,
  truncateMessage,
  isValidSolanaAddress
} from './utils';

// Safety utilities for LLM integration
export {
  SafetyValidator,
  validateRoomIdSafety,
  createSafeConfig
} from './safety-validator';

export type {
  SafetyCheckResult,
  UsageMetrics
} from './safety-validator';

// Version
export const VERSION = '1.0.0';
