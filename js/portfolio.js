"use strict";
// [역할] 첫 화면: data/portfolio.json 을 읽어 render.js 의 homeHtml 로 그린다.
// [이유] 그리는 코드는 render.js 한 곳에 두어 PDF 쪽과 내용을 맞춘다 (포트폴리오 사이트\명세.md C9).
const { homeHtml, escapeHtml } = window.PortfolioRender;

fetch("data/portfolio.json", { cache: "no-store" })
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then(data => {
    const profile = data.profile || {};
    document.title = `${profile.name || "게임"} 포트폴리오`;
    document.getElementById("brand").textContent = `${profile.name || "GAME"} · PORTFOLIO`;
    document.getElementById("footer-text").textContent = `${profile.name || "Game Portfolio"} · ${profile.email || ""}`;
    document.getElementById("app").innerHTML = homeHtml(data);
  })
  .catch(error => {
    console.error(error);
    document.getElementById("app").innerHTML = `<section class="error"><strong>포트폴리오를 불러오지 못했습니다.</strong><p>GitHub Pages 주소에서 열었는지 확인하고, <code>data/portfolio.json</code>의 쉼표·큰따옴표·중괄호를 확인하세요. (${escapeHtml(error.message)})</p></section>`;
  });
