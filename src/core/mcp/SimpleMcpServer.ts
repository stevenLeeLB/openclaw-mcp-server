/**
 * 简单MCP服务器实现
 * 专注于核心MCP协议功能，易于维护和测试
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { Logger } from '../../utils/Logger';

/**
 * 简单MCP服务器配置
 */
export interface SimpleMcpServerConfig {
  /** 服务器名称 */
  name: string;
  /** 服务器版本 */
  version: string;
  /** 日志级别 */
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
  /** 传输类型 */
  transport?: 'stdio' | 'http' | 'websocket';
  /** 工作目录 */
  workingDirectory?: string;
}

/**
 * 工具定义
 */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: any;
  handler: (args: any) => Promise<any>;
}

/**
 * 资源定义
 */
export interface ResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
  handler: () => Promise<any>;
}

/**
 * MCP服务器通用接口
 */
export interface IMcpServer {
  start(): Promise<void>;
  stop(): Promise<void>;
  getName(): string;
  getVersion(): string;
  getLogger(): Logger;
  getToolCount(): number;
  getResourceCount(): number;
  getStatus(): {
    isRunning: boolean;
    uptime?: number;
    memoryUsage?: NodeJS.MemoryUsage;
  };
}

/**
 * 简单MCP服务器
 */
export class SimpleMcpServer implements IMcpServer {
  private server: Server;
  private transport: StdioServerTransport | null = null;
  private logger: Logger;
  private config: SimpleMcpServerConfig;
  private isRunning: boolean = false;
  private startTime?: Date;
  
  private tools: Map<string, ToolDefinition> = new Map();
  private resources: Map<string, ResourceDefinition> = new Map();

  constructor(config: SimpleMcpServerConfig) {
    this.config = {
      transport: 'stdio',
      workingDirectory: process.cwd(),
      logLevel: 'info',
      ...config,
    };

    this.logger = new Logger(this.config.name, this.config.logLevel as any);

    // 初始化MCP服务器
    this.server = new Server(
      {
        name: this.config.name,
        version: this.config.version,
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    // 设置默认工具和资源
    this.setupDefaultTools();
    this.setupDefaultResources();
    this.setupProtocolHandlers();
  }

  /**
   * 启动服务器
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('服务器已经在运行');
      return;
    }

    try {
      this.logger.info('正在启动MCP服务器...', {
        name: this.config.name,
        version: this.config.version,
        transport: this.config.transport,
      });

      if (this.config.transport === 'stdio') {
        this.transport = new StdioServerTransport();
        await this.server.connect(this.transport);
      } else {
        throw new Error(`暂不支持 ${this.config.transport} 传输类型`);
      }

      this.isRunning = true;
      this.startTime = new Date();
      
      this.logger.info('MCP服务器启动成功', {
        tools: this.tools.size,
        resources: this.resources.size,
      });
    } catch (error) {
      this.logger.error('启动MCP服务器失败:', error);
      throw error;
    }
  }

  /**
   * 停止服务器
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    try {
      this.logger.info('正在停止MCP服务器...');
      
      if (this.transport) {
        await this.server.close();
        this.transport = null;
      }

      this.isRunning = false;
      this.logger.info('MCP服务器已停止');
    } catch (error) {
      this.logger.error('停止MCP服务器失败:', error);
      throw error;
    }
  }

  /**
   * 设置默认工具
   */
  private setupDefaultTools(): void {
    // 系统信息工具
    this.registerTool({
      name: 'system_info',
      description: '获取系统信息',
      inputSchema: {
        type: 'object',
        properties: {
          detail: {
            type: 'boolean',
            description: '是否显示详细信息',
            default: false,
          },
        },
        required: [],
      },
      handler: async (args: any) => {
        const { detail = false } = args;
        
        let info = '系统信息:\n';
        info += `- 服务器: ${this.config.name} v${this.config.version}\n`;
        info += `- 平台: ${process.platform}\n`;
        info += `- 架构: ${process.arch}\n`;
        info += `- Node.js: ${process.version}\n`;
        info += `- 工作目录: ${this.config.workingDirectory}\n`;
        
        if (detail) {
          info += `- 内存使用: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB\n`;
          info += `- 运行时间: ${this.startTime ? Math.round((Date.now() - this.startTime.getTime()) / 1000) : 0}秒\n`;
          info += `- 工具数量: ${this.tools.size}\n`;
          info += `- 资源数量: ${this.resources.size}`;
        }
        
        return {
          content: [
            {
              type: 'text' as const,
              text: info,
            },
          ],
        };
      },
    });

    // 时间工具
    this.registerTool({
      name: 'current_time',
      description: '获取当前时间',
      inputSchema: {
        type: 'object',
        properties: {
          format: {
            type: 'string',
            description: '时间格式',
            enum: ['iso', 'local', 'timestamp'],
            default: 'iso',
          },
        },
        required: [],
      },
      handler: async (args: any) => {
        const { format = 'iso' } = args;
        const now = new Date();
        
        let timeStr = '';
        switch (format) {
          case 'iso':
            timeStr = now.toISOString();
            break;
          case 'local':
            timeStr = now.toLocaleString();
            break;
          case 'timestamp':
            timeStr = now.getTime().toString();
            break;
        }
        
        return {
          content: [
            {
              type: 'text' as const,
              text: `当前时间 (${format}格式): ${timeStr}`,
            },
          ],
        };
      },
    });

    // 回显工具
    this.registerTool({
      name: 'echo',
      description: '回显输入内容',
      inputSchema: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description: '要回显的消息',
          },
        },
        required: ['message'],
      },
      handler: async (args: any) => {
        const { message } = args;
        return {
          content: [
            {
              type: 'text' as const,
              text: `回显: ${message}`,
            },
          ],
        };
      },
    });

