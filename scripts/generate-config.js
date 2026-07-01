const fs = require('fs');
const path = require('path');

const apiKey = process.env.TMDB_API_KEY;

if (!apiKey) {
  console.error('TMDB_API_KEY 환경 변수가 설정되지 않았습니다.');
  process.exit(1);
}

const configPath = path.join(__dirname, '..', 'config.js');
const content = `window.TMDB_API_KEY = ${JSON.stringify(apiKey)};\n`;

fs.writeFileSync(configPath, content, 'utf8');
console.log('config.js 생성 완료');
