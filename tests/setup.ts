/**
 * Jest测试设置文件
 */

// 设置测试环境变量
process.env.NODE_ENV = 'test';
process.env.PORT = '0'; // 使用随机端口
process.env.LOG_LEVEL = 'error';

// 全局测试超时
jest.setTimeout(10000);

// 清理控制台输出
beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'info').mockImplementation(() => {});
  jest.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

// 全局测试后清理
afterAll(async () => {
  // 等待所有异步操作完成
  await new Promise(resolve => setTimeout(resolve, 100));
});