import React, { useMemo } from "react";
import styled from "styled-components";
import { lecturePosterSectionName } from "../lib/checks.js";
import { extractLecturePosterInfo, extractZdSeminarPosterInfo, parseFrontmatter } from "../lib/md2typst.js";
import { estimatePosterAbstractMetrics } from "../lib/preview.js";

function parsePtNumber(str, fallback) {
  const m = String(str || "").match(/^(\d+(?:\.\d+)?)\s*(pt|mm)?$/i);
  if (!m) return fallback;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return m[2]?.toLowerCase() === "mm" ? Math.round(n * 2.83465 * 2) / 2 : n;
}

function extractAbstractPlainText(body) {
  const lines = String(body || "").split(/\r?\n/);
  let area = "abstract";
  const collected = [];
  for (const ln of lines) {
    const h = ln.match(/^#\s+(.+)$/);
    if (h) {
      const mapped = lecturePosterSectionName(h[1].trim());
      if (mapped === "bio" || mapped === "abstract") area = mapped;
      continue;
    }
    if (area === "abstract") collected.push(ln);
  }
  return collected.join("\n").trim();
}

function formatCleanNum(n, maxDecimals = 2) {
  return String(Number(n.toFixed(maxDecimals)));
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const PosterTypographyBar = ({ source, docType = "lecture_poster", dark = false, onChangeFields }) => {
  const isZd = docType === "zd_seminar_poster";
  const parsed = useMemo(() => {
    let meta = {};
    let body = source || "";
    try {
      const res = parseFrontmatter(source || "");
      meta = res.meta;
      body = res.body;
    } catch {
      body = source || "";
    }
    if (isZd) {
      const { info } = extractZdSeminarPosterInfo(meta);
      return {
        info,
        bioSizePt: clamp(parsePtNumber(info["bio-size"], 15), 10, 22),
        bioLh: clamp(Number(info["bio-line-height"]) || 1.85, 1.2, 2.6),
        bioCustomized: Boolean(info["bio-size-custom"] || info["bio-line-height-custom"]),
        absSzAuto: false,
        absLhAuto: false,
        absSizePt: clamp(parsePtNumber(info["abstract-size"], 15), 10, 24),
        absLh: clamp(Number(info["abstract-line-height"]) || 1.85, 1.2, 2.8),
        absCustomized: Boolean(info["abstract-size-custom"] || info["abstract-line-height-custom"]),
        estSizePt: 15,
        estLh: 1.85,
      };
    }
    const { info } = extractLecturePosterInfo(meta);
    const absPlain = extractAbstractPlainText(body);
    const est = estimatePosterAbstractMetrics(info, absPlain);
    return {
      info,
      bioSizePt: clamp(parsePtNumber(info["bio-size"], 13.5), 10, 22),
      bioLh: clamp(Number(info["bio-line-height"]) || 1.8, 1.2, 2.6),
      bioCustomized: Boolean(info["bio-size-custom"] || info["bio-line-height-custom"]),
      absSzAuto: Boolean(info["abstract-size-auto"]),
      absLhAuto: Boolean(info["abstract-line-height-auto"]),
      absSizePt: clamp(parsePtNumber(info["abstract-size"], est.sizePt), 12, 24),
      absLh: clamp(Number(info["abstract-line-height"]) || est.lineHeight, 1.2, 2.8),
      absCustomized: !Boolean(info["abstract-size-auto"]) || !Boolean(info["abstract-line-height-auto"]),
      estSizePt: clamp(est.sizePt, 12, 24),
      estLh: clamp(est.lineHeight, 1.2, 2.8),
    };
  }, [source, isZd]);

  const setBioSize = (v) => {
    const n = clamp(Math.round(v * 2) / 2, 10, 22);
    onChangeFields?.({ "bio-size": `${formatCleanNum(n, 1)}pt` });
  };
  const setBioLh = (v) => {
    const n = clamp(Math.round(v * 20) / 20, 1.2, 2.6);
    onChangeFields?.({ "bio-line-height": formatCleanNum(n, 2) });
  };
  const absMinPt = isZd ? 10 : 12;
  const setAbsSize = (v) => {
    const n = clamp(Math.round(v * 2) / 2, absMinPt, 24);
    onChangeFields?.({ "abstract-size": `${formatCleanNum(n, 1)}pt` });
  };
  const setAbsLh = (v) => {
    const n = clamp(Math.round(v * 20) / 20, 1.2, 2.8);
    onChangeFields?.({ "abstract-line-height": formatCleanNum(n, 2) });
  };

  const displayAbsSz = parsed.absSzAuto ? parsed.estSizePt : parsed.absSizePt;
  const displayAbsLh = parsed.absLhAuto ? parsed.estLh : parsed.absLh;
  const absCustomized = parsed.absCustomized;

  return (
    <Bar $dark={dark} aria-label="海报字号与行距调节">
      <div className="pst-typo-card">
        <div className="card-head">
          <div className="card-title">
            <strong>{isZd ? "报告人简介" : "主讲人简介"}</strong>
            <span className="sub">{isZd ? "上栏正文" : "左栏正文"}</span>
          </div>
          <button
            type="button"
            className="reset-btn"
            disabled={!parsed.bioCustomized}
            onClick={() => onChangeFields?.({ "bio-size": null, "bio-line-height": null })}
          >
            恢复默认
          </button>
        </div>

        <div className="ctrl-row">
          <span className="ctrl-label">字号</span>
          <button type="button" className="step-btn" aria-label="减小主讲人简介字号" onClick={() => setBioSize(parsed.bioSizePt - 0.5)}>
            −
          </button>
          <input
            type="range"
            min={10}
            max={22}
            step={0.5}
            value={parsed.bioSizePt}
            aria-label="主讲人简介字号"
            onChange={(e) => setBioSize(parseFloat(e.target.value))}
          />
          <button type="button" className="step-btn" aria-label="增大主讲人简介字号" onClick={() => setBioSize(parsed.bioSizePt + 0.5)}>
            +
          </button>
          <span className="ctrl-val">{formatCleanNum(parsed.bioSizePt, 1)} pt</span>
        </div>

        <div className="ctrl-row">
          <span className="ctrl-label">行距</span>
          <button type="button" className="step-btn" aria-label="减小主讲人简介行距" onClick={() => setBioLh(parsed.bioLh - 0.05)}>
            −
          </button>
          <input
            type="range"
            min={1.2}
            max={2.6}
            step={0.05}
            value={parsed.bioLh}
            aria-label="主讲人简介行距"
            onChange={(e) => setBioLh(parseFloat(e.target.value))}
          />
          <button type="button" className="step-btn" aria-label="增大主讲人简介行距" onClick={() => setBioLh(parsed.bioLh + 0.05)}>
            +
          </button>
          <span className="ctrl-val">{parsed.bioLh.toFixed(2)} 倍</span>
        </div>
      </div>

      <div className="pst-typo-card">
        <div className="card-head">
          <div className="card-title">
            <strong>{isZd ? "报告摘要" : "讲座摘要"}</strong>
            <span className="sub">{isZd ? "下栏正文" : "右栏正文 · 支持单独锁定字号并自动撑满等距"}</span>
          </div>
          <button
            type="button"
            className="reset-btn"
            disabled={!absCustomized}
            onClick={() => onChangeFields?.({ "abstract-size": null, "abstract-line-height": null })}
          >
            {isZd ? "恢复默认" : "恢复全部自动"}
          </button>
        </div>

        <div className="ctrl-row">
          <span className="ctrl-label">字号</span>
          {!isZd && (
            <button
              type="button"
              className={`mode-pill ${parsed.absSzAuto ? "auto" : "manual"}`}
              disabled={parsed.absSzAuto}
              title={parsed.absSzAuto ? "当前为自动适配字号" : "点击切回自动适配字号"}
              onClick={() => onChangeFields?.({ "abstract-size": null })}
            >
              {parsed.absSzAuto ? "自动" : "手动×"}
            </button>
          )}
          <button type="button" className="step-btn" aria-label="减小摘要字号" onClick={() => setAbsSize(displayAbsSz - 0.5)}>
            −
          </button>
          <input
            type="range"
            min={absMinPt}
            max={24}
            step={0.5}
            value={displayAbsSz}
            aria-label="摘要字号"
            onChange={(e) => setAbsSize(parseFloat(e.target.value))}
          />
          <button type="button" className="step-btn" aria-label="增大摘要字号" onClick={() => setAbsSize(displayAbsSz + 0.5)}>
            +
          </button>
          <span className="ctrl-val wide">
            {parsed.absSzAuto ? `约 ${formatCleanNum(displayAbsSz, 1)} pt` : `${formatCleanNum(displayAbsSz, 1)} pt`}
          </span>
        </div>

        <div className="ctrl-row">
          <span className="ctrl-label">行距</span>
          {!isZd && (
            <button
              type="button"
              className={`mode-pill ${parsed.absLhAuto ? "auto" : "manual"}`}
              disabled={parsed.absLhAuto}
              title={parsed.absLhAuto ? "当前为自动适配行距" : "点击切回自动适配行距"}
              onClick={() => onChangeFields?.({ "abstract-line-height": null })}
            >
              {parsed.absLhAuto ? "自动" : "手动×"}
            </button>
          )}
          <button type="button" className="step-btn" aria-label="减小讲座摘要行距" onClick={() => setAbsLh(displayAbsLh - 0.05)}>
            −
          </button>
          <input
            type="range"
            min={1.2}
            max={2.8}
            step={0.05}
            value={displayAbsLh}
            aria-label="讲座摘要行距"
            onChange={(e) => setAbsLh(parseFloat(e.target.value))}
          />
          <button type="button" className="step-btn" aria-label="增大讲座摘要行距" onClick={() => setAbsLh(displayAbsLh + 0.05)}>
            +
          </button>
          <span className="ctrl-val wide">
            {parsed.absLhAuto ? `约 ${displayAbsLh.toFixed(2)} 倍` : `${displayAbsLh.toFixed(2)} 倍`}
          </span>
        </div>
      </div>
    </Bar>
  );
};

const Bar = styled.section`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }

  .pst-typo-card {
    padding: 12px 16px 13px;
    background: var(--glass-bg, rgba(255, 255, 255, 0.84));
    backdrop-filter: blur(14px);
    border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.72));
    border-radius: 14px;
    box-shadow: var(--shadow-soft, 0 2px 10px rgba(0, 5, 75, 0.04));
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .card-title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .card-title strong {
    font-size: 14px;
    color: var(--ink-navy);
    white-space: nowrap;
  }

  .card-title .sub {
    font-size: 12px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .reset-btn {
    border: 1px solid var(--line-strong);
    background: var(--surface-soft);
    color: var(--ink-body);
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.15s ease;
  }

  .reset-btn:hover:not(:disabled) {
    border-color: var(--primary);
    color: var(--primary);
    background: var(--primary-soft);
  }

  .reset-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ctrl-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ctrl-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--ink-body);
    width: 30px;
    flex-shrink: 0;
  }

  .mode-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    flex-shrink: 0;
    line-height: 1.45;
    transition: all 0.15s ease;
  }

  .mode-pill.auto {
    background: var(--primary-soft);
    color: var(--primary);
    border-color: var(--primary-soft-border);
    cursor: default;
  }

  .mode-pill.manual {
    background: ${(p) => (p.$dark ? "rgba(245, 158, 11, 0.18)" : "#FFF5EB")};
    color: ${(p) => (p.$dark ? "#FCD34D" : "#C45A1A")};
    border-color: ${(p) => (p.$dark ? "rgba(252, 211, 77, 0.35)" : "#FAD7B8")};
    cursor: pointer;
  }

  .mode-pill.manual:hover {
    filter: brightness(0.96);
  }

  .step-btn {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink-navy);
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    transition: all 0.15s ease;
  }

  .step-btn:hover {
    border-color: var(--primary);
    color: var(--primary);
    background: var(--primary-soft);
  }

  input[type="range"] {
    flex: 1;
    min-width: 80px;
    accent-color: var(--primary);
    cursor: pointer;
    height: 5px;
  }

  .ctrl-val {
    font-size: 12.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--ink-navy);
    width: 58px;
    text-align: right;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .ctrl-val.wide {
    width: 72px;
  }
`;

export default PosterTypographyBar;
