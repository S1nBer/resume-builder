import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'crypto';
import path from 'path';

// Указываем путь к сертификату, который лежит В КОРНЕ архива рядом с index.js
process.env.NODE_EXTRA_CA_CERTS = path.resolve(process.cwd(), 'russian_trusted_root_ca_pem.crt');

// Отключаем проверку только если мы не на Vercel (для Яндекса это сработает)
if (process.env.VERCEL !== '1') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

export async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body;
  const authKey = process.env.GIGACHAT_AUTH_KEY;

  if (!authKey) {
    return res.status(500).json({ error: 'GigaChat Auth Key is not configured' });
  }

  try {
    // 1. Получаем Access Token
    const tokenResponse = await fetch('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        RqUID: randomUUID(), // Уникальный ID запроса
        Authorization: `Basic ${authKey}`,
      },
      body: new URLSearchParams({
        scope: 'GIGACHAT_API_PERS',
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      throw new Error(`Ошибка получения токена GigaChat: ${errorText}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // 2. Отправляем запрос к модели
    const response = await fetch('https://api.giga.chat/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'GigaChat-2',
        messages: [
          {
            role: 'system',
            content: `Ты — парсер резюме. Извлеки данные и верни их СТРОГО в формате JSON без markdown-разметки. Не добавляй никаких пояснений, только JSON.

            Правила извлечения:
            1. Обрати внимание на фразу «предпочитаемый способ связи». Определи, к какому контакту она относится (телефон, email, telegram), и запиши в поле "preferredContact" строго одно из значений: "email", "phone" или "telegram".
            2. В поле "summary" (О себе) скопируй текст дословно, сохранив все абзацы и переносы строк (\n).
            3. В поле "description" для опыта работы скопируй текст достижений ДОСЛОВНО. Сохрани все переносы строк (\n), тире, подзаголовки (например, "Трейдинговая платформа:") и пустые строки между блоками. Это должна быть ОДНА строка с переносами, а не массив.
            4. Если в тексте встречаются странные символы (кракозябры, ромбики, символы вопроса), угадай по контексту, какое русское слово там должно быть (например, "новых" вместо "но��ых"), и замени их на правильные буквы.

            Используй ТОЛЬКО эти ключи:
            {
              "fullName": "Имя Фамилия",
              "position": "Желаемая должность",
              "birthDate": "YYYY-MM-DD", 
              "email": "email@example.com",
              "phone": "+7...",
              "location": "Город",
              "citizenship": "Россия",
              "telegram": "@username",
              "summary": "Полный текст блока О себе (сохрани все абзацы)",
              "experience": [
                {
                  "company": "Компания",
                  "position": "Должность",
                  "startDate": "YYYY-MM", 
                  "endDate": "YYYY-MM", 
                  "description": "Текст достижений одной строкой с переносами \n",
                  "techStack": "Стек технологий"
                }
              ],
              "education": [
                {
                  "institution": "ВУЗ",
                  "degree": "Степень",
                  "field": "Специальность",
                  "startDate": "YYYY",
                  "endDate": "YYYY"
                }
              ],
              "skills": ["навык1", "навык2"],
              "languages": [{"name": "Русский", "level": "Родной"}],
              "preferredContact": "email"
            }`,
          },
          {
            role: 'user',
            content: `Извлеки данные из этого резюме и верни JSON строго по этой схеме: ... Текст резюме: ${text}`,
          },
        ],
      }),
    });

    const data = await response.json();

    if (data.error) {
      console.error('Ошибка от GigaChat:', data.error);
      return res.status(500).json({ error: data.error.message || 'GigaChat error' });
    }

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('Неожиданный ответ:', data);
      return res.status(500).json({ error: 'Invalid response from AI' });
    }

    const content = data.choices[0].message.content;
    const cleanedContent = content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    const parsedData = JSON.parse(cleanedContent);

    return res.status(200).json(parsedData);
  } catch (error) {
    console.error('--- ОШИБКА GIGACHAT ---');
    console.error(error);
    return res.status(500).json({ error: 'Failed to parse resume' });
  }
}
