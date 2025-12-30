require("dotenv").config();
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const TelegramBot = require("node-telegram-bot-api");

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

const INPUT_DIR = "./input";
const OUTPUT_DIR = "./output";
const STATE_FILE = "./processed.json";

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);
if (!fs.existsSync(STATE_FILE)) fs.writeFileSync(STATE_FILE, "{}");

// load state
const processed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));

// resize image telegarm
async function resizeForTelegram(input, output) {
  const image = sharp(input);
  const meta = await image.metadata();

  let width, height;
  if (meta.width > meta.height) {
    width = 512;
    height = Math.round((meta.height * 512) / meta.width);
  } else {
    height = 512;
    width = Math.round((meta.width * 512) / meta.height);
  }

  await image.resize(width, height, { fit: "inside" }).png().toFile(output);
}

// add sticker
async function addSticker(filePath, emoji) {
  return bot.addStickerToSet(
    process.env.OWNER_ID,
    process.env.PACK_NAME,
    fs.createReadStream(filePath),
    emoji
  );
}

// main
(async () => {
  const files = fs.readdirSync(INPUT_DIR);

  for (const file of files) {
    if (!file.match(/\.(png|jpg|jpeg|webp)$/i)) continue;

    if (processed[file]) {
      console.log("⏭️  Skip (already processed):", file);
      continue;
    }

    const inputPath = path.join(INPUT_DIR, file);
    const outputPath = path.join(OUTPUT_DIR, file + ".png");

    console.log("🚀 Processing:", file);

    await resizeForTelegram(inputPath, outputPath);
    await addSticker(outputPath, "😂");

    processed[file] = {
      addedAt: new Date().toISOString(),
    };

    fs.writeFileSync(STATE_FILE, JSON.stringify(processed, null, 2));

    console.log("✅ Uploaded:", file);
  }

  console.log("DONE 🎉");
})();
