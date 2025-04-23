// vercel-build.js - Simple script to run after build for Vercel
const fs = require('fs');
const path = require('path');

// Make sure the dist directory exists
if (!fs.existsSync('dist')) {
  console.error('Error: dist directory does not exist');
  process.exit(1);
}

// Copy index.html to 200.html for SPA routing
try {
  fs.copyFileSync(
    path.join('dist', 'index.html'),
    path.join('dist', '200.html')
  );
  console.log('Successfully copied index.html to 200.html');
} catch (err) {
  console.error('Error copying index.html:', err);
}

// Create a simple _redirects file for Vercel
try {
  fs.writeFileSync(path.join('dist', '_redirects'), '/* /index.html 200');
  console.log('Successfully created _redirects file');
} catch (err) {
  console.error('Error creating _redirects file:', err);
}

console.log('Post-build script completed successfully.');
