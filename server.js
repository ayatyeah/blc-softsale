const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const TELEGRAM_TOKEN = '8569500862:AAHBzQdy1NsJsnVSFyMB3htyKJjRaYwp8H8';
const CHAT_ID = '1068143376';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

async function sendToTelegram(message) {
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: CHAT_ID,
                text: message,
                parse_mode: 'HTML'
            })
        });
        const data = await response.json();
        if (!data.ok) console.error(data);
    } catch (e) {
        console.error(e);
    }
}

app.post('/api/quote', async (req, res) => {
    const { company, bin, contact, phone, email, product, comment } = req.body;
    const message = `
<b>ЗАЯВКА НА КП</b>

<b>Компания:</b> ${company}
<b>БИН:</b> ${bin || 'Не указан'}
<b>Контакт:</b> ${contact}
<b>Телефон:</b> ${phone}
<b>Email:</b> ${email || '-'}
<b>Продукт:</b> ${product || '-'}
<b>Комментарий:</b> ${comment || '-'}
    `;
    await sendToTelegram(message);
    res.json({ success: true });
});

app.post('/api/consult', async (req, res) => {
    const { name, phone, topic } = req.body;
    const message = `
<b>ЗАПРОС КОНСУЛЬТАЦИИ</b>

<b>Имя:</b> ${name}
<b>Телефон:</b> ${phone}
<b>Вопрос:</b> ${topic || 'Общий вопрос'}
    `;
    await sendToTelegram(message);
    res.json({ success: true });
});

app.post('/api/contact', async (req, res) => {
    const { name, email, phone, message: msgText } = req.body;
    const message = `
<b>СООБЩЕНИЕ С САЙТА</b>

<b>Имя:</b> ${name}
<b>Телефон:</b> ${phone}
<b>Email:</b> ${email}
<b>Сообщение:</b>
${msgText}
    `;
    await sendToTelegram(message);
    res.json({ success: true });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});