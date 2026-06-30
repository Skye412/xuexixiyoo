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
