"use strict";
// [역할] 상세 화면: 주소의 id 로 프로젝트를 찾아 render.js 의 projectPageHtml 로 그린다.
// [이유] 대표 프로젝트(showcase 칸 있음)는 B 배치, 나머지는 옛 배치 — 판단은 render.js 가 한다 (명세 S5 · S9).
const { projectPageHtml, escapeHtml } = window.PortfolioRender;
const wantedId = new URLSearchParams(location.search).get("id");

fetch("data/portfolio.json", { cache: "no-store" })
  .then(response => response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`)))
  .then(data => {
    const project = (data.projects || []).find((item, index) => (item.id || `project-${index + 1}`) === wantedId);
    if (!project) throw new Error("프로젝트를 찾을 수 없습니다.");
    document.title = `${project.title || "프로젝트"} · ${data.profile?.name || ""} 포트폴리오`;
    document.getElementById("project-app").innerHTML = projectPageHtml(project);
  })
  .catch(error => {
    document.getElementById("project-app").innerHTML = `<section class="error"><strong>프로젝트를 불러오지 못했습니다.</strong><p>${escapeHtml(error.message)}</p></section>`;
  });
