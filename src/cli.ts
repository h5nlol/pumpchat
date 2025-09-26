#!/usr/bin/env bun

import { Command } from 'commander';
import chalk from 'chalk';
import { PumpChatClient, ConnectionState, type ProcessedMessage, type UserEvent } from './index';

const program = new Command();

program
  .name('pump-chat')
  .description('CLI client for pump.fun WebSocket chat stream')
  .version('1.0.0');

program
  .command('connect')
  .description('Connect to a pump.fun chat room')
  .argument('<roomId>', 'Room ID to connect to (e.g., 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump)')
  .option('-u, --username <username>', 'Username to use in chat', '')
  .option('-d, --debug', 'Enable debug logging', false)
  .option('--no-user-events', 'Disable user join/leave notifications', false)
  .action(async (roomId: string, options: { 
    username?: string; 
    debug?: boolean; 
    userEvents?: boolean;
  }) => {
    const client = new PumpChatClient({
      roomId,
      username: options.username || '',
      enableDebugLogs: options.debug || false,
      enableUserEvents: options.userEvents !== false,
      autoReconnect: true,
      reconnectAttempts: 5
    });

    // Handle graceful shutdown
    const shutdown = () => {
      console.log(chalk.yellow('\n🛑 Shutting down...'));
      client.disconnect();
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    // Set up event listeners
    client.on('connection:state', (state) => {
      switch (state) {
        case ConnectionState.CONNECTING:
          console.log(chalk.blue('🔌 Connecting to pump.fun chat...'));
          break;
        case ConnectionState.CONNECTED:
          console.log(chalk.green('✅ Connected to WebSocket'));
          break;
        case ConnectionState.AUTHENTICATED:
          console.log(chalk.green('🔐 Authenticated'));
          break;
        case ConnectionState.JOINED:
          console.log(chalk.green('🎉 Successfully joined chat room!'));
          console.log(chalk.blue('💬 Listening for messages... (Press Ctrl+C to exit)'));
          break;
        case ConnectionState.ERROR:
          console.log(chalk.red('❌ Connection error'));
          break;
        case ConnectionState.DISCONNECTED:
          console.log(chalk.yellow('🔌 Disconnected'));
          break;
      }
    });

    client.on('connection:error', (error) => {
      console.error(chalk.red('❌ Connection error:'), error.message);
      if (options.debug) {
        console.error(chalk.gray('Error details:'), error);
      }
    });

    client.on('connection:reconnecting', (attempt) => {
      console.log(chalk.yellow(`🔄 Reconnecting... (attempt ${attempt})`));
    });

    client.on('connection:reconnected', () => {
      console.log(chalk.green('✅ Reconnected successfully!'));
    });

    client.on('message:new', (message: ProcessedMessage) => {
      displayMessage(message, false);
    });

    client.on('message:history', (messages: ProcessedMessage[]) => {
      if (messages.length > 0) {
        console.log(chalk.blue('\n📜 Message History:'));
        messages.forEach(message => displayMessage(message, true));
        console.log(chalk.blue('--- End of History ---\n'));
      }
    });

    if (options.userEvents !== false) {
      client.on('user:joined', (user: UserEvent) => {
        if (user.username) {
          console.log(chalk.gray(`👋 ${user.username} joined the chat`));
        }
      });

      client.on('user:left', (user: UserEvent) => {
        if (user.username) {
          console.log(chalk.gray(`👋 ${user.username} left the chat`));
        }
      });
    }

    client.on('room:cookie', (cookie) => {
      if (options.debug) {
        console.log(chalk.gray(`🍪 Cookie set: ${cookie.name}=${cookie.value}`));
      }
    });

    try {
      await client.connect();
      
      // Keep the process alive and monitor connection
      const healthCheck = setInterval(() => {
        if (!client.isConnected()) {
          console.log(chalk.red('❌ Connection lost. Exiting...'));
          clearInterval(healthCheck);
          process.exit(1);
        }
      }, 5000);

    } catch (error) {
      console.error(chalk.red('❌ Failed to connect:'), error);
      process.exit(1);
    }
  });

program
  .command('example')
  .description('Show example usage')
  .action(() => {
    console.log(chalk.blue('📖 Example Usage:'));
    console.log('');
    console.log(chalk.green('# Connect to a specific room:'));
    console.log('bun run src/cli.ts connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump');
    console.log('');
    console.log(chalk.green('# Connect with a username:'));
    console.log('bun run src/cli.ts connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump --username myusername');
    console.log('');
    console.log(chalk.green('# Connect with debug logging:'));
    console.log('bun run src/cli.ts connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump --debug');
    console.log('');
    console.log(chalk.green('# Connect without user events:'));
    console.log('bun run src/cli.ts connect 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump --no-user-events');
    console.log('');
    console.log(chalk.yellow('💡 Tip: You can find room IDs in pump.fun URLs'));
  });

// Show help if no command provided
if (process.argv.length <= 2) {
  program.help();
}

function displayMessage(message: ProcessedMessage, isHistory = false): void {
  const prefix = isHistory ? chalk.gray('[HISTORY]') : chalk.green('[LIVE]');
  
  let displayText = `${prefix} ${chalk.cyan(message.formattedTimestamp)} `;
  
  if (message.displayName) {
    displayText += chalk.yellow(`@${message.displayName}`);
  } else {
    displayText += chalk.gray('Anonymous');
  }

  if (message.isReply && message.replyPreview) {
    displayText += chalk.gray(` (replying to: "${message.replyPreview.substring(0, 30)}...")`);
  }

  displayText += chalk.white(`: ${message.message}`);

  console.log(displayText);
}

program.parse();
