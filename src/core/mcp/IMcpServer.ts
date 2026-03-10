/**
 * MCP服务器通用接口
 */

import { Logger } from '../../utils/Logger';

/**
 * MCP服务器配置基类
 */
export interface McpServerConfigBase {
  /** 服务器名称 */
  name: string;
  /** 服务器版本 */
  version: string;
  /** 日志级别 */
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * MCP服务器通用接口
 */
export interface IMcpServer {
  /**
   * 启动服务器
   */
  start(): Promise<void>;

  /**
   * 停止服务器
   */
  stop(): Promise<void>;

  /**
   * 获取服务器名称
   */
  getName(): string;

  /**
   * 获取服务器版本
   */
  getVersion(): string;

  /**
   * 获取日志记录器
   */
  getLogger(): Logger;

  /**
   * 获取工具数量
   */
  getToolCount(): number;

  /**
   * 获取资源数量
   */
  getResourceCount(): number;

  /**
   * 获取服务器状态
   */
  getStatus(): {
    isRunning: boolean;
    uptime?: number;
    connections?: number;
    memoryUsage?: NodeJS.MemoryUsage;
  };

  /**
   * 重新加载配置
   */
  reloadConfig(config: Partial<McpServerConfigBase>): Promise<void>;
}