const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const androidDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

const iconSizes = [
  { folder: 'mipmap-mdpi',    size: 48  },
  { folder: 'mipmap-hdpi',    size: 72  },
  { folder: 'mipmap-xhdpi',   size: 96  },
  { folder: 'mipmap-xxhdpi',  size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 },
];

const splashSizes = [
  { folder: 'drawable-port-mdpi',    w: 320,  h: 480  },
  { folder: 'drawable-port-hdpi',    w: 480,  h: 800  },
  { folder: 'drawable-port-xhdpi',   w: 720,  h: 1280 },
  { folder: 'drawable-port-xxhdpi',  w: 960,  h: 1600 },
  { folder: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  { folder: 'drawable-land-mdpi',    w: 480,  h: 320  },
  { folder: 'drawable-land-hdpi',    w: 800,  h: 480  },
  { folder: 'drawable-land-xhdpi',   w: 1280, h: 720  },
  { folder: 'drawable-land-xxhdpi',  w: 1600, h: 960  },
  { folder: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
  { folder: 'drawable',              w: 1920, h: 1920 },
];

const iconSvg = fs.readFileSync(path.join(__dirname, 'icon.svg'));
const splashSvg = fs.readFileSync(path.join(__dirname, 'splash.svg'));

async function generate() {
  // Generate icons
  for (const { folder, size } of iconSizes) {
    const dir = path.join(androidDir, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    await sharp(iconSvg).resize(size, size).png().toFile(path.join(dir, 'ic_launcher.png'));
    await sharp(iconSvg).resize(size, size).png().toFile(path.join(dir, 'ic_launcher_round.png'));
    console.log(`✓ icon ${size}x${size} → ${folder}`);
  }

  // Also save 1024x1024 source icon
  await sharp(iconSvg).resize(1024, 1024).png().toFile(path.join(__dirname, 'icon.png'));
  console.log('✓ icon.png (1024x1024) saved');

  // Generate splash screens
  for (const { folder, w, h } of splashSizes) {
    const dir = path.join(androidDir, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    await sharp(splashSvg).resize(w, h, { fit: 'cover' }).png().toFile(path.join(dir, 'splash.png'));
    console.log(`✓ splash ${w}x${h} → ${folder}`);
  }

  console.log('\nAll icons and splash screens generated!');
}

generate().catch(console.error);
