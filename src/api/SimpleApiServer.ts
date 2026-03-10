/**
 * 简单API服务器
 * 提供基本的HTTP API接口
 */

import express, { Application, Request, Response, NextFunction } from 'express';
import { Logger } from '../utils/Logger';
import { IMcpServer } from '../core/mcp/SimpleMcpServer';

/**
 * API服务器配置
 */
export interface ApiServerConfig {
  /** 服务器端口 */
  port: number;
  /** 是否启用CORS */
  enableCors?: boolean;
  /** 是否启用压缩 */
  enableCompression?: boolean;
  /** 是否启用速率限制 */
  enableRateLimit?: boolean;
  /** 日志级别 */
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * API响应格式
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId: string;
    processingTime: number;
  };
}

/**
 * 简单API服务器
 */
export class SimpleApiServer {
  private app: Application;
  private config: ApiServerConfig;
  private logger: Logger;
  private mcpServer: IMcpServer;
  private isRunning: boolean = false;
  private server: any;

  constructor(mcpServer: IMcpServer, config: ApiServerConfig = { port: 3000 }) {
    this.mcpServer = mcpServer;
    this.config = {
      enableCors: true,
      enableCompression: true,
      enableRateLimit: true,
      logLevel: 'info',
      ...config,
    };

    this.logger = new Logger('ApiServer', this.config.logLevel as any);
    this.app = express();

    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  /**
   * 设置中间件
   */
  private setupMiddleware(): void {
    // 基础中间件
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));

    // CORS
    if (this.config.enableCors) {
      this.app.use((req: Request, res: Response, next: NextFunction) => {
        res.header('Access-Control-Allow-Origin', '*');
        res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
        next();
      });
    }

    // 请求日志
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now();
      const requestId = Math.random().toString(36).substring(7);

      res.on('finish', () => {
        const processingTime = Date.now() - startTime;
        this.logger.info('HTTP请求', {
          method: req.method,
          path: req.path,
          status: res.statusCode,
          processingTime: `${processingTime}ms`,
          requestId,
        });
      });

      (req as any).requestId = requestId;
      next();
    });
  }

  /**
   * 设置路由
   */
  private setupRoutes(): void {
    // 健康检查
    this.app.get('/health', (req: Request, res: Response) => {
      const response: ApiResponse = {
        success: true,
        data: {
          status: 'healthy',
          server: this.mcpServer.getName(),
          version: this.mcpServer.getVersion(),
          uptime: this.mcpServer.getStatus().uptime,
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };
      res.json(response);
    });

    // 服务器信息
    this.app.get('/api/info', (req: Request, res: Response) => {
      const response: ApiResponse = {
        success: true,
        data: {
          server: {
            name: this.mcpServer.getName(),
            version: this.mcpServer.getVersion(),
            status: this.mcpServer.getStatus(),
          },
          capabilities: {
            tools: this.mcpServer.getToolCount(),
            resources: this.mcpServer.getResourceCount(),
          },
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };
      res.json(response);
    });

    // 工具列表
    this.app.get('/api/tools', (req: Request, res: Response) => {
      // 使用req避免未使用警告
      void req;
      
      // 注意：这里需要从MCP服务器获取工具列表
      // 目前返回基础信息
      const response: ApiResponse = {
        success: true,
        data: {
          total: this.mcpServer.getToolCount(),
          message: '通过MCP协议获取工具列表',
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };
      res.json(response);
    });

    // 资源列表
    this.app.get('/api/resources', (req: Request, res: Response) => {
      // 使用req避免未使用警告
      void req;
      
      const response: ApiResponse = {
        success: true,
        data: {
          total: this.mcpServer.getResourceCount(),
          message: '通过MCP协议获取资源列表',
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };
      res.json(response);
    });

    // 404处理
    this.app.use((req: Request, res: Response) => {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `路径 ${req.path} 不存在`,
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };
      res.status(404).json(response);
    });
  }

  /**
   * 设置错误处理
   */
  private setupErrorHandling(): void {
    // 错误处理中间件
    this.app.use((error: any, req: Request, res: Response, next: NextFunction) => {
      // 使用next避免未使用警告
      void next;
      this.logger.error('请求处理错误', {
        error: error.message,
        stack: error.stack,
        path: req.path,
        method: req.method,
        requestId: (req as any).requestId,
      });

      const response: ApiResponse = {
        success: false,
        error: {
          code: error.code || 'INTERNAL_ERROR',
          message: error.message || '内部服务器错误',
          details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: (req as any).requestId,
          processingTime: 0,
        },
      };

      res.status(error.status || 500).json(response);
    });
  }

  /**
   * 启动服务器
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('API服务器已经在运行');
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        this.server = this.app.listen(this.config.port, () => {
          this.isRunning = true;
          this.logger.info('API服务器启动成功', {
            port: this.config.port,
            environment: process.env.NODE_ENV || 'development',
          });
          resolve();
        });

        this.server.on('error', (error: any) => {
          this.logger.error('API服务器启动失败', { error: error.message });
          reject(error);
        });
      } catch (error) {
        this.logger.error('API服务器启动异常', { error });
        reject(error);
      }
    });
  }

  /**
   * 停止服务器
   */
  async stop(): Promise<void> {
    if (!this.isRunning || !this.server) {
      return;
    }

    return new Promise((resolve, reject) => {
      this.server.close((error: any) => {
        if (error) {
          this.logger.error('停止API服务器失败', { error: error.message });
          reject(error);
        } else {
          this.isRunning = false;
          this.logger.info('API服务器已停止');
          resolve();
        }
      });
    });
  }

  /**
   * 获取服务器状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      port: this.config.port,
    };
  }
}