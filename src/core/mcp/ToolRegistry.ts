/**
 * 工具注册表
 * 管理MCP工具的定义和调用
 */

import { Logger } from '../../utils/Logger';

/**
 * 工具定义接口
 */
export interface ToolDefinition {
  /** 工具名称 */
  name: string;
  /** 工具描述 */
  description: string;
  /** 输入参数模式 */
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  /** 工具处理器函数 */
  handler: (args: any) => Promise<{
    content: Array<
      | {
          type: 'text';
          text: string;
        }
      | {
          type: 'image';
          data: string;
          mimeType: string;
        }
    >;
  }>;
}

/**
 * 工具注册表类
 */
export class ToolRegistry {
  private tools: Map<string, ToolDefinition> = new Map();
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * 注册工具
   */
  public registerTool(tool: ToolDefinition): void {
    if (this.tools.has(tool.name)) {
      this.logger.warn(`工具 "${tool.name}" 已存在，将被覆盖`);
    }

    this.tools.set(tool.name, tool);
    this.logger.debug(`注册工具: ${tool.name}`, { description: tool.description });
  }

  /**
   * 批量注册工具
   */
  public registerTools(tools: ToolDefinition[]): void {
    tools.forEach(tool => this.registerTool(tool));
    this.logger.info(`批量注册了 ${tools.length} 个工具`);
  }

  /**
   * 取消注册工具
   */
  public unregisterTool(name: string): boolean {
    const existed = this.tools.delete(name);
    if (existed) {
      this.logger.debug(`取消注册工具: ${name}`);
    }
    return existed;
  }

  /**
   * 获取工具定义
   */
  public getTool(name: string): ToolDefinition | undefined {
    return this.tools.get(name);
  }

  /**
   * 获取所有工具定义
   */
  public getAllTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  /**
   * 获取工具数量
   */
  public getToolCount(): number {
    return this.tools.size;
  }

  /**
   * 调用工具
   */
  public async callTool(
    name: string,
    args: any
  ): Promise<{
    content: Array<
      | {
          type: 'text';
          text: string;
        }
      | {
          type: 'image';
          data: string;
          mimeType: string;
        }
    >;
  }> {
    const tool = this.getTool(name);

    if (!tool) {
      throw new Error(`工具 "${name}" 未找到`);
    }

    this.logger.debug(`调用工具: ${name}`, { args });

    try {
      // 验证参数
      this.validateToolArguments(tool, args);

      // 执行工具处理器
      const result = await tool.handler(args);

      this.logger.debug(`工具调用成功: ${name}`);
      return result;
    } catch (error) {
      this.logger.error(`工具调用失败: ${name}`, error);
      throw error;
    }
  }

  /**
   * 验证工具参数
   */
  private validateToolArguments(tool: ToolDefinition, args: any): void {
    // 检查参数类型
    if (args !== null && typeof args !== 'object') {
      throw new Error(`工具 "${tool.name}" 的参数必须是对象`);
    }

    const inputSchema = tool.inputSchema;

    // 检查必需参数
    if (inputSchema.required) {
      for (const requiredParam of inputSchema.required) {
        if (!args || args[requiredParam] === undefined) {
          throw new Error(`工具 "${tool.name}" 缺少必需参数: ${requiredParam}`);
        }
      }
    }

    // 检查参数属性
    if (args && inputSchema.properties) {
      for (const [paramName, paramValue] of Object.entries(args)) {
        const paramSchema = inputSchema.properties[paramName];

        if (!paramSchema) {
          this.logger.warn(`工具 "${tool.name}" 接收到未知参数: ${paramName}`);
          continue;
        }

        // 简单的类型检查（可以根据需要扩展）
        this.validateParameterType(paramName, paramValue, paramSchema);
      }
    }
  }

  /**
   * 验证参数类型
   */
  private validateParameterType(paramName: string, value: any, schema: any): void {
    const expectedType = schema.type;

    switch (expectedType) {
      case 'string':
        if (typeof value !== 'string') {
          throw new Error(`参数 "${paramName}" 应该是字符串类型`);
        }
        break;

      case 'number':
      case 'integer':
        if (typeof value !== 'number') {
          throw new Error(`参数 "${paramName}" 应该是数字类型`);
        }
        break;

      case 'boolean':
        if (typeof value !== 'boolean') {
          throw new Error(`参数 "${paramName}" 应该是布尔类型`);
        }
        break;

      case 'array':
        if (!Array.isArray(value)) {
          throw new Error(`参数 "${paramName}" 应该是数组类型`);
        }
        break;

      case 'object':
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          throw new Error(`参数 "${paramName}" 应该是对象类型`);
        }
        break;

      default:
        // 对于复杂类型，跳过详细验证
        break;
    }
  }

  /**
   * 清空所有工具
   */
  public clear(): void {
    const count = this.tools.size;
    this.tools.clear();
    this.logger.info(`清空了 ${count} 个工具`);
  }

  /**
   * 获取工具名称列表
   */
  public getToolNames(): string[] {
    return Array.from(this.tools.keys());
  }

  /**
   * 检查工具是否存在
   */
  public hasTool(name: string): boolean {
    return this.tools.has(name);
  }
}
