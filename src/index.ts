/**
 * 简单MCP Server - 主入口文件
 *
 * 这是一个基于Model Context Protocol的简单服务器，
 * 提供核心MCP协议功能，易于维护和测试。
 */

import { SimpleMcpServer } from './core/mcp/SimpleMcpServer';
import { SimpleApiServer } from './api/SimpleApiServer';
import { Logger } from './utils/Logger';

const logger = new Logger('Main');

/**
 * 应用程序主类
 */
class Application {
  private mcpServer: SimpleMcpServer;
  private apiServer: SimpleApiServer;
  private isShuttingDown = false;

  constructor() {
    logger.info('正在初始化简单MCP服务器...');

    // 初始化MCP服务器
    this.mcpServer = new SimpleMcpServer({
      name: 'openclaw-mcp-server',
      version: '1.0.0',
      logLevel: 'info',
      transport: 'stdio',
      workingDirectory: process.cwd(),
    });

    // 初始化API服务器
    this.apiServer = new SimpleApiServer(this.mcpServer, {
      port: 3000,
      enableCors: true,
      enableCompression: true,
      enableRateLimit: true,
      logLevel: 'info',
    });
  }

  /**
   * 启动应用程序
   */
  public async start(): Promise<void> {
    try {
      logger.info('开始启动服务器...');

      // 启动MCP服务器
      await this.mcpServer.start();

      // 启动API服务器
      await this.apiServer.start();

      logger.info('服务器启动成功！');
      this.setupGracefulShutdown();
    } catch (error) {
      logger.error('服务器启动失败:', error);
      process.exit(1);
    }
  }

  /**
   * 设置优雅关闭
   */
  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      if (this.isShuttingDown) return;

      this.isShuttingDown = true;
      logger.info(`收到${signal}信号，正在优雅关闭...`);

      try {
        // 关闭API服务器
        await this.apiServer.stop();

        // 关闭MCP服务器
        await this.mcpServer.stop();

        logger.info('服务器已优雅关闭');
        process.exit(0);
      } catch (error) {
        logger.error('关闭过程中发生错误:', error);
        process.exit(1);
      }
    };

    // 注册信号处理
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // 处理未捕获的异常
    process.on('uncaughtException', error => {
      logger.error('未捕获的异常:', error);
      shutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('未处理的Promise拒绝:', { reason, promise });
      shutdown('UNHANDLED_REJECTION');
    });
  }
}

// 启动应用程序
if (require.main === module) {
  const app = new Application();
  app.start().catch(error => {
    console.error('应用程序启动失败:', error);
    process.exit(1);
  });
}

export { Application };
