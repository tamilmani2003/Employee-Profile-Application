const fs = require('fs');
const path = require('path');

// 1024x1024 SVG icon for Employee Profile app
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4f46e5"/>
      <stop offset="100%" style="stop-color:#7c3aed"/>
    </linearGradient>
    <linearGradient id="bg2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1"/>
      <stop offset="100%" style="stop-color:#8b5cf6"/>
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect width="1024" height="1024" rx="200" fill="url(#bg)"/>
  <!-- Subtle pattern circle -->
  <circle cx="900" cy="150" r="300" fill="white" opacity="0.05"/>
  <circle cx="100" cy="900" r="250" fill="white" opacity="0.05"/>
  <!-- Person avatar circle -->
  <circle cx="512" cy="360" r="160" fill="white" opacity="0.95"/>
  <!-- Person head -->
  <circle cx="512" cy="310" r="85" fill="#4f46e5"/>
  <!-- Person body -->
  <ellipse cx="512" cy="460" rx="105" ry="80" fill="#4f46e5"/>
  <!-- Bottom card / briefcase shape -->
  <rect x="180" y="570" width="664" height="280" rx="40" fill="white" opacity="0.15"/>
  <!-- Lines representing employee info -->
  <rect x="240" y="620" width="200" height="22" rx="11" fill="white" opacity="0.9"/>
  <rect x="240" y="662" width="140" height="16" rx="8" fill="white" opacity="0.6"/>
  <rect x="240" y="698" width="170" height="16" rx="8" fill="white" opacity="0.6"/>
  <!-- Badge/check icon on right -->
  <circle cx="750" cy="670" r="60" fill="white" opacity="0.2"/>
  <circle cx="750" cy="670" r="45" fill="#10b981"/>
  <polyline points="728,670 744,686 775,652" fill="none" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

// 2732x2732 SVG splash screen
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <defs>
    <linearGradient id="splashBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4f46e5"/>
      <stop offset="100%" style="stop-color:#7c3aed"/>
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect width="2732" height="2732" fill="url(#splashBg)"/>
  <!-- Decorative circles -->
  <circle cx="2500" cy="400" r="700" fill="white" opacity="0.05"/>
  <circle cx="300" cy="2400" r="600" fill="white" opacity="0.05"/>
  <!-- Center icon -->
  <!-- Person avatar circle -->
  <circle cx="1366" cy="1200" r="280" fill="white" opacity="0.95"/>
  <circle cx="1366" cy="1110" r="150" fill="#4f46e5"/>
  <ellipse cx="1366" cy="1350" rx="185" ry="140" fill="#4f46e5"/>
  <!-- App name -->
  <text x="1366" y="1620" font-family="Arial, sans-serif" font-size="120" font-weight="bold" fill="white" text-anchor="middle">Employee</text>
  <text x="1366" y="1760" font-family="Arial, sans-serif" font-size="120" font-weight="bold" fill="white" text-anchor="middle">Portal</text>
  <!-- Tagline -->
  <text x="1366" y="1860" font-family="Arial, sans-serif" font-size="60" fill="white" opacity="0.7" text-anchor="middle">Manage your team</text>
</svg>`;

fs.writeFileSync(path.join(__dirname, 'icon.svg'), iconSvg);
fs.writeFileSync(path.join(__dirname, 'splash.svg'), splashSvg);
console.log('SVG files created!');
