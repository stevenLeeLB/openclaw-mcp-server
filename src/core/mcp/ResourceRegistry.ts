/**
 * 资源注册表
 * 管理MCP资源的定义和访问
 */

import { Logger } from '../../utils/Logger';

/**
 * 资源定义接口
 */
export interface ResourceDefinition {
  /** 资源URI */
  uri: string;
  /** 资源名称 */
  name: string;
  /** 资源描述 */
  description: string;
  /** MIME类型 */
  mimeType: string;
  /** 资源处理器函数 */
  handler: () => Promise<{
    contents: Array<{
      uri: string;
      mimeType: string;
      text: string;
    }>;
  }>;
}

/**
 * 资源注册表类
 */
export class ResourceRegistry {
  private resources: Map<string, ResourceDefinition> = new Map();
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * 注册资源
   */
  public registerResource(resource: ResourceDefinition): void {
    if (this.resources.has(resource.uri)) {
      this.logger.warn(`资源 "${resource.uri}" 已存在，将被覆盖`);
    }

    this.resources.set(resource.uri, resource);
    this.logger.debug(`注册资源: ${resource.uri}`, {
      name: resource.name,
      mimeType: resource.mimeType,
    });
  }

  /**
   * 批量注册资源
   */
  public registerResources(resources: ResourceDefinition[]): void {
    resources.forEach(resource => this.registerResource(resource));
    this.logger.info(`批量注册了 ${resources.length} 个资源`);
  }

  /**
   * 取消注册资源
   */
  public unregisterResource(uri: string): boolean {
    const existed = this.resources.delete(uri);
    if (existed) {
      this.logger.debug(`取消注册资源: ${uri}`);
    }
    return existed;
  }

  /**
   * 获取资源定义
   */
  public getResource(uri: string): ResourceDefinition | undefined {
    return this.resources.get(uri);
  }

  /**
   * 获取所有资源定义
   */
  public getAllResources(): ResourceDefinition[] {
    return Array.from(this.resources.values());
  }

  /**
   * 获取资源数量
   */
  public getResourceCount(): number {
    return this.resources.size;
  }

  /**
   * 读取资源
   */
  public async readResource(uri: string): Promise<{
    contents: Array<{
      uri: string;
      mimeType: string;
      text: string;
    }>;
  }> {
    const resource = this.getResource(uri);

    if (!resource) {
      throw new Error(`资源 "${uri}" 未找到`);
    }

    this.logger.debug(`读取资源: ${uri}`);

    try {
      // 执行资源处理器
      const result = await resource.handler();

      // 确保结果中包含正确的URI
      if (result.contents.length > 0) {
        result.contents[0].uri = uri;
      }

      this.logger.debug(`资源读取成功: ${uri}`);
      return result;
    } catch (error) {
      this.logger.error(`资源读取失败: ${uri}`, error);
      throw error;
    }
  }

  /**
   * 清空所有资源
   */
  public clear(): void {
    const count = this.resources.size;
    this.resources.clear();
    this.logger.info(`清空了 ${count} 个资源`);
  }

  /**
   * 获取资源URI列表
   */
  public getResourceUris(): string[] {
    return Array.from(this.resources.keys());
  }

  /**
   * 检查资源是否存在
   */
  public hasResource(uri: string): boolean {
    return this.resources.has(uri);
  }

  /**
   * 根据前缀搜索资源
   */
  public searchResourcesByPrefix(prefix: string): ResourceDefinition[] {
    const results: ResourceDefinition[] = [];

    for (const [uri, resource] of this.resources.entries()) {
      if (uri.startsWith(prefix)) {
        results.push(resource);
      }
    }

    return results;
  }

  /**
   * 根据名称搜索资源
   */
  public searchResourcesByName(name: string): ResourceDefinition[] {
    const results: ResourceDefinition[] = [];
    const searchTerm = name.toLowerCase();

    for (const resource of this.resources.values()) {
      if (
        resource.name.toLowerCase().includes(searchTerm) ||
        resource.description.toLowerCase().includes(searchTerm)
      ) {
        results.push(resource);
      }
    }

    return results;
  }

  /**
   * 验证资源URI格式
   */
  public static isValidUri(uri: string): boolean {
    // 简单的URI格式验证
    // MCP资源URI通常以 mcp:// 开头
    if (!uri.startsWith('mcp://')) {
      return false;
    }

    // 检查是否有有效的路径
    const parts = uri.split('://')[1];
    if (!parts || parts.trim() === '') {
      return false;
    }

    return true;
  }

  /**
   * 创建标准MCP资源URI
   */
  public static createMcpUri(domain: string, path: string): string {
    // 清理路径
    const cleanPath = path.replace(/^\/+|\/+$/g, '');
    return `mcp://${domain}/${cleanPath}`;
  }
}
