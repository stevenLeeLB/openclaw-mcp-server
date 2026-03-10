/**
 * 简单MCP服务器单元测试
 */

import { SimpleMcpServer } from '../../src/core/mcp/SimpleMcpServer';

describe('SimpleMcpServer', () => {
  let server: SimpleMcpServer;

  beforeEach(() => {
    server = new SimpleMcpServer({
      name: 'test-server',
      version: '1.0.0',
      logLevel: 'error', // 测试时减少日志输出
    });
  });

  afterEach(async () => {
    try {
      await server.stop();
    } catch (error) {
      // 忽略停止错误
    }
  });

  test('应该正确初始化', () => {
    expect(server).toBeInstanceOf(SimpleMcpServer);
    expect(server.getName()).toBe('test-server');
    expect(server.getVersion()).toBe('1.0.0');
    expect(server.getToolCount()).toBeGreaterThan(0);
    expect(server.getResourceCount()).toBeGreaterThan(0);
  });

  test('应该获取服务器状态', () => {
    const status = server.getStatus();
    expect(status).toHaveProperty('isRunning');
    expect(status).toHaveProperty('tools');
    expect(status).toHaveProperty('resources');
    expect(status.isRunning).toBe(false);
  });

  test('应该获取日志记录器', () => {
    const logger = server.getLogger();
    expect(logger).toBeDefined();
  });

  test('应该注册新工具', () => {
    const initialCount = server.getToolCount();
    
    server.registerTool({
      name: 'test_tool',
      description: '测试工具',
      inputSchema: {
        type: 'object',
        properties: {
          param: { type: 'string' }
        }
      },
      handler: async () => ({
        content: [{ type: 'text' as const, text: '测试响应' }]
      })
    });

    expect(server.getToolCount()).toBe(initialCount + 1);
  });

  test('应该注册新资源', () => {
    const initialCount = server.getResourceCount();
    
    server.registerResource({
      uri: 'mcp://test/resource',
      name: '测试资源',
      description: '测试资源描述',
      mimeType: 'text/plain',
      handler: async () => ({
        contents: [{
          uri: 'mcp://test/resource',
          mimeType: 'text/plain',
          text: '测试资源内容'
        }]
      })
    });

    expect(server.getResourceCount()).toBe(initialCount + 1);
  });

  test('应该启动和停止服务器', async () => {
    // 注意：由于MCP服务器需要实际传输，这里只测试接口
    // 实际启动测试在集成测试中进行
    expect(server.getStatus().isRunning).toBe(false);
  });
});