/**
 * MCP Server基类
 * 基于@modelcontextprotocol/sdk实现的基础MCP服务器
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { Logger, LogLevel } from '../../utils/Logger';
import { ToolRegistry } from './ToolRegistry';
import { ResourceRegistry } from './ResourceRegistry';
import { ProtocolHandler } from './ProtocolHandler';

/**
 * MCP服务器配置接口
 */
export interface McpServerConfig {
  /** 服务器名称 */
  name: string;
  /** 服务器版本 */
  version: string;
  /** 日志级别 */
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * MCP服务器基类
 */
export abstract class McpServerBase {
  protected server: Server;
  protected transport: StdioServerTransport | null = null;
  protected logger: Logger;
  protected toolRegistry: ToolRegistry;
  protected resourceRegistry: ResourceRegistry;
  protected protocolHandler: ProtocolHandler;

  protected config: McpServerConfig;

  constructor(config: McpServerConfig) {
    this.config = config;
    this.logger = new Logger('McpServer', (config.logLevel as LogLevel) || LogLevel.INFO);

    // 初始化注册表
    this.toolRegistry = new ToolRegistry(this.logger.child('ToolRegistry'));
    this.resourceRegistry = new ResourceRegistry(this.logger.child('ResourceRegistry'));

    // 初始化协议处理器
    this.protocolHandler = new ProtocolHandler(
      this.toolRegistry,
      this.resourceRegistry,
      this.logger.child('ProtocolHandler')
    );

    // 创建MCP服务器实例
    this.server = new Server(
      {
        name: config.name,
        version: config.version,
      },
      {
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
        },
      }
    );

    this.setupRequestHandlers();
    this.setupCustomTools();
    this.setupCustomResources();
  }

  /**
   * 设置MCP请求处理器
   */
  private setupRequestHandlers(): void {
    // 工具相关请求
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return this.protocolHandler.handleListTools();
    });

    this.server.setRequestHandler(CallToolRequestSchema, async request => {
      return this.protocolHandler.handleCallTool(request);
    });

    // 资源相关请求
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return this.protocolHandler.handleListResources();
    });

    this.server.setRequestHandler(ReadResourceRequestSchema, async request => {
      return this.protocolHandler.handleReadResource(request);
    });

    // 提示词相关请求
    this.server.setRequestHandler(ListPromptsRequestSchema, async () => {
      return this.protocolHandler.handleListPrompts();
    });

    this.server.setRequestHandler(GetPromptRequestSchema, async request => {
      return this.protocolHandler.handleGetPrompt(request);
    });
  }

  /**
   * 设置自定义工具
   * 子类应该重写此方法来注册自定义工具
   */
  protected setupCustomTools(): void {
    // 基础工具：获取服务器信息
    this.toolRegistry.registerTool({
      name: 'get_server_info',
      description: '获取MCP服务器信息',
      inputSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
      handler: async () => {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  name: this.config.name,
                  version: this.config.version,
                  tools: this.toolRegistry.getToolCount(),
                  resources: this.resourceRegistry.getResourceCount(),
                  uptime: process.uptime(),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    });
  }

  /**
   * 设置自定义资源
   * 子类应该重写此方法来注册自定义资源
   */
  protected setupCustomResources(): void {
    // 基础资源：服务器状态
    this.resourceRegistry.registerResource({
      uri: 'mcp://server/status',
      name: '服务器状态',
      description: 'MCP服务器的当前状态',
      mimeType: 'application/json',
      handler: async () => {
        return {
          contents: [
            {
              uri: 'mcp://server/status',
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  status: 'running',
                  name: this.config.name,
                  version: this.config.version,
                  timestamp: new Date().toISOString(),
                },
                null,
                2
              ),
            },
          ],
        };
      },
    });
  }

  /**
   * 启动MCP服务器
   */
  public async start(): Promise<void> {
    try {
      this.logger.info('正在启动MCP服务器...');

      // 创建传输层
      this.transport = new StdioServerTransport();

      // 连接服务器到传输层
      await this.server.connect(this.transport);

      this.logger.info('MCP服务器启动成功，等待连接...');
    } catch (error) {
      this.logger.error('MCP服务器启动失败:', error);
      throw error;
    }
  }

  /**
   * 停止MCP服务器
   */
  public async stop(): Promise<void> {
    try {
      this.logger.info('正在停止MCP服务器...');

      if (this.transport) {
        await this.server.close();
        this.transport = null;
      }

      this.logger.info('MCP服务器已停止');
    } catch (error) {
      this.logger.error('MCP服务器停止失败:', error);
      throw error;
    }
  }

  /**
   * 获取工具注册表
   */
  public getToolRegistry(): ToolRegistry {
    return this.toolRegistry;
  }

  /**
   * 获取资源注册表
   */
  public getResourceRegistry(): ResourceRegistry {
    return this.resourceRegistry;
  }

  /**
   * 获取服务器实例
   */
  public getServer(): Server {
    return this.server;
  }
}
