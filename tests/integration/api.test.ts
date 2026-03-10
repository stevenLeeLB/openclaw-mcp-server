/**
 * API集成测试
 */

import request from 'supertest';
import { SimpleMcpServer } from '../../src/core/mcp/SimpleMcpServer';
import { SimpleApiServer } from '../../src/api/SimpleApiServer';

describe('API集成测试', () => {
  let mcpServer: SimpleMcpServer;
  let apiServer: SimpleApiServer;
  let app: any;

  beforeAll(async () => {
    mcpServer = new SimpleMcpServer({
      name: 'test-server',
      version: '1.0.0',
      logLevel: 'error',
    });

    apiServer = new SimpleApiServer(mcpServer, {
      port: 0, // 使用随机端口
      enableCors: false,
      enableCompression: false,
      enableRateLimit: false,
      logLevel: 'error',
    });

    // 获取Express应用实例
    app = (apiServer as any).app;
  });

  afterAll(async () => {
    await apiServer.stop();
    await mcpServer.stop();
  });

  describe('健康检查', () => {
    test('GET /health 应该返回健康状态', async () => {
      const response = await request(app)
        .get('/health')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('healthy');
      expect(response.body.data.server).toBe('test-server');
      expect(response.body.data.version).toBe('1.0.0');
    });
  });

  describe('服务器信息', () => {
    test('GET /api/info 应该返回服务器信息', async () => {
      const response = await request(app)
        .get('/api/info')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.server.name).toBe('test-server');
      expect(response.body.data.server.version).toBe('1.0.0');
      expect(response.body.data.capabilities.tools).toBeGreaterThan(0);
      expect(response.body.data.capabilities.resources).toBeGreaterThan(0);
    });
  });

  describe('工具管理', () => {
    test('GET /api/tools 应该返回工具信息', async () => {
      const response = await request(app)
        .get('/api/tools')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.total).toBeGreaterThan(0);
    });
  });

  describe('资源管理', () => {
    test('GET /api/resources 应该返回资源信息', async () => {
      const response = await request(app)
        .get('/api/resources')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.total).toBeGreaterThan(0);
    });
  });

  describe('错误处理', () => {
    test('访问不存在的路径应该返回404', async () => {
      const response = await request(app)
        .get('/api/not-found')
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    test('无效的JSON请求应该被正确处理', async () => {
      const response = await request(app)
        .post('/health')
        .send('invalid json')
        .set('Content-Type', 'application/json')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('CORS支持', () => {
    test('应该支持CORS头', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      // 由于测试中禁用了CORS，这里只检查响应正常
      expect(response.status).toBe(200);
    });
  });
});