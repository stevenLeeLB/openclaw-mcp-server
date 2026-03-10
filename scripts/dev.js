#!/usr/bin/env node

/**
 * 开发脚本
 * 用于开发环境的热重载和调试
 */

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');

// 检查是否安装了chokidar
try {
  require.resolve('chokidar');
} catch {
  console.error('❌ 请先安装chokidar: npm install --save-dev chokidar');
  process.exit(1);
}

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log('red', `❌ ${message}`);
}

function success(message) {
  log('green', `✅ ${message}`);
}

function info(message) {
  log('blue', `ℹ️  ${message}`);
}

function warn(message) {
  log('yellow', `⚠️  ${message}`);
}

class DevelopmentServer {
  constructor() {
    this.serverProcess = null;
    this.isRestarting = false;
    this.watcher = null;
    this.restartTimeout = null;
  }

  start() {
    console.log('\n' + '='.repeat(60));
    log('cyan', '🚀 Java+AI电子书 MCP Server - 开发服务器');
    console.log('='.repeat(60) + '\n');
    
    this.setupSignalHandlers();
    this.startFileWatcher();
    this.startServer();
    
    this.showHelp();
  }

  setupSignalHandlers() {
    // 处理Ctrl+C
    process.on('SIGINT', () => {
      info('收到关闭信号，正在清理...');
      this.cleanup();
      process.exit(0);
    });

    // 处理其他关闭信号
    process.on('SIGTERM', () => {
      info('收到终止信号，正在清理...');
      this.cleanup();
      process.exit(0);
    });
  }

  startFileWatcher() {
    info('启动文件监视器...');
    
    this.watcher = chokidar.watch([
      'src/**/*.ts',
      'src/**/*.json',
      'src/**/*.md'
    ], {
      ignored: /(^|[/\\])\../, // 忽略隐藏文件
      persistent: true,
      ignoreInitial: true
    });

    this.watcher
      .on('add', path => this.onFileChange('添加', path))
      .on('change', path => this.onFileChange('修改', path))
      .on('unlink', path => this.onFileChange('删除', path))
      .on('error', error => this.onWatcherError(error));

    success('文件监视器已启动');
  }

  onFileChange(event, filePath) {
    // 忽略特定文件类型
    if (filePath.endsWith('.test.ts') || filePath.endsWith('.spec.ts')) {
      return;
    }

    info(`文件${event}: ${filePath}`);
    
    // 防抖重启
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
    }
    
    this.restartTimeout = setTimeout(() => {
      this.restartServer();
    }, 500); // 500ms防抖
  }

  onWatcherError(error) {
    error(`文件监视器错误: ${error.message}`);
  }

  startServer() {
    if (this.isRestarting) {
      return;
    }

    info('启动开发服务器...');
    
    // 使用ts-node运行TypeScript代码
    this.serverProcess = spawn('npx', ['ts-node', 'src/index.ts'], {
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        NODE_ENV: 'development'
      }
    });

    this.serverProcess.on('error', (err) => {
      error(`服务器启动失败: ${err.message}`);
    });

    this.serverProcess.on('exit', (code, signal) => {
      if (!this.isRestarting) {
        if (code !== 0) {
          error(`服务器异常退出，代码: ${code}, 信号: ${signal}`);
          this.showRestartMessage();
        } else {
          info('服务器正常退出');
        }
      }
    });

    success('开发服务器已启动');
  }

  restartServer() {
    if (this.isRestarting) {
      return;
    }

    this.isRestarting = true;
    info('重启服务器...');
    
    // 先停止当前服务器
    if (this.serverProcess && !this.serverProcess.killed) {
      this.serverProcess.kill('SIGTERM');
    }
    
    // 等待进程完全停止
    setTimeout(() => {
      this.startServer();
      this.isRestarting = false;
    }, 1000);
  }

  showRestartMessage() {
    console.log('\n' + '-'.repeat(40));
    warn('服务器崩溃，等待文件更改以自动重启...');
    warn('或者按 R 键手动重启');
    console.log('-'.repeat(40) + '\n');
  }

  showHelp() {
    console.log('\n' + '='.repeat(60));
    log('magenta', '📋 开发服务器命令');
    console.log('='.repeat(60));
    
    console.log('\n🛠️  可用命令:');
    console.log('  R          - 手动重启服务器');
    console.log('  C          - 清除控制台');
    console.log('  L          - 显示最近日志');
    console.log('  T          - 运行测试');
    console.log('  B          - 运行构建');
    console.log('  H          - 显示帮助');
    console.log('  Ctrl+C     - 停止服务器');
    
    console.log('\n📁 监视的文件:');
    console.log('  • src/**/*.ts');
    console.log('  • src/**/*.json');
    console.log('  • src/**/*.md');
    
    console.log('\n🔧 开发工具:');
    console.log('  • TypeScript实时编译');
    console.log('  • 文件更改热重载');
    console.log('  • 自动错误恢复');
    
    console.log('\n' + '='.repeat(60));
    
    // 设置键盘监听
    this.setupKeyboardListeners();
  }

  setupKeyboardListeners() {
    const stdin = process.stdin;
    
    if (stdin.isTTY) {
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding('utf8');
      
      stdin.on('data', (key) => {
        // Ctrl+C 已经在SIGINT中处理
        if (key === '\u0003') {
          return;
        }
        
        switch (key.toLowerCase()) {
          case 'r':
            info('手动重启服务器...');
            this.restartServer();
            break;
            
          case 'c':
            console.clear();
            this.showHelp();
            break;
            
          case 'l':
            this.showRecentLogs();
            break;
            
          case 't':
            this.runTests();
            break;
            
          case 'b':
            this.runBuild();
            break;
            
          case 'h':
            this.showHelp();
            break;
        }
      });
    }
  }

  showRecentLogs() {
    info('显示最近日志...');
    // 这里可以添加日志显示逻辑
    console.log('日志功能待实现...');
  }

  runTests() {
    info('运行测试...');
    try {
      execSync('npm test', { stdio: 'inherit' });
    } catch (err) {
      error('测试运行失败');
    }
  }

  runBuild() {
    info('运行构建...');
    try {
      execSync('npm run build', { stdio: 'inherit' });
    } catch (err) {
      error('构建失败');
    }
  }

  cleanup() {
    info('清理资源...');
    
    // 清除定时器
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
    }
    
    // 停止文件监视器
    if (this.watcher) {
      this.watcher.close();
    }
    
    // 停止服务器进程
    if (this.serverProcess && !this.serverProcess.killed) {
      this.serverProcess.kill('SIGTERM');
    }
    
    success('资源清理完成');
  }
}

// 启动开发服务器
if (require.main === module) {
  const devServer = new DevelopmentServer();
  
  // 错误处理
  process.on('uncaughtException', (err) => {
    error(`未捕获的异常: ${err.message}`);
    console.error(err.stack);
    devServer.cleanup();
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    error(`未处理的Promise拒绝: ${reason}`);
    devServer.cleanup();
    process.exit(1);
  });

  devServer.start();
}

module.exports = { DevelopmentServer };