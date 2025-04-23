const fs = require('fs');
const path = require('path');

if (!fs.existsSync('dist')) {
  process.exit(1);
}

try {
  fs.copyFileSync(
    path.join('dist', 'index.html'),
    path.join('dist', '200.html')
  );
} catch (err) {}

try {
  fs.writeFileSync(path.join('dist', '_redirects'), '/* /index.html 200');
} catch (err) {}

try {
  if (fs.existsSync('dist-vercel.json')) {
    fs.copyFileSync('dist-vercel.json', path.join('dist', 'vercel.json'));
  } else {
    const vercelConfig = {
      rewrites: [{ source: '/(.*)', destination: '/index.html' }],
      trailingSlash: false,
    };

    fs.writeFileSync(
      path.join('dist', 'vercel.json'),
      JSON.stringify(vercelConfig, null, 2)
    );
  }
} catch (err) {}
