// Core message types
export interface ChatMessage {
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
}

export interface ProcessedMessage extends ChatMessage {
  formattedTimestamp: string;
  isReply: boolean;
  displayName: string;
}

// Socket.IO protocol types
export interface SocketResponse {
  sid?: string;
  upgrades?: string[];
  pingInterval?: number;
  pingTimeout?: number;
  maxPayload?: number;
}

export interface AuthPayload {
  origin: string;
  timestamp: number;
  token: string | null;
}

export interface JoinRoomPayload {
  roomId: string;
  username: string;
}

export interface MessageHistoryPayload {
  roomId: string;
  before: string | null;
  limit: number;
}

// User and room events
export interface UserEvent {
  username: string;
  timestamp: string;
  userAddress?: string;
}

export interface SetCookieEvent {
  name: string;
  value: string;
  maxAge: number;
}

export interface RoomData {
  messages: ChatMessage[];
  authenticated: boolean;
  pinnedMessageId: string | null;
}

// Connection states
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  AUTHENTICATED = 'authenticated',
  JOINED = 'joined',
  ERROR = 'error'
}

// Client configuration
export interface PumpChatConfig {
  roomId: string;
  username?: string;
  autoReconnect?: boolean;
  reconnectAttempts?: number;
  reconnectDelay?: number;
  messageHistoryLimit?: number;
  enableUserEvents?: boolean;
  enableDebugLogs?: boolean;
}

// Error types
export interface PumpChatError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
}

export enum ErrorCode {
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  JOIN_ROOM_FAILED = 'JOIN_ROOM_FAILED',
  MESSAGE_SEND_FAILED = 'MESSAGE_SEND_FAILED',
  INVALID_ROOM_ID = 'INVALID_ROOM_ID',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT'
}

// Event types for the EventEmitter
export interface PumpChatEvents {
  // Connection events
  'connection:state': (state: ConnectionState) => void;
  'connection:connected': () => void;
  'connection:disconnected': (reason: string) => void;
  'connection:error': (error: PumpChatError) => void;
  'connection:reconnecting': (attempt: number) => void;
  'connection:reconnected': () => void;

  // Authentication events
  'auth:success': () => void;
  'auth:failed': (error: PumpChatError) => void;

  // Room events
  'room:joined': (roomId: string) => void;
  'room:data': (data: RoomData) => void;
  'room:cookie': (cookie: SetCookieEvent) => void;

  // Message events
  'message:new': (message: ProcessedMessage) => void;
  'message:history': (messages: ProcessedMessage[]) => void;
  'message:received': (messageId: string) => void;

  // User events
  'user:joined': (user: UserEvent) => void;
  'user:left': (user: UserEvent) => void;

  // Raw events (for debugging)
  'raw:message': (data: any) => void;
  'raw:sent': (data: any) => void;

  // Ping/Pong events
  'ping': () => void;
  'pong': () => void;
}

// Event listener types
export type EventListener<T extends keyof PumpChatEvents> = PumpChatEvents[T];

// Utility types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredConfig = Required<Pick<PumpChatConfig, 'roomId'>>;
export type FullConfig = RequiredConfig & Optional<PumpChatConfig, 'roomId'>;
