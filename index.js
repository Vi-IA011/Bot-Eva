const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const sharp = require('sharp');
const fs = require('fs-extra');

ffmpeg.setFfmpegPath(ffmpegPath);

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] }
});

client.on('qr', qr => {
  console.log('QR_CODE_START');
  qrcode.generate(qr, { small: true });
  console.log('QR_CODE_END');
});

client.on('ready', () => console.log('BOT_ONLINE'));

client.on('message', async (msg) => {
  if (!msg.hasMedia || !msg.type.includes('video')) return;
  const media = await msg.downloadMedia();
  const inputPath = `./temp_${Date.now()}.mp4`;
  const outputPath = `./sticker_${Date.now()}.webp`;
  await fs.writeFile(inputPath, media.data, 'base64');
  try {
    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .duration(10)
        .videoFilters(['scale=512:512:force_original_aspect_ratio=increase','crop=512:512','fps=15','format=rgba'])
        .outputOptions(['-loop','0','-lossless','1'])
        .save(outputPath)
        .on('end', resolve).on('error', reject);
    });
    const buffer = await sharp(outputPath).webp({ quality: 80 }).toBuffer();
    const sticker = new MessageMedia('image/webp', buffer.toString('base64'));
    await msg.reply(sticker, null, { sendMediaAsSticker: true, stickerName: 'Comunidade', stickerAuthor: 'Bot' });
  } catch(e) {
    await msg.reply('Esse vídeo não deu. Manda um de até 10 segundos.');
  } finally {
    await fs.remove(inputPath);
    await fs.remove(outputPath);
  }
});

client.initialize();
