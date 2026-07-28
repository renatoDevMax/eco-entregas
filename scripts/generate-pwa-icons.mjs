import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(process.cwd());
const src = path.join(root, "public", "logo.jpg");
const outDir = path.join(root, "public", "icons");
const navy = { r: 12, g: 26, b: 54, alpha: 1 };

async function main() {
  if (!fs.existsSync(src)) {
    throw new Error("public/logo.jpg não encontrado.");
  }

  fs.mkdirSync(outDir, { recursive: true });

  for (const size of [192, 512]) {
    await sharp(src)
      .resize(size, size, { fit: "contain", background: navy })
      .png()
      .toFile(path.join(outDir, `icon-${size}.png`));
  }

  await sharp(src)
    .resize(384, 384, { fit: "contain", background: navy })
    .extend({
      top: 64,
      bottom: 64,
      left: 64,
      right: 64,
      background: navy,
    })
    .resize(512, 512)
    .png()
    .toFile(path.join(outDir, "maskable-512.png"));

  await sharp(src)
    .resize(180, 180, { fit: "contain", background: navy })
    .png()
    .toFile(path.join(outDir, "apple-touch-icon.png"));

  console.log("Ícones PWA gerados em public/icons/");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
