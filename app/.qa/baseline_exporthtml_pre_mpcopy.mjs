export function escapeHtml(input) {
  return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function tok(tokens, name, fallback) {
  const value = tokens[name];
  return value && value.trim().length > 0 ? value : fallback;
}
export function resolveStyleSet(theme, overrides) {
  const t = { ...theme?.tokens ?? {}, ...overrides ?? {} };
  return {
    primary: tok(t, "--lc-primary", "#1F3A5F"),
    primaryBright: tok(t, "--lc-primary-bright", tok(t, "--lc-primary", "#1F3A5F")),
    accent: tok(t, "--lc-accent", "#C9A063"),
    bg: tok(t, "--lc-bg", "#FFFFFF"),
    text: tok(t, "--lc-text", "#1F2933"),
    muted: tok(t, "--lc-muted", "#6B7280"),
    titleAlign: tok(t, "--lc-title-align", "center"),
    titleWeight: tok(t, "--lc-title-weight", "700"),
    titleSize: tok(t, "--lc-title-size", "24px"),
    titleDeco: tok(t, "--lc-title-deco", "none"),
    bodySize: tok(t, "--lc-body-size", "16px"),
    lineHeight: tok(t, "--lc-line-height", "1.75"),
    paraIndent: tok(t, "--lc-para-indent", "0"),
    quoteBg: tok(t, "--lc-quote-bg", "#F5F6F8"),
    quoteBorder: tok(t, "--lc-quote-border", "#1F3A5F"),
    quoteStyle: tok(t, "--lc-quote-style", "left-bar"),
    quoteText: tok(t, "--lc-quote-text", tok(t, "--lc-text", "#1F2933")),
    radius: tok(t, "--lc-radius", "12px"),
    cardBg: tok(t, "--lc-card-bg", "#FFFFFF"),
    cardBorder: tok(t, "--lc-card-border", "#E6E8EC"),
    cardText: tok(t, "--lc-card-text", tok(t, "--lc-text", "#1F2933")),
    dividerStyle: tok(t, "--lc-divider-style", "solid"),
    dividerColor: tok(t, "--lc-divider-color", "#E6E8EC"),
    fontTitle: tok(t, "--lc-font-title", '"Songti SC", "Noto Serif SC", serif'),
    letterSpacing: tok(t, "--lc-letter-spacing", "0.02em")
  };
}
function titleDecoHtml(s, headingNo = "01") {
  const center = s.titleAlign === "center";
  const side = center ? "margin:14px auto 0;" : "margin:14px 0 0;";
  switch (s.titleDeco) {
    case "underline":
      return `<div style="width:64px;height:3px;border-radius:2px;background:${s.accent};${side}"></div>`;
    case "gradient":
      return `<div style="width:104px;height:4px;border-radius:2px;background:linear-gradient(90deg,${s.primary},${s.accent});${side}"></div>`;
    case "thin-line":
      return `<div style="width:42px;height:1px;background:${s.muted};opacity:.65;${side}"></div>`;
    case "block-tag":
      return `<div style="width:58px;height:9px;border-radius:999px;background:${s.primaryBright};${side}"></div>`;
    case "numbered":
      return `<div style="margin-top:10px;color:${s.accent};font-size:12px;letter-spacing:.06em;border-top:1px solid ${s.cardBorder};padding-top:16px">No.${escapeHtml(headingNo)}</div>`;
    case "double":
      return "";
    default:
      return "";
  }
}
function renderBlockInline(block, s) {
  switch (block.type) {
    case "heading":
      return `<h2 style="font-family:${s.fontTitle};color:${s.primary};font-size:1.16em;font-weight:700;line-height:1.45;margin:26px 0 12px;padding-left:12px;border-left:4px solid ${s.accent};">${escapeHtml(block.text ?? "")}</h2>`;
    case "paragraph":
      return `<p style="margin:0 0 16px;text-indent:${s.paraIndent};color:${s.text};font-size:${s.bodySize};line-height:${s.lineHeight};">${escapeHtml(block.text ?? "").replace(/\n/g, "<br/>")}</p>`;
    case "quote": {
      const isHairline = s.quoteStyle === "hairline";
      const border = isHairline ? `border-top:1px solid ${s.accent};border-bottom:1px solid ${s.accent};border-left:none;padding:18px 4px;text-align:center;border-radius:0;` : `border-left:4px solid ${s.quoteBorder};padding:14px 16px;border-radius:${s.quoteStyle === "card" ? s.radius : "4px"};`;
      return `<blockquote style="margin:18px 0;background:${s.quoteBg};color:${s.quoteText};${border}font-size:.96em;line-height:1.75;">${escapeHtml(block.text ?? "")}</blockquote>`;
    }
    case "list": {
      const items = (block.items ?? []).map(
        (item) => `<li style="margin:0 0 8px;padding-left:14px;text-indent:-14px;color:${s.text};"><span style="color:${s.accent};">\u2022</span> ${escapeHtml(item)}</li>`
      ).join("");
      return `<ul style="list-style:none;margin:0 0 16px;padding-left:4px;">${items}</ul>`;
    }
    case "callout":
      return `<div style="margin:18px 0;background:${s.cardBg};color:${s.cardText};border:1px solid ${s.cardBorder};border-left:3px solid ${s.accent};border-radius:${s.radius};padding:14px 16px;font-size:.95em;line-height:${s.lineHeight};">${escapeHtml(block.text ?? "")}</div>`;
    case "image": {
      const inner = block.imageUrl ? `<img src="${escapeHtml(block.imageUrl)}" style="display:block;width:100%;max-height:320px;object-fit:cover;"/>` : `<div style="height:132px;display:flex;align-items:center;justify-content:center;color:${s.muted};font-size:13px;letter-spacing:.08em;">\u914D\u56FE\u5360\u4F4D</div>`;
      const cap = block.caption ? `<div style="padding:8px 12px;font-size:12.5px;color:${s.muted};text-align:center;border-top:1px solid ${s.cardBorder};">${escapeHtml(block.caption)}</div>` : "";
      return `<div style="margin:18px 0;border:1px solid ${s.cardBorder};border-radius:${s.radius};background:${s.cardBg};overflow:hidden;">${inner}${cap}</div>`;
    }
    case "divider": {
      const border = s.dividerStyle === "double" ? `border-top:3px double ${s.accent};` : s.dividerStyle === "dashed" ? `border-top:1px dashed ${s.muted};` : s.dividerStyle === "hairline" ? `border-top:1px solid ${s.accent};` : `border-top:1px solid ${s.dividerColor};`;
      return `<hr style="border:none;${border}margin:24px 0;height:0;"/>`;
    }
    default:
      return "";
  }
}
export function buildAiLabelText(article, template) {
  const reviewed = ["HUMAN_REVIEWED", "READY", "SCHEDULED", "PUBLISHED"].includes(article.status);
  const state = reviewed ? "\u5DF2\u7ECF\u8FC7\u4EBA\u5DE5\u590D\u6838" : "\u5C1A\u672A\u5B8C\u6210\u4EBA\u5DE5\u590D\u6838";
  const rendered = template.replace(/\{state\}/g, state).replace(/\{status\}/g, reviewed ? "\u5DF2\u901A\u8FC7\u4EBA\u5DE5\u590D\u6838" : "\u5F85\u590D\u6838");
  return rendered;
}
export function buildWechatHtml(article, theme, aiLabelText) {
  const s = resolveStyleSet(theme, article.styleOverrides);
  const blocksHtml = article.blocks.map((b) => renderBlockInline(b, s)).join("\n");
  const titleBorder = s.titleDeco === "double" ? `border-bottom:3px double ${s.accent};padding-bottom:12px;` : "";
  const aiLabel = article.aiLabel ? `<div style="margin-top:22px;padding-top:12px;border-top:1px dashed ${s.cardBorder};color:${s.muted};font-size:12px;text-align:center;letter-spacing:.02em;">${escapeHtml(aiLabelText)}</div>` : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(article.title)}</title>
</head>
<body style="margin:0;padding:24px 16px;background:${s.bg};">
<section style="max-width:677px;margin:0 auto;background:${s.bg};color:${s.text};font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;font-size:${s.bodySize};line-height:${s.lineHeight};letter-spacing:${s.letterSpacing};padding:30px 28px 34px;border-radius:${s.radius};">
<h1 style="font-family:${s.fontTitle};color:${s.primary};font-size:${s.titleSize};font-weight:${s.titleWeight};text-align:${s.titleAlign};line-height:1.36;letter-spacing:${s.letterSpacing};margin:0 0 20px;${titleBorder}">${escapeHtml(article.title)}</h1>
${titleDecoHtml(s)}
${blocksHtml}
${aiLabel}
</section>
</body>
</html>`;
}