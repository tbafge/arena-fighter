// Helper: serve locally compiled Tailwind in place of the blocked CDN script
const fs = require('fs');
module.exports = async (page) => {
  const css = fs.readFileSync(require('path').join(__dirname, 'tailwind/tw.css'), 'utf8');
  const js = `(function(){var s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})();`;
  await page.route(/cdn\.tailwindcss\.com/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: js }));
};
