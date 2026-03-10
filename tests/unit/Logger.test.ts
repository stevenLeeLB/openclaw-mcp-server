/**
 * 日志工具单元测试
 */

import { Logger, LogLevel } from '../../src/utils/Logger';

describe('Logger', () => {
  let logger: Logger;
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    logger = new Logger('TestModule', LogLevel.DEBUG);
    consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  test('应该正确初始化', () => {
    expect(logger).toBeInstanceOf(Logger);
  });

  test('应该记录调试信息', () => {
    logger.debug('测试调试信息', { key: 'value' });
    expect(consoleSpy).toHaveBeenCalled();
  });

  test('应该记录信息', () => {
    logger.info('测试信息', { key: 'value' });
    expect(consoleSpy).toHaveBeenCalled();
  });

  test('应该记录警告', () => {
    logger.warn('测试警告', { key: 'value' });
    expect(consoleSpy).toHaveBeenCalled();
  });

  test('应该记录错误', () => {
    logger.error('测试错误', { key: 'value' });
    expect(consoleSpy).toHaveBeenCalled();
  });

  test('应该根据日志级别过滤', () => {
    const infoLogger = new Logger('TestModule', LogLevel.INFO);
    infoLogger.debug('这条调试信息不应该被记录');
    expect(consoleSpy).not.toHaveBeenCalled();
  });

  test('应该设置日志级别', () => {
    logger.setLevel(LogLevel.ERROR);
    logger.info('这条信息不应该被记录');
    expect(consoleSpy).not.toHaveBeenCalled();
  });
});