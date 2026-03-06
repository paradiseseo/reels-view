import { useMemo, useState } from "react";
import "./App.css";
import { analyzeReels } from "./lib/api";

const mockResult = {
  profile: {
    username: "richschool_official",
    profileUrl: "https://www.instagram.com/richschool_official/",
  },
  summary: {
    totalReels: 12,
    avgViews: 48620,
    avgLikes: 1820,
    avgComments: 74,
    topReelUrl: "https://www.instagram.com/reel/CODE001/",
  },
  items: [
    {
      id: "CODE001",
      rank: 1,
      caption: "경매 초보가 가장 많이 실수하는 포인트",
      postedAt: "2026-02-28",
      views: 148200,
      likes: 5420,
      comments: 213,
      score: 104416.3,
      thumbnailUrl: "https://placehold.co/600x800?text=Reel+1",
      reelUrl: "https://www.instagram.com/reel/CODE001/",
    },
    {
      id: "CODE002",
      rank: 2,
      caption: "500만원으로 시작한 경매 사례",
      postedAt: "2026-02-20",
      views: 102340,
      likes: 3810,
      comments: 166,
      score: 72189.6,
      thumbnailUrl: "https://placehold.co/600x800?text=Reel+2",
      reelUrl: "https://www.instagram.com/reel/CODE002/",
    },
    {
      id: "CODE003",
      rank: 3,
      caption: "빌라 경매가 다시 주목받는 이유",
      postedAt: "2026-02-11",
      views: 88400,
      likes: 3290,
      comments: 144,
      score: 62402.4,
      thumbnailUrl: "https://placehold.co/600x800?text=Reel+3",
      reelUrl: "https://www.instagram.com/reel/CODE003/",
    },
  ],
};

function formatNumber(value) {
  return new Intl.NumberFormat("ko-KR").format(value);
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

export default function App() {
  const [profileUrl, setProfileUrl] = useState("");
  const [status, setStatus] = useState("empty");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);

  const summaryCards = useMemo(() => {
    if (!result) return [];

    return [
      {
        label: "릴스 수",
        value: formatNumber(result.summary.totalReels),
      },
      {
        label: "평균 조회수",
        value: formatNumber(result.summary.avgViews),
      },
      {
        label: "평균 좋아요",
        value: formatNumber(result.summary.avgLikes),
      },
      {
        label: "평균 댓글",
        value: formatNumber(result.summary.avgComments),
      },
    ];
  }, [result]);

  const handleAnalyze = async (event) => {
    event.preventDefault();

    if (!profileUrl.trim()) {
      setStatus("error");
      setErrorMessage("인스타 계정 링크를 입력해주세요.");
      return;
    }

    if (!isInstagramProfileUrl(profileUrl.trim())) {
      setStatus("error");
      setErrorMessage("올바른 인스타 계정 링크 형식이 아니에요.");
      return;
    }

    setStatus("loading");
    setErrorMessage("");
    setResult(null);

    const handleAnalyze = async (event) => {
      event.preventDefault();
    
      if (!profileUrl.trim()) {
        setStatus("error");
        setErrorMessage("인스타 계정 링크를 입력해주세요.");
        return;
      }
    
      if (!isInstagramProfileUrl(profileUrl.trim())) {
        setStatus("error");
        setErrorMessage("올바른 인스타 계정 링크 형식이 아니에요.");
        return;
      }
    
      setStatus("loading");
      setErrorMessage("");
      setResult(null);
    
      try {
        const liveResult = await analyzeReels(profileUrl.trim());
        setResult(liveResult);
        setStatus("success");
      } catch (error) {
        setStatus("error");
        setErrorMessage(
          error.message || "불러오는 중 문제가 생겼어요. 잠시 후 다시 시도해주세요."
        );
      }
    };
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">ReelRank</div>
      </header>

      <main className="container">
        <section className="hero">
          <p className="eyebrow">Reels analytics</p>
          <h1>잘된 릴스부터 바로 보세요</h1>
          <p className="hero-description">
            계정 링크 하나로 조회수와 반응이 높은 릴스를 빠르게 정리해드려요.
          </p>

          <div className="helper-row">
            <span className="helper-chip">공개 계정만 가능</span>
            <span className="helper-chip">조회수 높은 순 확인</span>
            <span className="helper-chip">좋아요·댓글 함께 비교</span>
          </div>

          <form className="input-card" onSubmit={handleAnalyze}>
            <input
              type="text"
              placeholder="https://www.instagram.com/username/"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
              className="url-input"
            />
            <button
              type="submit"
              className="analyze-button"
              disabled={status === "loading"}
            >
              {status === "loading" ? "불러오는 중..." : "릴스 분석하기"}
            </button>
          </form>
        </section>

        {status === "empty" && (
          <section className="state-card">
            <h2>링크만 넣으면 바로 볼 수 있어요</h2>
            <p>공개 인스타 계정 링크를 입력하면 상위 릴스를 정리해서 보여드려요.</p>
          </section>
        )}

        {status === "loading" && (
          <section className="state-card">
            <h2>릴스를 불러오고 있어요</h2>
            <p>조금만 기다리면 상위 콘텐츠를 정리해드릴게요.</p>
          </section>
        )}

        {status === "error" && (
          <section className="state-card error">
            <h2>불러오지 못했어요</h2>
            <p>{errorMessage}</p>
          </section>
        )}

        {status === "success" && result && (
          <>
            <section className="summary-section">
              <div className="profile-card">
                <p className="profile-label">분석한 계정</p>
                <h2>@{result.profile.username}</h2>
                <p className="profile-description">
                  이 계정의 공개 릴스 중 반응이 좋은 콘텐츠를 먼저 보여드려요.
                </p>

                <div className="profile-actions">
                  <a
                    href={result.profile.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="profile-link"
                  >
                    프로필 보기
                  </a>

                  <a
                    href={result.summary.topReelUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="profile-link secondary"
                  >
                    1위 릴스 보기
                  </a>
                </div>
              </div>

              <div className="stats-grid">
                {summaryCards.map((card) => (
                  <article className="stat-card" key={card.label}>
                    <p>{card.label}</p>
                    <strong>{card.value}</strong>
                  </article>
                ))}
              </div>
            </section>

            <section className="results-section">
              <div className="section-header">
                <div>
                  <h2>인기 릴스</h2>
                  <p>조회수와 반응을 기준으로 정렬했어요</p>
                </div>
                <span className="result-badge">
                  총 {formatNumber(result.items.length)}개
                </span>
              </div>

              <div className="reel-list">
                {result.items.map((item) => (
                  <article className="reel-card" key={item.id}>
                    <div className="reel-rank">#{item.rank}</div>

                    <img
                      src={item.thumbnailUrl}
                      alt={item.caption}
                      className="reel-thumb"
                    />

                    <div className="reel-content">
                      <p className="reel-caption">{item.caption}</p>

                      <div className="reel-meta">
                        <span>업로드 {item.postedAt}</span>
                        <span>조회수 {formatNumber(item.views)}</span>
                        <span>좋아요 {formatNumber(item.likes)}</span>
                        <span>댓글 {formatNumber(item.comments)}</span>
                        <span>점수 {formatNumber(Math.round(item.score))}</span>
                      </div>

                      <a
                        href={item.reelUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="open-link"
                      >
                        원본 보기
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}