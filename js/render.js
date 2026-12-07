"use strict";
/*
 * [역할] 포트폴리오 데이터(data/portfolio.json)를 HTML 글자로 바꾸는 순수 함수 모음.
 *        첫 화면(portfolio.js) · 상세(project.js) · PDF 쪽(pdf.js) · 입력 도구(editor.js)가 함께 쓴다.
 * [이유] 사이트와 PDF가 같은 그리는 코드를 써야 내용이 어긋나지 않는다. 화면(DOM)에 손대지 않으므로
 *        브라우저 없이 node 로 테스트할 수 있다 (도구\portfolio_site.test.mjs).
 * [근거] 포트폴리오 사이트\명세.md 결정 S5 · S8 · S9 · C3 · C5 · C7 · C8 · C9.
 */
(function (root) {
  const escapeHtml = (value = "") => String(value ?? "").replace(/[&<>'"]/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
  }[c]));

  // 외부 주소(http · https · mailto) 또는 사이트 안 상대 경로만 허용한다. "//" 로 시작하는 주소는 막는다.
  const safeLink = value => {
    const link = String(value || "").trim();
    if (!link) return "";
    if (/^(https?:\/\/|mailto:)/i.test(link)) return link;
    // 상대 경로 + 선택적 쿼리 (예: project.html?id=%EC%9D%B4... — 한글 id 는 %XX 로 인코딩됨)
    if (/^[a-z0-9_./-]+(\?[a-z0-9_.%=&-]*)?$/i.test(link) && !link.startsWith("//")) return link;
    return "";
  };

  const button = (href, label, primary = false) => {
    const safe = safeLink(href);
    if (!safe) return "";
    const external = /^https?:\/\//i.test(safe) ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a class="button${primary ? " primary" : ""}" href="${escapeHtml(safe)}"${external}>${escapeHtml(label)}</a>`;
  };

  // 사이트 안 상대 경로 플레이 = 웹 빌드 → 바로 해 볼 수 있다고 알린다. 바깥 주소(스토브)는 옛 이름 (명세 C17)
  const playLabel = href => /^https?:\/\//i.test(safeLink(href)) ? "게임 플레이" : "웹에서 바로 플레이";
  // PDF 에서는 상대 경로가 쓸모없으니 사이트 주소를 앞에 붙인다 (명세 C18)
  const fullLink = (href, site) => {
    const safe = safeLink(href);
    if (!safe || /^(https?:|mailto:)/i.test(safe)) return safe;
    return String(site || "").replace(/\/?$/, "/") + safe;
  };

  const projectId = (project, index) => project.id || `project-${index + 1}`;
  const coverOf = project => safeLink(project.cover) || safeLink(project.thumbnail) || "images/sample-game.svg";
  const teamText = project => `${project.team?.size || 1}명${project.team?.size > 1 ? " 팀" : " · 개인"}`;

  /* ---------- 블록 조각 ---------- */

  // 그림 · 영상 · 아직 안 찍은 자리(빗금 칸). print 이면 영상 대신 첫 장면 그림 (명세 C3).
  function mediaHtml(media, print = false) {
    const caption = media.caption ? `<figcaption>${escapeHtml(media.caption)}</figcaption>` : "";
    if (media.type === "todo") {
      return `<figure class="media todo"><div class="todo-box"><strong>캡처 예정</strong><span>${escapeHtml(media.shot || "")}</span></div>${caption}</figure>`;
    }
    if (media.type === "video") {
      const poster = safeLink(media.poster);
      if (print) return `<figure class="media"><img src="${escapeHtml(poster)}" alt="${escapeHtml(media.caption || "")}">${caption}</figure>`;
      // 소리 없이 자동 반복 — 브라우저는 muted 일 때만 자동 재생을 허락한다
      return `<figure class="media"><video src="${escapeHtml(safeLink(media.src))}" autoplay muted loop playsinline preload="metadata" poster="${escapeHtml(poster)}"></video>${caption}</figure>`;
    }
    return `<figure class="media"><img src="${escapeHtml(safeLink(media.src))}" alt="${escapeHtml(media.caption || "")}" loading="lazy">${caption}</figure>`;
  }

  // 숫자 칸: 전 → 후 또는 값 하나
  function statsHtml(stats = []) {
    if (!stats.length) return "";
    return `<div class="stats">${stats.map(s => s.before
      ? `<div class="stat"><small>${escapeHtml(s.label)}</small><div class="ba"><span class="before">${escapeHtml(s.before)}</span><span class="arrow">→</span><span class="after">${escapeHtml(s.after)}</span></div></div>`
      : `<div class="stat"><small>${escapeHtml(s.label)}</small><div class="value">${escapeHtml(s.value)}</div></div>`).join("")}</div>`;
  }

  // 번호 목록 칸 (명세 C34) — steps 가 없는 블록은 빈 글자라 옛 화면 그대로
  function stepsHtml(steps = []) {
    if (!steps.length) return "";
    return `<ol class="block-steps">${steps.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ol>`;
  }

  function blockHtml(block, index, print = false) {
    const media = block.media || [];
    return `
      <section class="showcase-block">
        <div class="block-head">
          <span class="block-no">${String(index + 1).padStart(2, "0")}</span>
          <div><h3>${escapeHtml(block.title)}</h3><p>${escapeHtml(block.text)}</p></div>
        </div>
        ${stepsHtml(block.steps)}
        ${statsHtml(block.stats)}
        ${media.length ? `<div class="media-grid count-${Math.min(media.length, 2)}">${media.map(m => mediaHtml(m, print)).join("")}</div>` : ""}
      </section>`;
  }

  function aiNoteHtml(project) {
    if (!project.aiNote) return "";
    return `<div class="ai-note"><div><small>제가 한 것</small><p>${escapeHtml(project.aiNote.me)}</p></div><div><small>AI 가 한 것</small><p>${escapeHtml(project.aiNote.ai)}</p></div></div>`;
  }

  function factsHtml(project) {
    return `<div class="detail-facts">
      <div class="fact"><small>기간</small><strong>${escapeHtml(project.period || "-")}</strong></div>
      <div class="fact"><small>인원</small><strong>${escapeHtml(teamText(project))}</strong></div>
      <div class="fact"><small>담당</small><strong>${escapeHtml(project.team?.myRole || "-")}</strong></div>
      <div class="fact"><small>플랫폼</small><strong>${escapeHtml(project.platform || "-")}</strong></div>
    </div>`;
  }

  function linksHtml(project) {
    const l = project.links || {};
    return `${button(l.play, playLabel(l.play), true)}${button(l.video, "플레이 영상")}${button(l.github, "GitHub")}${button(l.document, "문서 보기")}`;
  }

  /* ---------- 상세 화면 ---------- */

  // showcase 가 있으면 B 배치(명세 S5), 없으면 옛 배치를 그대로 쓴다 (명세 S9 — 기존 기능 유지).
  function projectPageHtml(project) {
    if (Array.isArray(project.showcase) && project.showcase.length) {
      return `
        <header class="detail-hero">
          <img src="${escapeHtml(coverOf(project))}" alt="${escapeHtml(project.title)} 대표 그림">
          <div class="detail-hero-text">
            <p class="eyebrow">${escapeHtml(project.genre || "게임 프로젝트")}</p>
            <h1>${escapeHtml(project.title)}</h1>
            <p class="tagline">${escapeHtml(project.tagline || project.description || "")}</p>
          </div>
        </header>
        <div class="detail-body">
          ${factsHtml(project)}
          ${aiNoteHtml(project)}
          <div class="actions">${linksHtml(project)}</div>
          ${project.showcase.map((b, i) => blockHtml(b, i)).join("")}
        </div>`;
    }
    const solve = Array.isArray(project.problemSolving) ? project.problemSolving[0] : null;
    return `
      <div class="detail-body classic">
        <img class="detail-cover" src="${escapeHtml(coverOf(project))}" alt="${escapeHtml(project.title)} 대표 그림">
        <p class="eyebrow">${escapeHtml(project.genre || "게임 프로젝트")}</p>
        <h1 class="detail-title">${escapeHtml(project.title || "프로젝트")}</h1>
        <p class="detail-summary">${escapeHtml(project.description || "")}</p>
        ${factsHtml(project)}
        <div class="actions">${linksHtml(project)}</div>
        <section class="detail-section"><h2>직접 담당한 작업</h2><ul class="contribution-list">${(project.contributions || []).map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>
        ${solve ? `<section class="detail-section"><h2>문제 해결 과정</h2><div class="solve-grid"><div class="solve-item"><small>문제</small><p>${escapeHtml(solve.problem)}</p></div><div class="solve-item"><small>해결</small><p>${escapeHtml(solve.solution)}</p></div><div class="solve-item"><small>결과</small><p>${escapeHtml(solve.result)}</p></div></div></section>` : ""}
      </div>`;
  }

  /* ---------- 첫 화면 ---------- */

  // 대표 카드에 보일 숫자: 첫 블록부터 숫자 칸 두 개까지
  const headlineStats = project => (project.showcase || []).flatMap(b => b.stats || []).slice(0, 2);

  function homeHtml(data) {
    const profile = data.profile || {};
    const projects = Array.isArray(data.projects) ? data.projects : [];
    const link = (p, i) => `project.html?id=${encodeURIComponent(projectId(p, i))}`;
    const featureCards = projects.map((p, i) => p.featured ? `
      <article class="feature-card">
        <a class="feature-media" href="${escapeHtml(safeLink(link(p, i)))}"><img src="${escapeHtml(coverOf(p))}" alt="${escapeHtml(p.title)} 대표 그림"></a>
        <div class="feature-text">
          <span class="project-meta">${escapeHtml(p.genre || "")} · ${escapeHtml(p.period || "")} · ${escapeHtml(teamText(p))}</span>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.tagline || p.description || "")}</p>
          ${statsHtml(headlineStats(p))}
          <div class="project-role"><strong>담당</strong>${escapeHtml(p.team?.myRole || "")}</div>
          <div class="card-actions">${button(link(p, i), "자세히 보기", true)}${button(p.links?.play, playLabel(p.links?.play))}</div>
        </div>
      </article>` : "").join("");
    const miniCards = projects.map((p, i) => p.featured ? "" : `
      <article class="mini-card">
        <a href="${escapeHtml(safeLink(link(p, i)))}"><img src="${escapeHtml(coverOf(p))}" alt="${escapeHtml(p.title)} 대표 그림" loading="lazy"></a>
        <div class="mini-text">
          <span class="project-meta">${escapeHtml(p.period || "")} · ${escapeHtml(teamText(p))}</span>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.team?.myRole || "")}</p>
          <div class="card-actions">${button(link(p, i), "상세")}${button(p.links?.play, playLabel(p.links?.play))}</div>
        </div>
      </article>`).join("");
    const documents = [];
    projects.forEach(p => { if (safeLink(p.links?.document)) documents.push({ label: `${p.title} 프로젝트 문서`, href: p.links.document }); });
    const documentLinks = documents.map(d => `<a class="document-link" href="${escapeHtml(safeLink(d.href))}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.label)}<span>→</span></a>`).join("");
    return `
      <section class="hero">
        <div>
          <p class="eyebrow">${escapeHtml(profile.job || "GAME CREATOR")}</p>
          <h1>플레이 가능한 결과로<br>역량을 증명합니다.</h1>
          <p class="intro">${escapeHtml(profile.introduction || "")}</p>
          <div class="actions">
            <a class="button primary" href="#projects">대표 프로젝트</a>
            <a class="button" href="portfolio-pdf.html">포트폴리오 PDF</a>
            ${button(profile.resume, "이력서")}
            ${button(profile.github, "GitHub")}
          </div>
        </div>
        <aside class="profile-card">
          <img src="${escapeHtml(safeLink(profile.profileImage) || "images/profile.png")}" alt="${escapeHtml(profile.name || "")} 프로필 사진">
          <h2>${escapeHtml(profile.name || "")}</h2>
          <p>${escapeHtml(profile.job || "")}</p>
          <div class="skill-list">${(data.skills || []).map(s => `<span class="tag">${escapeHtml(s)}</span>`).join("")}</div>
        </aside>
      </section>
      <section class="section" id="projects">
        <div class="section-heading"><h2>대표 프로젝트</h2><p>그림을 누르면 기능마다 장면과 숫자를 볼 수 있습니다.</p></div>
        <div class="feature-list">${featureCards}</div>
      </section>
      ${miniCards ? `<section class="section"><div class="section-heading"><h2>그 밖의 출시작</h2></div><div class="mini-grid">${miniCards}</div></section>` : ""}
      ${documentLinks ? `<section class="section" id="documents"><div class="documents"><div><p class="eyebrow">DOCUMENTS</p><h2>작업 문서</h2><p>기술 문서 · QA 문서로 이어집니다.</p></div><div class="document-list">${documentLinks}</div></div></section>` : ""}`;
  }

  /* ---------- PDF 쪽 (명세 C8: A4 가로) ---------- */

  // PDF 소개 쪽의 플레이 · 영상 주소 — 전체 주소로, 누를 수 있게 (명세 C18 · C19)
  function pdfLinksHtml(project, site) {
    const l = project.links || {};
    const rows = [[playLabel(l.play), fullLink(l.play, site)], ["플레이 영상", fullLink(l.video, site)]].filter(r => r[1]);
    return rows.length ? `<p class="pdf-links">${rows.map(([label, href]) => `<a href="${escapeHtml(href)}"><b>${escapeHtml(label)}</b>${escapeHtml(href)}</a>`).join("")}</p>` : "";
  }

  function pdfHtml(data) {
    const profile = data.profile || {};
    const projects = Array.isArray(data.projects) ? data.projects : [];
    const featured = projects.filter(p => p.featured && Array.isArray(p.showcase) && p.showcase.length);
    const others = projects.filter(p => !featured.includes(p));
    const pages = [];
    pages.push(`
      <section class="pdf-page cover-page">
        <div class="cover-left">
          <p class="eyebrow">${escapeHtml(profile.job || "")}</p>
          <h1>${escapeHtml(profile.name || "")}</h1>
          <p class="intro">${escapeHtml(profile.introduction || "")}</p>
          <div class="skill-list">${(data.skills || []).map(s => `<span class="tag">${escapeHtml(s)}</span>`).join("")}</div>
          <p class="contact">${escapeHtml(profile.email || "")}<br>${escapeHtml(profile.github || "")}<br>${escapeHtml(profile.site || "")}</p>
        </div>
        <ol class="cover-list">${featured.map(p => `<li><strong>${escapeHtml(p.title)}</strong><span>${escapeHtml(p.tagline || "")}</span></li>`).join("")}
          ${others.length ? `<li><strong>그 밖의 출시작</strong><span>${others.map(p => escapeHtml(p.title)).join(" · ")}</span></li>` : ""}</ol>
      </section>`);
    featured.forEach(p => {
      pages.push(`
        <section class="pdf-page intro-page">
          <img class="pdf-cover" src="${escapeHtml(coverOf(p))}" alt="">
          <div class="pdf-intro-text">
            <p class="eyebrow">${escapeHtml(p.genre || "")}</p>
            <h2>${escapeHtml(p.title)}</h2>
            <p class="tagline">${escapeHtml(p.tagline || "")}</p>
            ${factsHtml(p)}
            ${aiNoteHtml(p)}
            ${pdfLinksHtml(p, profile.site)}
          </div>
        </section>`);
      for (let i = 0; i < p.showcase.length; i += 2) {
        pages.push(`
          <section class="pdf-page block-page">
            <p class="page-title">${escapeHtml(p.title)}</p>
            <div class="pdf-blocks">${p.showcase.slice(i, i + 2).map((b, k) => blockHtml(b, i + k, true)).join("")}</div>
          </section>`);
      }
    });
    pages.push(`
      <section class="pdf-page others-page">
        <h2>그 밖의 출시작</h2>
        <div class="mini-grid">${others.map(p => `
          <article class="mini-card"><img src="${escapeHtml(coverOf(p))}" alt="">
            <div class="mini-text"><span class="project-meta">${escapeHtml(p.period || "")} · ${escapeHtml(teamText(p))}</span><h3>${escapeHtml(p.title)}</h3>
            <p>${escapeHtml(p.team?.myRole || "")}</p><ul>${(p.contributions || []).slice(0, 3).map(c => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
            <p class="link">${escapeHtml(p.links?.play || "")}</p></div></article>`).join("")}</div>
      </section>`);
    return pages.join("");
  }

  /* ---------- 입력 도구 (명세 C7) ---------- */

  const EXTRA_KEYS = ["featured", "tagline", "cover", "aiNote", "showcase"];

  // 입력 도구가 만든 프로젝트에, 불러온 원본의 새 칸을 제목으로 맞춰 다시 붙인다.
  function keepExtraFields(builtProjects, originalProjects = []) {
    return builtProjects.map(project => {
      const original = originalProjects.find(o => o.title === project.title);
      if (!original) return project;
      const extras = {};
      EXTRA_KEYS.forEach(key => { if (original[key] !== undefined) extras[key] = original[key]; });
      return { ...project, ...extras };
    });
  }

  const api = { escapeHtml, safeLink, mediaHtml, statsHtml, projectPageHtml, homeHtml, pdfHtml, keepExtraFields, EXTRA_KEYS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PortfolioRender = api;
})(typeof window !== "undefined" ? window : globalThis);
