const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src');

function walk(dir) {
  let files = [];
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      files = files.concat(walk(full));
    } else if (/\.(tsx|ts|jsx|js|css)$/.test(item)) {
      files.push(full);
    }
  }
  return files;
}

const files = walk(srcDir);
let totalReplacements = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes('#E05638') || content.includes('#e05638')) {
    const newContent = content.replace(/#E05638/gi, '#C9452A');
    fs.writeFileSync(file, newContent, 'utf8');
    const count = (content.match(/#E05638/gi) || []).length;
    totalReplacements += count;
    console.log(`Updated ${path.relative(srcDir, file)} (${count} occurrences)`);
  }
}

console.log(`Replaced ${totalReplacements} occurrences of #E05638 with #C9452A.`);
