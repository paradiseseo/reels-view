const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  
  function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        ...corsHeaders,
      },
    });
  }
  
  function error(message, status = 400) {
    return json({ error: message }, status);
  }
  
  function isInstagramProfileUrl(url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace("www.", "");
      const pathname = parsed.pathname.replace(/^\/|\/$/g, "");
  
      if (host !== "instagram.com") return false;
      if (!pathname) return false;
      if (pathname.includes("/")) return false;
  
      const blocked = ["reel", "reels", "p", "stories", "explore"];
      if (blocked.includes(pathname.toLowerCase())) return false;
  
      return true;
    } catch {
      return false;
    }
  }
  
  function extractUsername(url) {
    const parsed = new URL(url);
    return parsed.pathname.replace(/^\/|\/$/g, "");
  }
  
  function toNumber(value) {
    if (value === null || value === undefined || value === "") return 0;
    const num = Number(String(value).replace(/,/g, ""));
    return Number.isFinite(num) ? num : 0;
  }
  
  function pickFirst(item, keys, fallback = "") {
    for (const key of keys) {
      const value = item?.[key];
      if (value !== undefined && value !== null && value !== "") return value;
    }
    return fallback;
  }
  
  function calculateScore({ views, likes, comments }) {
    return views * 0.7 + likes * 0.2 + comments * 0.1;
  }
  
  function normalizeItems(rawItems) {
    const list = Array.isArray(rawItems) ? rawItems : [];
  
    const normalized = list
      .map((item) => {
        const views = toNumber(
          pickFirst(item, ["views", "viewCount", "videoViewCount", "playCount"])
        );
        const likes = toNumber(
          pickFirst(item, ["likes", "likeCount"])
        );
        const comments = toNumber(
          pickFirst(item, ["comments", "commentCount"])
        );
  
        const caption = pickFirst(item, ["caption", "title"], "");
        const postedAt = pickFirst(
          item,
          ["postedAt", "timestamp", "takenAt", "createdAt", "publishedAt"],
          ""
        );
        const thumbnailUrl = pickFirst(
          item,
          ["thumbnailUrl", "thumbnail", "displayUrl", "imageUrl", "coverUrl"],
          ""
        );
        const reelUrl = pickFirst(
          item,
          ["reelUrl", "url", "permalink", "link"],
          ""
        );
        const id = String(
          pickFirst(item, ["id", "code", "shortcode"], crypto.randomUUID())
        );
  
        const type = String(pickFirst(item, ["type", "mediaType"], "reel")).toLowerCase();
  
        return {
          id,
          type,
          caption,
          postedAt: postedAt ? String(postedAt).slice(0, 10) : "",
          views,
          likes,
          comments,
          score: calculateScore({ views, likes, comments }),
          thumbnailUrl,
          reelUrl,
        };
      })
      .filter((item) => item.type.includes("reel") || item.reelUrl.includes("/reel/"))
      .sort((a, b) => b.score - a.score)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));
  
    return normalized;
  }
  
  function buildSummary(items) {
    if (!items.length) {
      return {
        totalReels: 0,
        avgViews: 0,
        avgLikes: 0,
        avgComments: 0,
        topReelUrl: "",
      };
    }
  
    const totalViews = items.reduce((sum, item) => sum + item.views, 0);
    const totalLikes = items.reduce((sum, item) => sum + item.likes, 0);
    const totalComments = items.reduce((sum, item) => sum + item.comments, 0);
  
    return {
      totalReels: items.length,
      avgViews: Math.round(totalViews / items.length),
      avgLikes: Math.round(totalLikes / items.length),
      avgComments: Math.round(totalComments / items.length),
      topReelUrl: items[0]?.reelUrl || "",
    };
  }
  
  async function callExternalProvider(env, payload) {
    const apiUrl = env.REELS_API_URL;
    const apiToken = env.REELS_API_TOKEN;
  
    if (!apiUrl) {
      throw new Error("REELS_API_URL is missing");
    }
  
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
      },
      body: JSON.stringify(payload),
    });
  
    const text = await response.text();
    let data = null;
  
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Provider did not return JSON");
    }
  
    if (!response.ok) {
      throw new Error(data?.error || data?.message || "External provider failed");
    }
  
    return data;
  }
  
  export async function onRequestOptions() {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }
  
  export async function onRequestPost(context) {
    try {
      const body = await context.request.json().catch(() => null);
      const profileUrl = body?.profileUrl?.trim();
  
      if (!profileUrl) {
        return error("인스타 계정 링크를 입력해주세요.", 400);
      }
  
      if (!isInstagramProfileUrl(profileUrl)) {
        return error("올바른 인스타 계정 링크 형식이 아니에요.", 400);
      }
  
      const username = extractUsername(profileUrl);
  
      const providerResult = await callExternalProvider(context.env, {
        profileUrl,
        username,
        reelsOnly: true,
      });
  
      if (providerResult?.private === true || providerResult?.isPrivate === true) {
        return error("비공개 계정은 분석할 수 없어요.", 403);
      }
  
      const rawItems =
        providerResult?.items ||
        providerResult?.reels ||
        providerResult?.data ||
        [];
  
      const items = normalizeItems(rawItems);
      const summary = buildSummary(items);
  
      return json({
        profile: {
          username,
          profileUrl,
        },
        summary,
        items,
      });
    } catch (err) {
      return error(
        err?.message || "분석 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.",
        500
      );
    }
  }