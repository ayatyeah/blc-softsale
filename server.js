const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const xss = require('xss');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests'
});
app.use('/api/', limiter);

app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser(process.env.COOKIE_SECRET || 'dev_secret'));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  if (!req.cookies['XSRF-TOKEN']) {
    const token = crypto.randomBytes(32).toString('hex');
    res.cookie('XSRF-TOKEN', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/'
    });
  }
  next();
});

const verifyCsrf = (req, res, next) => {
  const tokenFromHeader = req.get('X-CSRF-Token');
  const tokenFromCookie = req.cookies['XSRF-TOKEN'];
  if (!tokenFromHeader || !tokenFromCookie || tokenFromHeader !== tokenFromCookie) {
    return res.status(403).json({ error: 'Invalid CSRF Token' });
  }
  next();
};

async function sendToTelegram(message) {
  if (!process.env.TELEGRAM_TOKEN || !process.env.TELEGRAM_CHAT_ID) return;

  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}/sendMessage`;
  try {
    const { default: fetch } = await import('node-fetch');
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      })
    });
  } catch (e) {
    console.error(e);
  }
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/quote', verifyCsrf, async (req, res) => {
  try {
    const data = {
      company: xss(req.body.company || ''),
      bin: xss(req.body.bin || ''),
      contact: xss(req.body.contact || ''),
      phone: xss(req.body.phone || ''),
      email: xss(req.body.email || ''),
      product: xss(req.body.product || ''),
      comment: xss(req.body.comment || '')
    };

    const message =
      `<b>ЗАЯВКА НА КП</b>\n` +
      `Компания: ${data.company}\n` +
      `БИН: ${data.bin}\n` +
      `Контакт: ${data.contact}\n` +
      `Тел: ${data.phone}\n` +
      `Email: ${data.email}\n` +
      `Продукт: ${data.product}\n` +
      `Комментарий: ${data.comment}`;

    await sendToTelegram(message);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/consult', verifyCsrf, async (req, res) => {
  try {
    const data = {
      name: xss(req.body.name || ''),
      phone: xss(req.body.phone || ''),
      topic: xss(req.body.topic || '')
    };

    const message =
      `<b>ЗАПРОС КОНСУЛЬТАЦИИ</b>\n` +
      `Имя: ${data.name}\n` +
      `Тел: ${data.phone}\n` +
      `Тема: ${data.topic}`;

    await sendToTelegram(message);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/contact', verifyCsrf, async (req, res) => {
  try {
    const data = {
      name: xss(req.body.name || ''),
      email: xss(req.body.email || ''),
      phone: xss(req.body.phone || ''),
      message: xss(req.body.message || '')
    };

    const message =
      `<b>СООБЩЕНИЕ</b>\n` +
      `Имя: ${data.name}\n` +
      `Email: ${data.email}\n` +
      `Тел: ${data.phone}\n` +
      `Текст: ${data.message}`;

    await sendToTelegram(message);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
