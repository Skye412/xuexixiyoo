/**
 * 影视搜索 API
 */

export async function searchCinema(query, mode = 'fast') {
  const params = new URLSearchParams({ q: query, mode });
  const response = await fetch(`/api/cinema/search?${params.toString()}`);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || '搜索失败，请稍后再试。');
  }

  return payload;
}

export async function fetchCinemaDirectory(url) {
  const params = new URLSearchParams({ url });
  const response = await fetch(`/api/cinema/directory?${params.toString()}`);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || '目录读取失败，请稍后再试。');
  }

  return payload;
}

export async function saveQuarkShare(url, folderName = '') {
  const response = await fetch('/api/cinema/save-quark', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url, folderName })
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || '保存到夸克网盘失败。');
  }

  return payload;
}
