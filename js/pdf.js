"use strict";
// [역할] 포트폴리오 PDF 쪽: 같은 JSON 을 A4 가로 쪽들로 그리고, 단추로 브라우저 인쇄(PDF로 저장)를 연다.
// [이유] 게임잡에 링크와 PDF 를 함께 내기로 함 — 이력서 PDF(resume.html)와 같은 방식 (명세 S2 · S3 · C8).
const { pdfHtml, escapeHtml } = window.PortfolioRender;

document.getElementById("save-pdf").addEventListener("click", () => window.print());

fetch("data/portfolio.json", { cache: "no-store" })
  .then(response => response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`)))
  .then(data => {
    document.title = `${data.profile?.name || ""} 포트폴리오`;
    document.getElementById("pdf-app").innerHTML = pdfHtml(data);
  })
  .catch(error => {
    document.getElementById("pdf-app").innerHTML = `<section class="error"><strong>포트폴리오를 불러오지 못했습니다.</strong><p>${escapeHtml(error.message)}</p></section>`;
  });
