require("dotenv").config();
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const TelegramBot = require("node-telegram-bot-api");

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

const INPUT_DIR = "./input";
const OUTPUT_DIR = "./output";

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR);
}

// resize to 512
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

  await image
    .resize(width, height, { fit: "inside" })
    .png()
    .toFile(output);
}

async function createStickerPack() {
  const files = fs.readdirSync(INPUT_DIR)
    .filter(f => f.match(/\.(png|jpg|jpeg|webp)$/i));

  if (files.length === 0) {
    throw new Error("❌ input/ no have image");
  }

  const firstImage = files[0];
  const inputPath = path.join(INPUT_DIR, firstImage);
  const outputPath = path.join(OUTPUT_DIR, "first_sticker.png");

  console.log("🔧 Preparing first sticker:", firstImage);
  await resizeForTelegram(inputPath, outputPath);

  console.log("📦 Creating sticker pack...");

  await bot.createNewStickerSet(
    process.env.OWNER_ID,
    process.env.PACK_NAME,
    "Kai’s Funny Stickers 😂",
    fs.createReadStream(outputPath),
    "😳"
  );

  console.log("✅ Sticker pack CREATED successfully!");
  console.log(
    "🔗 https://t.me/addstickers/" + process.env.PACK_NAME
  );
}

createStickerPack()
  .catch(err => {
    console.error("❌ FAILED TO CREATE PACK");
    console.error(err.response?.body || err.message);
  });
