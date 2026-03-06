const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export async function analyzeReels(profileUrl) {
  const response = await fetch(`${API_BASE_URL}/api/analyze-reels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ profileUrl }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || "분석 중 문제가 발생했어요.");
  }

  return data;
}