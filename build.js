const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const output = path.join(root, 'dist');

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'assets'), { recursive: true });

for (const file of ['index.html', 'gallery.html', 'styles.css', 'script.js', 'gallery.js']) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}

fs.copyFileSync(path.join(root, 'assets', 'logo.jpg'), path.join(output, 'assets', 'logo.jpg'));
