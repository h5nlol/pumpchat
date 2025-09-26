import { PumpChatClient } from './pump-chat-client';
import type { PumpChatConfig, PumpChatError, ErrorCode } from './types';

/**
 * Factory function to create a new PumpChatClient instance
 * @param config - Configuration for the chat client
 * @returns A new PumpChatClient instance
 */
export function createPumpChatClient(config: PumpChatConfig): PumpChatClient {
  return new PumpChatClient(config);
}

/**
 * Validates a pump.fun room ID
 * @param roomId - The room ID to validate
 * @returns True if valid, false otherwise
 */
export function validateRoomId(roomId: string): boolean {
  if (!roomId || typeof roomId !== 'string') {
    return false;
  }

  // Basic validation - pump.fun room IDs are typically 44 characters long
  // and end with 'pump'
  const trimmed = roomId.trim();
  return trimmed.length >= 40 && trimmed.length <= 50 && /^[A-Za-z0-9]+$/.test(trimmed);
}

/**
 * Extracts room ID from a pump.fun URL
 * @param url - The pump.fun URL
 * @returns The extracted room ID or null if not found
 */
export function extractRoomIdFromUrl(url: string): string | null {
  try {
    const urlObj = new URL(url);
    
    // Handle pump.fun URLs like: https://pump.fun/coin/5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump
    if (urlObj.hostname === 'pump.fun' || urlObj.hostname.endsWith('.pump.fun')) {
      const pathParts = urlObj.pathname.split('/');
      const roomId = pathParts[pathParts.length - 1];
      
      if (validateRoomId(roomId)) {
        return roomId;
      }
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * Creates a standardized error object
 * @param code - Error code
 * @param message - Error message
 * @param details - Additional error details
 * @returns PumpChatError object
 */
export function createError(code: ErrorCode, message: string, details?: any): PumpChatError {
  return {
    code,
    message,
    details,
    timestamp: new Date().toISOString()
  };
}

/**
 * Formats a timestamp for display
 * @param timestamp - ISO timestamp string
 * @param options - Intl.DateTimeFormatOptions
 * @returns Formatted timestamp string
 */
export function formatTimestamp(
  timestamp: string, 
  options: Intl.DateTimeFormatOptions = { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  }
): string {
  try {
    return new Date(timestamp).toLocaleTimeString(undefined, options);
  } catch {
    return timestamp;
  }
}

/**
 * Truncates a message to a specified length
 * @param message - The message to truncate
 * @param maxLength - Maximum length (default: 100)
 * @returns Truncated message with ellipsis if needed
 */
export function truncateMessage(message: string, maxLength = 100): string {
  if (message.length <= maxLength) {
    return message;
  }
  return message.substring(0, maxLength - 3) + '...';
}

/**
 * Sanitizes a username for display
 * @param username - The username to sanitize
 * @returns Sanitized username
 */
export function sanitizeUsername(username: string): string {
  if (!username || typeof username !== 'string') {
    return 'Anonymous';
  }
  
  // Remove potentially harmful characters and limit length
  return username
    .replace(/[<>\"'&]/g, '')
    .trim()
    .substring(0, 50) || 'Anonymous';
}

/**
 * Checks if a string is a valid Solana address
 * @param address - The address to validate
 * @returns True if valid Solana address format
 */
export function isValidSolanaAddress(address: string): boolean {
  if (!address || typeof address !== 'string') {
    return false;
  }
  
  // Basic Solana address validation (base58, 32-44 characters)
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  return base58Regex.test(address);
}

/**
 * Debounces a function call
 * @param func - Function to debounce
 * @param wait - Wait time in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Creates a retry function with exponential backoff
 * @param fn - Function to retry
 * @param maxAttempts - Maximum number of attempts
 * @param baseDelay - Base delay in milliseconds
 * @returns Promise that resolves with the function result
 */
export async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt === maxAttempts) {
        throw lastError;
      }
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}