    // 列表工具
    this.registerTool({
      name: 'list_tools',
      description: '列出所有可用工具',
      inputSchema: {
        type: 'object',
        properties: {
          detailed: {
            type: 'boolean',
            description: '是否显示详细信息',
            default: false,
          },
        },
        required: [],
      },
      handler: async (args: any) => {
        const { detailed = false } = args;
        
        let output = `可用工具 (共${this.tools.size}个):\n\n`;
        
        Array.from(this.tools.values()).forEach((tool, index) => {
          if (detailed) {
            output += `${index + 1}. ${tool.name}\n`;
            output += `   描述: ${tool.description}\n`;
            output += `   输入参数: ${JSON.stringify(tool.inputSchema.properties, null, 2)}\n\n`;
          } else {
            output += `${index + 1}. ${tool.name} - ${tool.description}\n`;
          }
        });
        
        return {
          content: [
            {
              type: 'text' as const,
              text: output,
            },
          ],
        };
      },
    });
  }

  /**
   * 设置默认资源
   */
  private setupDefaultResources(): void {
    // 服务器信息资源
    this.registerResource({
      uri: 'mcp://server/info',
      name: '服务器信息',
      description: 'MCP服务器配置和状态信息',
      mimeType: 'application/json',
      handler: async () => {
        return {
          contents: [
            {
              uri: 'mcp://server/info',
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  server: {
                    name: this.config.name,
                    version: this.config.version,
                    status: this.getStatus(),
                  },
                  capabilities: {
                    tools: this.tools.size,
                    resources: this.resources.size,
                  },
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

    // 工具列表资源
    this.registerResource({
      uri: 'mcp://server/tools',
      name: '工具列表',
      description: '所有可用MCP工具的列表',
      mimeType: 'application/json',
      handler: async () => {
        const tools = Array.from(this.tools.values()).map(tool => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema,
        }));

        return {
          contents: [
            {
              uri: 'mcp://server/tools',
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  tools,
                  total: tools.length,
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
   * 设置协议处理器
   */
  private setupProtocolHandlers(): void {
    // 工具列表处理器
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      const tools = Array.from(this.tools.values()).map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      }));

      return { tools };
    });

    // 调用工具处理器
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const toolName = request.params.name;
      const tool = this.tools.get(toolName);

      if (!tool) {
        throw new Error(`工具未找到: ${toolName}`);
      }

      try {
        this.logger.debug('调用工具', { tool: toolName, args: request.params.arguments });
        const result = await tool.handler(request.params.arguments || {});
        return result;
      } catch (error) {
        this.logger.error('工具调用失败', { tool: toolName, error });
        throw error;
      }
    });

    // 资源列表处理器
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      const resources = Array.from(this.resources.values()).map(resource => ({
        uri: resource.uri,
        name: resource.name,
        description: resource.description,
        mimeType: resource.mimeType,
      }));

      return { resources };
    });

    // 读取资源处理器
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const uri = request.params.uri;
      const resource = this.resources.get(uri);

      if (!resource) {
        throw new Error(`资源未找到: ${uri}`);
      }

      try {
        this.logger.debug('读取资源', { uri });
        const result = await resource.handler();
        return result;
      } catch (error) {
        this.logger.error('资源读取失败', { uri, error });
        throw error;
      }
    });
  }

  /**
   * 注册工具
   */
  public registerTool(tool: ToolDefinition): void {
    if (this.tools.has(tool.name)) {
      this.logger.warn(`工具已存在，将被覆盖: ${tool.name}`);
    }
    
    this.tools.set(tool.name, tool);
    this.logger.debug('注册工具', { tool: tool.name });
  }

  /**
   * 注册资源
   */
  public registerResource(resource: ResourceDefinition): void {
    if (this.resources.has(resource.uri)) {
      this.logger.warn(`资源已存在，将被覆盖: ${resource.uri}`);
    }
    
    this.resources.set(resource.uri, resource);
    this.logger.debug('注册资源', { resource: resource.uri });
  }

  /**
   * 获取服务器名称
   */
  getName(): string {
    return this.config.name;
  }

  /**
   * 获取服务器版本
   */
  getVersion(): string {
    return this.config.version;
  }

  /**
   * 获取日志记录器
   */
  getLogger(): Logger {
    return this.logger;
  }

  /**
   * 获取工具数量
   */
  getToolCount(): number {
    return this.tools.size;
  }

  /**
   * 获取资源数量
   */
  getResourceCount(): number {
    return this.resources.size;
  }

  /**
   * 获取服务器状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      uptime: this.startTime ? Date.now() - this.startTime.getTime() : undefined,
      memoryUsage: process.memoryUsage(),
      tools: this.tools.size,
      resources: this.resources.size,
    };
  }
}