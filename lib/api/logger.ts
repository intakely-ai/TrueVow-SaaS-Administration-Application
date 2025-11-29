/**
 * Structured Logging Utility
 * 
 * Replaces console.log with structured logging for production
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private isProduction = process.env.NODE_ENV === 'production';

  private formatLog(level: LogLevel, message: string, context?: Record<string, any>, error?: Error): LogEntry {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
    };

    if (context) {
      entry.context = context;
    }

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: this.isDevelopment ? error.stack : undefined,
      };
    }

    return entry;
  }

  private log(level: LogLevel, message: string, context?: Record<string, any>, error?: Error) {
    const entry = this.formatLog(level, message, context, error);

    // In production, send to monitoring service (Sentry, Datadog, etc.)
    if (this.isProduction) {
      // TODO: Integrate with monitoring service
      // Example: Sentry.captureMessage(message, { level, extra: entry });
    }

    // In development, use console with colors
    if (this.isDevelopment) {
      const colors = {
        debug: '\x1b[36m', // Cyan
        info: '\x1b[32m',  // Green
        warn: '\x1b[33m',  // Yellow
        error: '\x1b[31m', // Red
        reset: '\x1b[0m',
      };

      const color = colors[level];
      const reset = colors.reset;
      
      console[level === 'debug' ? 'log' : level](
        `${color}[${level.toUpperCase()}]${reset} ${message}`,
        context ? context : '',
        error ? error : ''
      );
    } else {
      // Production: structured JSON logging
      console.log(JSON.stringify(entry));
    }
  }

  debug(message: string, context?: Record<string, any>) {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, any>) {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, any>) {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: Record<string, any>) {
    this.log('error', message, context, error);
  }
}

export const logger = new Logger();

/**
 * API request logger middleware
 */
export function logRequest(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  context?: Record<string, any>
) {
  const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
  
  logger[level](`${method} ${path} - ${statusCode} (${duration}ms)`, {
    method,
    path,
    statusCode,
    duration,
    ...context,
  });
}

