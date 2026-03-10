/**
 * 日志工具类
 * 提供结构化的日志记录功能
 */

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  data?: any;
}

/**
 * 日志记录器类
 */
export class Logger {
  private module: string;
  private minLevel: LogLevel = LogLevel.INFO;

  constructor(module: string, minLevel?: LogLevel) {
    this.module = module;
    if (minLevel) {
      this.minLevel = minLevel;
    }
  }

  /**
   * 设置日志级别
   */
  public setLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  /**
   * 记录调试信息
   */
  public debug(message: string, data?: any): void {
    this.log(LogLevel.DEBUG, message, data);
  }

  /**
   * 记录一般信息
   */
  public info(message: string, data?: any): void {
    this.log(LogLevel.INFO, message, data);
  }

  /**
   * 记录警告信息
   */
  public warn(message: string, data?: any): void {
    this.log(LogLevel.WARN, message, data);
  }

  /**
   * 记录错误信息
   */
  public error(message: string, error?: any): void {
    this.log(LogLevel.ERROR, message, error);
  }

  /**
   * 内部日志记录方法
   */
  private log(level: LogLevel, message: string, data?: any): void {
    // 检查日志级别
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      module: this.module,
      message,
      data: this.sanitizeData(data),
    };

    this.output(entry);
  }

  /**
   * 检查是否应该记录该级别的日志
   */
  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    const currentIndex = levels.indexOf(level);
    const minIndex = levels.indexOf(this.minLevel);
    return currentIndex >= minIndex;
  }

  /**
   * 清理数据，避免循环引用
   */
  private sanitizeData(data: any): any {
    if (data === undefined || data === null) {
      return undefined;
    }

    // 如果是Error对象，提取有用信息
    if (data instanceof Error) {
      return {
        name: data.name,
        message: data.message,
        stack: data.stack,
      };
    }

    // 如果是普通对象或数组，尝试序列化
    try {
      return JSON.parse(JSON.stringify(data));
    } catch {
      // 如果序列化失败，返回字符串表示
      return String(data);
    }
  }

  /**
   * 输出日志
   */
  private output(entry: LogEntry): void {
    const timestamp = entry.timestamp.replace('T', ' ').substring(0, 19);
    const levelStr = entry.level.toUpperCase().padEnd(5);
    const moduleStr = `[${entry.module}]`.padEnd(15);

    let logLine = `${timestamp} ${levelStr} ${moduleStr} ${entry.message}`;

    // 添加颜色（在支持颜色的终端中）
    if (process.stdout.isTTY) {
      const colors = {
        [LogLevel.DEBUG]: '\x1b[36m', // 青色
        [LogLevel.INFO]: '\x1b[32m', // 绿色
        [LogLevel.WARN]: '\x1b[33m', // 黄色
        [LogLevel.ERROR]: '\x1b[31m', // 红色
      };
      const reset = '\x1b[0m';
      logLine = `${colors[entry.level]}${logLine}${reset}`;
    }

    // 输出到控制台
    const consoleMethod = {
      [LogLevel.DEBUG]: console.debug,
      [LogLevel.INFO]: console.log,
      [LogLevel.WARN]: console.warn,
      [LogLevel.ERROR]: console.error,
    }[entry.level];

    consoleMethod(logLine);

    // 如果有附加数据，以JSON格式输出
    if (entry.data !== undefined) {
      consoleMethod(JSON.stringify(entry.data, null, 2));
    }
  }

  /**
   * 创建子模块日志记录器
   */
  public child(subModule: string): Logger {
    return new Logger(`${this.module}:${subModule}`, this.minLevel);
  }
}

/**
 * 默认日志记录器
 */
export const defaultLogger = new Logger('App');
