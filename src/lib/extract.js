// src/lib/extract.js
// 백엔드 /api/extract를 호출하여 이미지에서 정보를 추출

export async function extractFromImage({ base64, mimeType }) {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64, mimeType }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // 에러 객체를 그대로 throw해서 상위에서 분류 가능
    const errMsg = JSON.stringify(data.error || data);
    const err = new Error(errMsg);
    err.status = response.status;
    err.payload = data.error;
    throw err;
  }

  return data.data;
}

// 친화적 에러 메시지
export function friendlyErrorMessage(err) {
  const text = (err?.message || '').toString();
  if (text.includes('exceeded_limit') || text.includes('rate_limit')) {
    return '요청이 몰려서 일시적으로 실패했습니다. 다시 시도해주세요.';
  }
  if (text.includes('overloaded')) {
    return '서버가 일시적으로 혼잡합니다. 잠시 후 다시 시도해주세요.';
  }
  if (text.includes('timeout') || text.includes('network')) {
    return '네트워크 연결을 확인해주세요.';
  }
  if (text.includes('parse_error') || text.includes('JSON')) {
    return '추출 결과를 해석하지 못했습니다. 다시 시도해주세요.';
  }
  if (text.includes('API key not configured')) {
    return '서버 설정 오류: API 키가 설정되어 있지 않습니다. 관리자에게 문의하세요.';
  }
  return '분석에 실패했습니다. 다시 시도해주세요.';
}

// 에러가 재시도 가능한 유형인지
export function isRetryableError(err) {
  const text = (err?.message || '').toString();
  return (
    text.includes('exceeded_limit') ||
    text.includes('rate_limit') ||
    text.includes('overloaded') ||
    err?.status === 429 ||
    (err?.status >= 500 && err?.status < 600)
  );
}
