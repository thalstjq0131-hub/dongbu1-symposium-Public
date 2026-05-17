// /api/extract.js
// Vercel Serverless Function — 이미지를 받아 Claude API로 정보 추출
// API 키는 서버 환경변수로만 보관되므로 프론트엔드에 노출되지 않음

export const config = {
  // 이미지 base64는 용량이 크므로 4.5MB로 확대
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
  // 최대 60초 (Vercel hobby 플랜 제한)
  maxDuration: 60,
};

const EXTRACTION_PROMPT = `이 이메일 스크린샷에서 다음 4가지 정보를 정확하게 추출해주세요.

1. date: 메일이 온 날짜와 시간 (예: "2026년 5월 11일 오전 7:33")
2. licenseDate: 인허가일자 (예: "2026-04-28")
3. hospital: 병원명 (예: "고덕삼성본재활의학과의원")
4. address: 주소 전체 (예: "서울특별시 강동구 고덕로 266, 고덕역 대명벨리온 2층 212~216호 (명일동)")

반드시 아래의 순수 JSON 형식만 응답하세요. 마크다운 코드 블록(\`\`\`)이나 다른 설명을 절대 포함하지 마세요.

{
  "date": "...",
  "licenseDate": "...",
  "hospital": "...",
  "address": "..."
}

특정 필드를 찾을 수 없을 때만 해당 값에 "정보 없음"을 입력하세요.`;

export default async function handler(req, res) {
  // CORS (개발 시 편의)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'API key not configured. Set ANTHROPIC_API_KEY in environment.',
    });
  }

  try {
    const { base64, mimeType } = req.body || {};
    if (!base64 || !mimeType) {
      return res.status(400).json({ error: 'base64 and mimeType required' });
    }

    const anthropicResponse = await fetch(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: mimeType,
                    data: base64,
                  },
                },
                { type: 'text', text: EXTRACTION_PROMPT },
              ],
            },
          ],
        }),
      }
    );

    const data = await anthropicResponse.json();

    if (data.error) {
      // 클라이언트에서 에러 유형별로 분기할 수 있도록 그대로 전달
      return res.status(anthropicResponse.status || 500).json({
        error: data.error,
      });
    }

    const text = (data.content || [])
      .map((c) => c.text || '')
      .filter(Boolean)
      .join('')
      .trim();

    const cleanText = text.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleanText);
    } catch (e) {
      return res.status(500).json({
        error: { type: 'parse_error', message: 'Failed to parse JSON response' },
        raw: cleanText,
      });
    }

    return res.status(200).json({ data: parsed });
  } catch (err) {
    console.error('Extract error:', err);
    return res.status(500).json({
      error: { type: 'server_error', message: err.message || 'Server error' },
    });
  }
}
