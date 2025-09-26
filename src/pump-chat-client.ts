import { EventEmitter } from 'events';
import { io, Socket } from 'socket.io-client';
import type {
  PumpChatConfig,
  PumpChatEvents,
  PumpChatError,
  ChatMessage,
  ProcessedMessage,
  AuthPayload,
  JoinRoomPayload,
  MessageHistoryPayload,
  UserEvent,
  SetCookieEvent,
  RoomData,
  EventListener,
  FullConfig
} from './types';

import {
  ConnectionState,
  ErrorCode
} from './types';

export class PumpChatClient extends EventEmitter {
  private socket: Socket | null = null;
  private config: FullConfig;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private reconnectAttempts = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;

  constructor(config: PumpChatConfig) {
    super();
    this.config = this.validateAndNormalizeConfig(config);
    this.setupEventEmitter();
  }

  // Type-safe event emitter methods
  public on<T extends keyof PumpChatEvents>(event: T, listener: EventListener<T>): this {
    return super.on(event, listener);
  }

  public emit<T extends keyof PumpChatEvents>(event: T, ...args: Parameters<PumpChatEvents[T]>): boolean {
    return super.emit(event, ...args);
  }

  public off<T extends keyof PumpChatEvents>(event: T, listener: EventListener<T>): this {
    return super.off(event, listener);
  }

  public once<T extends keyof PumpChatEvents>(event: T, listener: EventListener<T>): this {
    return super.once(event, listener);
  }

  // Public API methods
  public async connect(): Promise<void> {
    if (this.connectionState !== ConnectionState.DISCONNECTED) {
      throw this.createError(ErrorCode.CONNECTION_FAILED, 'Already connected or connecting');
    }

    this.setConnectionState(ConnectionState.CONNECTING);

    try {
      await this.establishConnection();
      await this.authenticate();
      await this.joinRoom();
      this.setConnectionState(ConnectionState.JOINED);
    } catch (error) {
      this.setConnectionState(ConnectionState.ERROR);
      throw error;
    }
  }

  public disconnect(): void {
    this.cleanup();
    this.setConnectionState(ConnectionState.DISCONNECTED);
    this.emit('connection:disconnected', 'Manual disconnect');
  }

  public getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  public isConnected(): boolean {
    return this.connectionState === ConnectionState.JOINED && this.socket?.connected === true;
  }

  public getConfig(): Readonly<FullConfig> {
    return { ...this.config };
  }

  public async requestMessageHistory(limit?: number, before?: string): Promise<void> {
    if (!this.isConnected()) {
      throw this.createError(ErrorCode.CONNECTION_FAILED, 'Not connected to chat');
    }

    const payload: MessageHistoryPayload = {
      roomId: this.config.roomId,
      before: before || null,
      limit: limit || this.config.messageHistoryLimit || 20
    };

    this.socket!.emit('getMessageHistory', payload);
    this.debugLog('Requested message history', payload);
  }

  // Private methods
  private validateAndNormalizeConfig(config: PumpChatConfig): FullConfig {
    if (!config.roomId || typeof config.roomId !== 'string') {
      throw this.createError(ErrorCode.INVALID_ROOM_ID, 'Room ID is required and must be a string');
    }

    return {
      roomId: config.roomId,
      username: config.username || '',
      autoReconnect: config.autoReconnect ?? true,
      reconnectAttempts: config.reconnectAttempts ?? 5,
      reconnectDelay: config.reconnectDelay ?? 3000,
      messageHistoryLimit: config.messageHistoryLimit ?? 20,
      enableUserEvents: config.enableUserEvents ?? true,
      enableDebugLogs: config.enableDebugLogs ?? false
    };
  }

  private setupEventEmitter(): void {
    this.setMaxListeners(50); // Allow many listeners for different event types
  }

  private async establishConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.debugLog('Establishing WebSocket connection...');

      // Check if we're in a browser environment
      const isBrowser = typeof window !== 'undefined';

      this.socket = io('wss://livechat.pump.fun', {
        transports: ['websocket'],
        query: {
          EIO: '4',
          transport: 'websocket'
        },
        timeout: 10000,
        forceNew: true
      });

      this.socket.on('connect', () => {
        this.debugLog('WebSocket connected');
        this.setConnectionState(ConnectionState.CONNECTED);
        this.emit('connection:connected');
        this.setupSocketEventListeners();
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        this.debugLog('Connection error:', error);
        const pumpError = this.createError(ErrorCode.CONNECTION_FAILED, 'Failed to connect to WebSocket', error);
        this.emit('connection:error', pumpError);
        reject(pumpError);
      });

