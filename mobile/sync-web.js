#!/usr/bin/env node
/** 把 webui 同步到 Capacitor 的 www 目录，保证桌面与手机使用同一套界面。 */
const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', 'webui');
const dest = path.resolve(__dirname, 'www');

if (!fs.existsSync(src)) {
  console.error('找不到 webui 目录：' + src);
  process.exit(1);
}
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });
console.log('webui → mobile/www 同步完成');
