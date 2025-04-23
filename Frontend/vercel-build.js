// vercel-build.js - Simple script to run after build for Vercel
const fs = require('fs');
const path = require('path');

// Make sure the dist directory exists
if (!fs.existsSync('dist')) {
  process.exit(1);
}

// Copy index.html to 200.html for SPA routing
try {
  fs.copyFileSync(
    path.join('dist', 'index.html'),
    path.join('dist', '200.html')
  );
} catch (err) {}

//  simple _redirects file for Vercel
try {
  fs.writeFileSync(path.join('dist', '_redirects'), '/* /index.html 200');
} catch (err) {}
