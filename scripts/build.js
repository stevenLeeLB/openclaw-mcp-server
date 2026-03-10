#!/usr/bin/env node

/**
 * 构建脚本
 * 用于构建TypeScript项目
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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

function runCommand(command, description) {
  info(`正在执行: ${description}`);
  try {
    execSync(command, { stdio: 'inherit' });
    success(`${description} 完成`);
    return true;
  } catch (err) {
    error(`${description} 失败: ${err.message}`);
    return false;
  }
}

function checkFileExists(filePath) {
  return fs.existsSync(filePath);
}

function createDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    info(`创建目录: ${dirPath}`);
  }
}

function cleanDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
    info(`清理目录: ${dirPath}`);
  }
  createDirectory(dirPath);
}

function copyFiles(sourceDir, targetDir, pattern = '**/*') {
  if (!fs.existsSync(sourceDir)) {
    warn(`源目录不存在: ${sourceDir}`);
    return;
  }
  
  // 这里可以使用更复杂的文件复制逻辑
  // 目前只是简单的占位符
  info(`复制文件从 ${sourceDir} 到 ${targetDir}`);
}

async function main() {
  console.log('\n' + '='.repeat(60));
  log('cyan', '🚀 Java+AI电子书 MCP Server - 构建脚本');
  console.log('='.repeat(60) + '\n');
  
  // 检查必要文件
  info('检查项目文件...');
  const requiredFiles = [
    'package.json',
    'tsconfig.json',
    'src/index.ts'
  ];
  
  let allFilesExist = true;
  for (const file of requiredFiles) {
    if (checkFileExists(file)) {
      success(`找到文件: ${file}`);
    } else {
      error(`缺少文件: ${file}`);
      allFilesExist = false;
    }
  }
  
  if (!allFilesExist) {
    error('缺少必要文件，构建终止');
    process.exit(1);
  }
  
  // 读取package.json
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  info(`项目: ${packageJson.name} v${packageJson.version}`);
  
  // 清理构建目录
  cleanDirectory('dist');
  
  // 运行TypeScript编译
  if (!runCommand('npx tsc', 'TypeScript编译')) {
    process.exit(1);
  }
  
  // 复制非TypeScript文件
  info('复制资源文件...');
  
  // 复制package.json（排除devDependencies）
  const { devDependencies, scripts, ...prodPackageJson } = packageJson;
  const distPackageJson = {
    ...prodPackageJson,
    scripts: {
      start: 'node index.js'
    },
    devDependencies: undefined
  };
  
  fs.writeFileSync(
    'dist/package.json',
    JSON.stringify(distPackageJson, null, 2)
  );
  success('生成生产环境 package.json');
  
  // 复制README.md
  if (checkFileExists('README.md')) {
    fs.copyFileSync('README.md', 'dist/README.md');
    success('复制 README.md');
  }
  
  // 复制LICENSE
  if (checkFileExists('LICENSE')) {
    fs.copyFileSync('LICENSE', 'dist/LICENSE');
    success('复制 LICENSE');
  }
  
  // 复制环境变量示例
  if (checkFileExists('.env.example')) {
    fs.copyFileSync('.env.example', 'dist/.env.example');
    success('复制 .env.example');
  }
  
  // 验证构建结果
  info('验证构建结果...');
  const requiredOutputFiles = [
    'dist/index.js',
    'dist/package.json'
  ];
  
  let buildSuccessful = true;
  for (const file of requiredOutputFiles) {
    if (checkFileExists(file)) {
      const stats = fs.statSync(file);
      success(`${file} (${Math.round(stats.size / 1024)} KB)`);
    } else {
      error(`构建输出缺少文件: ${file}`);
      buildSuccessful = false;
    }
  }
  
  if (buildSuccessful) {
    console.log('\n' + '='.repeat(60));
    success('🎉 构建成功完成！');
    console.log('='.repeat(60));
    
    // 显示构建信息
    const distIndex = fs.readFileSync('dist/index.js', 'utf8');
    const lines = distIndex.split('\n').length;
    const size = fs.statSync('dist/index.js').size;
    
    console.log('\n📊 构建统计:');
    console.log(`  - 输出目录: dist/`);
    console.log(`  - 主文件大小: ${Math.round(size / 1024)} KB`);
    console.log(`  - 代码行数: ${lines}`);
    console.log(`  - 版本: ${packageJson.version}`);
    
    console.log('\n🚀 启动命令:');
    console.log('  cd dist && npm start');
    
    console.log('\n📦 发布准备:');
    console.log('  1. 检查 dist/ 目录内容');
    console.log('  2. 更新版本号: npm version patch|minor|major');
    console.log('  3. 发布到npm: npm publish');
  } else {
    console.log('\n' + '='.repeat(60));
    error('构建失败，请检查错误信息');
    console.log('='.repeat(60));
    process.exit(1);
  }
}

// 错误处理
process.on('uncaughtException', (err) => {
  error(`未捕获的异常: ${err.message}`);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  error(`未处理的Promise拒绝: ${reason}`);
  process.exit(1);
});

// 运行主函数
if (require.main === module) {
  main().catch(err => {
    error(`脚本执行失败: ${err.message}`);
    console.error(err.stack);
    process.exit(1);
  });
}

module.exports = { main };