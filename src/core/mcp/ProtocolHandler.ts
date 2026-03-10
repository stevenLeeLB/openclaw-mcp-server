/**
 * MCP协议处理器
 * 处理MCP协议的各种请求
 */

import {
  CallToolRequest,
  ListToolsResult,
  CallToolResult,
  ListResourcesResult,
  ReadResourceRequest,
  ReadResourceResult,
  ListPromptsResult,
  GetPromptRequest,
  GetPromptResult,
} from '@modelcontextprotocol/sdk/types.js';

import { Logger } from '../../utils/Logger';
import { ToolRegistry } from './ToolRegistry';
import { ResourceRegistry } from './ResourceRegistry';

/**
 * 协议处理器类
 */
export class ProtocolHandler {
  private toolRegistry: ToolRegistry;
  private resourceRegistry: ResourceRegistry;
  private logger: Logger;

  constructor(toolRegistry: ToolRegistry, resourceRegistry: ResourceRegistry, logger: Logger) {
    this.toolRegistry = toolRegistry;
    this.resourceRegistry = resourceRegistry;
    this.logger = logger;
  }

  /**
   * 处理列出工具请求
   */
  public async handleListTools(): Promise<ListToolsResult> {
    this.logger.debug('处理列出工具请求');

    const tools = this.toolRegistry.getAllTools();

    return {
      tools: tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      })),
    };
  }

  /**
   * 处理调用工具请求
   */
  public async handleCallTool(request: CallToolRequest): Promise<CallToolResult> {
    const { name, arguments: args } = request.params;

    this.logger.debug('处理调用工具请求', {
      tool: name,
      args,
    });

    try {
      const result = await this.toolRegistry.callTool(name, args || {});

      return {
        content: result.content,
      };
    } catch (error) {
      this.logger.error('工具调用失败', {
        tool: name,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }

  /**
   * 处理列出资源请求
   */
  public async handleListResources(): Promise<ListResourcesResult> {
    this.logger.debug('处理列出资源请求');

    const resources = this.resourceRegistry.getAllResources();

    return {
      resources: resources.map(resource => ({
        uri: resource.uri,
        name: resource.name,
        description: resource.description,
        mimeType: resource.mimeType,
      })),
    };
  }

  /**
   * 处理读取资源请求
   */
  public async handleReadResource(request: ReadResourceRequest): Promise<ReadResourceResult> {
    const { uri } = request.params;

    this.logger.debug('处理读取资源请求', { uri });

    try {
      const result = await this.resourceRegistry.readResource(uri);

      return {
        contents: result.contents,
      };
    } catch (error) {
      this.logger.error('资源读取失败', {
        uri,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }

  /**
   * 处理列出提示词请求
   * 注意：当前版本暂不支持提示词功能，返回空列表
   */
  public async handleListPrompts(): Promise<ListPromptsResult> {
    this.logger.debug('处理列出提示词请求');

    // 当前版本暂不支持提示词功能
    return {
      prompts: [],
    };
  }

  /**
   * 处理获取提示词请求
   * 注意：当前版本暂不支持提示词功能
   */
  public async handleGetPrompt(request: GetPromptRequest): Promise<GetPromptResult> {
    const { name } = request.params;

    this.logger.debug('处理获取提示词请求', { name });

    // 当前版本暂不支持提示词功能
    throw new Error(`提示词 "${name}" 未找到。提示词功能在当前版本中暂不可用。`);
  }

  /**
   * 获取处理器统计信息
   */
  public getStats(): {
    toolCount: number;
    resourceCount: number;
  } {
    return {
      toolCount: this.toolRegistry.getToolCount(),
      resourceCount: this.resourceRegistry.getResourceCount(),
    };
  }
}
