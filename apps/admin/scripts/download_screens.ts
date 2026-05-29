import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const outputFilePath = path.join(
  '/Users/harsh/.gemini/antigravity-ide/brain/c91aa877-932f-426a-b106-ff52e2a1ccec/.system_generated/steps/562/output.txt'
);
const stitchDir = path.join(process.cwd(), 'stitch_screens');

if (!fs.existsSync(stitchDir)) {
  fs.mkdirSync(stitchDir, { recursive: true });
}

const data = JSON.parse(fs.readFileSync(outputFilePath, 'utf8'));

data.screens.forEach((screen: any) => {
  if (screen.htmlCode && screen.htmlCode.downloadUrl) {
    const title = screen.title.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').toLowerCase();
    const destPath = path.join(stitchDir, `${title}.html`);
    console.log(`Downloading ${screen.title} to ${destPath}...`);
    try {
      execSync(`curl -sL "${screen.htmlCode.downloadUrl}" -o "${destPath}"`);
      console.log(`✓ Downloaded ${screen.title}`);
    } catch (err) {
      console.error(`Failed to download ${screen.title}:`, err);
    }
  } else {
    console.warn(`No htmlCode for ${screen.title}`);
  }
});

console.log('All downloads complete.');