      this.socket.on('disconnect', (reason) => {
        this.debugLog('WebSocket disconnected:', reason);
        this.handleDisconnection(reason);
      });
    });
  }

  private async authenticate(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(this.createError(ErrorCode.AUTHENTICATION_FAILED, 'No socket connection'));
        return;
      }

      this.debugLog('Authenticating...');

      const authPayload: AuthPayload = {
        origin: 'https://pump.fun',
        timestamp: Date.now(),
        token: null
      };

      // Send authentication message
      this.socket.emit('message', `40${JSON.stringify(authPayload)}`);
      this.emit('raw:sent', authPayload);

      this.setConnectionState(ConnectionState.AUTHENTICATED);
      this.emit('auth:success');
      resolve();
    });
  }

  private async joinRoom(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(this.createError(ErrorCode.JOIN_ROOM_FAILED, 'No socket connection'));
        return;
      }

      this.debugLog(`Joining room: ${this.config.roomId}`);

      const joinPayload: JoinRoomPayload = {
        roomId: this.config.roomId,
        username: this.config.username || ''
      };

      this.socket.emit('joinRoom', joinPayload);
      this.emit('raw:sent', joinPayload);
      this.emit('room:joined', this.config.roomId);

      // Auto-request message history
      setTimeout(() => {
        this.requestMessageHistory().catch(error => {
          this.debugLog('Failed to request message history:', error);
        });
      }, 500);

      resolve();
    });
  }

  private setupSocketEventListeners(): void {
    if (!this.socket) return;

    // Handle new messages
    this.socket.on('newMessage', (message: ChatMessage) => {
      this.debugLog('New message received:', message);
      const processedMessage = this.processMessage(message);
      this.emit('message:new', processedMessage);
      this.emit('raw:message', message);
    });

    // Handle message history
    this.socket.on('messageHistory', (messages: ChatMessage[]) => {
      this.debugLog('Message history received:', messages.length, 'messages');
      const processedMessages = messages.map(msg => this.processMessage(msg));
      this.emit('message:history', processedMessages);
      this.emit('raw:message', messages);
    });

    // Handle room data
    this.socket.on('roomData', (data: RoomData) => {
      this.debugLog('Room data received:', data);
      this.emit('room:data', data);
      this.emit('raw:message', data);
    });

    // Handle user events
    if (this.config.enableUserEvents) {
      this.socket.on('userJoined', (user: UserEvent) => {
        this.debugLog('User joined:', user);
        this.emit('user:joined', user);
        this.emit('raw:message', user);
      });

      this.socket.on('userLeft', (user: UserEvent) => {
        this.debugLog('User left:', user);
        this.emit('user:left', user);
        this.emit('raw:message', user);
      });
    }

    // Handle cookies
    this.socket.on('setCookie', (cookie: SetCookieEvent) => {
      this.debugLog('Cookie set:', cookie);
      this.emit('room:cookie', cookie);
      this.emit('raw:message', cookie);
    });

    // Handle message received acknowledgment
    this.socket.on('messageReceived', (data: { messageId: string }) => {
      this.debugLog('Message received ack:', data);
      this.emit('message:received', data.messageId);
      this.emit('raw:message', data);
    });

    // Handle ping/pong
    this.socket.on('ping', () => {
      this.emit('ping');
      this.socket?.emit('pong');
      this.emit('pong');
    });

    // Handle raw Socket.IO messages for debugging
    this.socket.onAny((event, ...args) => {
      this.debugLog('Raw socket event:', event, args);
      this.emit('raw:message', { event, args });
    });
  }

  private processMessage(message: ChatMessage): ProcessedMessage {
    const timestamp = new Date(message.timestamp);
    return {
      ...message,
      formattedTimestamp: timestamp.toLocaleTimeString(),
      isReply: Boolean(message.replyToId),
      displayName: message.username || 'Anonymous'
    };
  }

  private handleDisconnection(reason: string): void {
    this.setConnectionState(ConnectionState.DISCONNECTED);
    this.emit('connection:disconnected', reason);

    if (this.config.autoReconnect && this.reconnectAttempts < this.config.reconnectAttempts!) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectAttempts++;
    this.emit('connection:reconnecting', this.reconnectAttempts);

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
        this.reconnectAttempts = 0;
        this.emit('connection:reconnected');
      } catch (error) {
        this.debugLog('Reconnection failed:', error);
        if (this.reconnectAttempts < this.config.reconnectAttempts!) {
          this.scheduleReconnect();
        } else {
          const pumpError = this.createError(ErrorCode.CONNECTION_FAILED, 'Max reconnection attempts reached');
          this.emit('connection:error', pumpError);
        }
      }
    }, this.config.reconnectDelay);
  }

  private setConnectionState(state: ConnectionState): void {
    if (this.connectionState !== state) {
      this.connectionState = state;
      this.emit('connection:state', state);
      this.debugLog('Connection state changed to:', state);
    }
  }

  private cleanup(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.reconnectAttempts = 0;
  }

  private createError(code: ErrorCode, message: string, details?: any): PumpChatError {
    return {
      code,
      message,
      details,
      timestamp: new Date().toISOString()
    };
  }

  private debugLog(...args: any[]): void {
    if (this.config.enableDebugLogs) {
      console.log('[PumpChat]', ...args);
    }
  }
}
