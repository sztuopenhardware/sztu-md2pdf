import React, { useEffect, useMemo, useRef } from "react";
import styled from "styled-components";
import PillActionButton from "./PillActionButton.jsx";
import { DEFAULT_FIGURE_CONFIG } from "../lib/figureLayout.js";

const FLOAT_OPTIONS = [
  { value: "auto", label: "智能浮动" },
  { value: "none", label: "原地固定" },
  { value: "top", label: "页顶" },
  { value: "bottom", label: "页底" },
];

const WIDTH_PRESETS = [50, 65, 80, 100];
const HEIGHT_PRESETS_MM = [70, 85, 95, 110, 130];

const FigureLayoutModal = ({
  open,
  onClose,
  figureSummary,
  onUpdateDefaults,
  onUpdateFigure,
  onResetFigure,
  onResetAll,
  onJumpLine,
  onOpenAssets,
}) => {
  const dlgRef = useRef(null);

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const defaults = figureSummary?.defaults || DEFAULT_FIGURE_CONFIG;
  const figures = figureSummary?.figures || [];
  const stats = figureSummary?.stats || { total: 0, linked: 0, missing: 0, customized: 0, warnCount: 0, errorCount: 0 };

  const chapters = useMemo(() => {
    const groups = [];
    const map = new Map();
    for (const fig of figures) {
      if (!map.has(fig.chapterKey)) {
        const g = { key: fig.chapterKey, title: fig.chapterTitle, items: [] };
        map.set(fig.chapterKey, g);
        groups.push(g);
      }
      map.get(fig.chapterKey).items.push(fig);
    }
    return groups;
  }, [figures]);

  const warnTotal = stats.warnCount + stats.errorCount;

  return (
    <Dialog
      ref={dlgRef}
      id="figureLayoutDialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="panel-head">
        <div className="head-left">
          <h2>图片排版管理</h2>
          <div className="badges">
            <span className="badge">共 {stats.total} 张</span>
            {stats.customized > 0 && <span className="badge accent">已微调 {stats.customized} 张</span>}
            {stats.missing > 0 && <span className="badge warn">待关联 {stats.missing} 张</span>}
            {warnTotal > 0 && <span className="badge danger">DPI 预警 {warnTotal} 张</span>}
          </div>
        </div>
        <div className="head-actions">
          <PillActionButton compact onClick={onResetAll}>
            全部恢复默认
          </PillActionButton>
          <PillActionButton compact ariaLabel="关闭图片排版面板" onClick={onClose}>
            关闭
          </PillActionButton>
        </div>
      </div>

      <div className="modal-body">
        <section className="defaults-card">
          <div className="section-title">
            <strong>全局默认策略</strong>
            <span className="sub">未单独调过的图片自动按宽高比自适应，更改同步写入文首 YAML Frontmatter</span>
          </div>

          <div className="defaults-grid">
            <div className="ctrl-group">
              <label>默认分页与浮动</label>
              <div className="seg-row">
                {FLOAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={defaults.float === opt.value ? "seg-btn active" : "seg-btn"}
                    onClick={() => onUpdateDefaults({ float: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ctrl-group">
              <label>
                竖图限高上限 <strong>{(defaults.maxHeightMm / 10).toFixed(1)} cm</strong>
              </label>
              <div className="preset-row">
                {HEIGHT_PRESETS_MM.map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    className={Math.abs(defaults.maxHeightMm - mm) < 1 ? "chip active" : "chip"}
                    onClick={() => onUpdateDefaults({ maxHeightMm: mm })}
                  >
                    {(mm / 10).toFixed(1).replace(/\.0$/, "")}cm
                  </button>
                ))}
                <input
                  type="range"
                  min={60}
                  max={150}
                  step={5}
                  value={defaults.maxHeightMm}
                  aria-label="竖图限高上限"
                  onChange={(e) => onUpdateDefaults({ maxHeightMm: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="ctrl-group">
              <label>
                横图默认宽度 <strong>{Math.round(defaults.wideWidthPct)}%</strong>
              </label>
              <div className="slider-line">
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={1}
                  value={defaults.wideWidthPct}
                  aria-label="横图默认宽度"
                  onChange={(e) => onUpdateDefaults({ wideWidthPct: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="ctrl-group">
              <label>
                方图默认宽度 <strong>{Math.round(defaults.squareWidthPct)}%</strong>
              </label>
              <div className="slider-line">
                <input
                  type="range"
                  min={40}
                  max={90}
                  step={1}
                  value={defaults.squareWidthPct}
                  aria-label="方图默认宽度"
                  onChange={(e) => onUpdateDefaults({ squareWidthPct: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
        </section>

        {!figures.length ? (
          <div className="empty-box">
            当前文稿尚未检测到 Markdown 插图（<code>![图题](文件名.png)</code>）。插入图片并导入附件后，可在此统一调宽、切换浮动和检查印刷 DPI。
          </div>
        ) : (
          <div className="chapter-list">
            {chapters.map((ch) => (
              <section key={ch.key} className="chapter-block">
                <div className="chapter-head">
                  <span>{ch.title}</span>
                  <span className="count">{ch.items.length} 张</span>
                </div>
                <div className="fig-cards">
                  {ch.items.map((fig) => {
                    const isAuto = fig.metrics.isAutoWidth;
                    const ovFloat = fig.override?.float || "";
                    const widthRounded = Math.round(fig.metrics.widthPct);
                    const dimText = fig.dims
                      ? `${Math.round(fig.dims.widthPx)} × ${Math.round(fig.dims.heightPx)} px → ${fig.metrics.widthMm.toFixed(1)} × ${fig.metrics.heightMm?.toFixed(1) || "?"} mm`
                      : "未关联图片附件";
                    return (
                      <div key={fig.figKey} className={`fig-card ${fig.isCustomized ? "customized" : ""}`}>
                        <div className="thumb-wrap">
                          {fig.dataUrl ? (
                            <img src={fig.dataUrl} alt={fig.alt || fig.src} />
                          ) : (
                            <div className="thumb-missing">
                              <span>缺附件</span>
                              <button type="button" className="link-btn" onClick={onOpenAssets}>
                                添加
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="fig-main">
                          <div className="fig-top">
                            <span className="fig-no">{fig.figNumber}</span>
                            <strong className="fig-cap">{fig.alt || "（未填图题）"}</strong>
                            <span className={`dpi-pill ${fig.health.level}`}>{fig.health.label}</span>
                            <button
                              type="button"
                              className="line-btn"
                              onClick={() => {
                                onClose();
                                onJumpLine(fig.line);
                              }}
                            >
                              第 {fig.line} 行
                            </button>
                          </div>

                          <div className="fig-sub">
                            <code>{fig.src}</code>
                            <span>{dimText}</span>
                            {fig.metrics.heightClamped && <span className="tag-note">已触发限高保护</span>}
                            {fig.inContainer && <span className="tag-note">容器内固定</span>}
                          </div>

                          {fig.health.advice && (
                            <div className={`fig-advice ${fig.health.level}`}>{fig.health.advice}</div>
                          )}

                          <div className="fig-controls">
                            <div className="ctrl-inline">
                              <span className="lbl">宽度</span>
                              <button
                                type="button"
                                className={isAuto ? "chip active" : "chip"}
                                onClick={() => onUpdateFigure(fig.figKey, { width: null })}
                              >
                                自动
                              </button>
                              {WIDTH_PRESETS.map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  className={!isAuto && widthRounded === pct ? "chip active" : "chip"}
                                  onClick={() => onUpdateFigure(fig.figKey, { width: `${pct}%` })}
                                >
                                  {pct}%
                                </button>
                              ))}
                              <input
                                type="range"
                                min={25}
                                max={100}
                                step={1}
                                value={widthRounded}
                                aria-label={`${fig.figNumber} 宽度`}
                                onChange={(e) => onUpdateFigure(fig.figKey, { width: `${e.target.value}%` })}
                              />
                              <span className="val-pct">{widthRounded}%</span>
                            </div>

                            <div className="ctrl-inline">
                              <span className="lbl">浮动</span>
                              <button
                                type="button"
                                className={!ovFloat ? "chip active" : "chip"}
                                onClick={() => onUpdateFigure(fig.figKey, { float: null })}
                              >
                                跟随全局
                              </button>
                              {FLOAT_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  className={ovFloat === opt.value ? "chip active" : "chip"}
                                  onClick={() => onUpdateFigure(fig.figKey, { float: opt.value })}
                                >
                                  {opt.label}
                                </button>
                              ))}
                              {fig.isCustomized && (
                                <button
                                  type="button"
                                  className="reset-link"
                                  onClick={() => onResetFigure(fig.figKey)}
                                >
                                  重置此图
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <div className="modal-foot">
        <span>正文保持纯标准 Markdown，所有排版调整集中保存在文首 YAML（figure-defaults / figures）。多图并排、子图 (a)(b) 与动态交叉引用将在第二阶段提供。</span>
      </div>
    </Dialog>
  );
};

const Dialog = styled.dialog`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 0;
  width: min(980px, 95vw);
  max-height: 88vh;
  color: var(--ink);
  box-shadow: 0 20px 60px rgba(0, 5, 75, 0.18);
  overflow: hidden;

  &[open] {
    display: flex;
    flex-direction: column;
  }

  &::backdrop {
    background: rgba(19, 21, 35, 0.42);
    backdrop-filter: blur(2px);
  }

  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 14px 18px;
    border-bottom: 1px solid var(--line);
    background: var(--surface-bar);
    flex-wrap: wrap;
  }

  .head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .panel-head h2 {
    margin: 0;
    font-size: 16px;
    color: var(--ink-navy);
  }

  .badges {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .badge {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--surface-soft);
    border: 1px solid var(--line);
    color: var(--ink-body);
  }

  .badge.accent {
    background: var(--primary-soft);
    border-color: var(--primary-soft-border);
    color: var(--primary);
  }

  .badge.warn {
    background: var(--tag-soon-bg);
    border-color: var(--tag-soon-border);
    color: var(--tag-soon-fg);
  }

  .badge.danger {
    background: rgba(224, 71, 60, 0.12);
    border-color: rgba(224, 71, 60, 0.3);
    color: var(--danger);
  }

  .head-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .modal-body {
    flex: 1;
    overflow: auto;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .defaults-card {
    background: var(--surface-soft);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 12px 14px;
  }

  .section-title {
    display: flex;
    align-items: baseline;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .section-title strong {
    font-size: 14px;
    color: var(--ink-navy);
  }

  .section-title .sub {
    font-size: 12.5px;
    color: var(--muted);
  }

  .defaults-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 16px;
  }

  @media (max-width: 720px) {
    .defaults-grid {
      grid-template-columns: 1fr;
    }
  }

  .ctrl-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .ctrl-group label {
    font-size: 12.5px;
    color: var(--ink-body);
  }

  .ctrl-group label strong {
    color: var(--primary);
    margin-left: 4px;
  }

  .seg-row,
  .preset-row,
  .slider-line {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  .seg-btn,
  .chip {
    font-size: 12px;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink-body);
  }

  .seg-btn.active,
  .chip.active {
    background: var(--primary);
    border-color: var(--primary);
    color: #fff;
  }

  input[type="range"] {
    accent-color: var(--primary);
    flex: 1;
    min-width: 90px;
    max-width: 170px;
    cursor: pointer;
  }

  .empty-box {
    padding: 28px 18px;
    text-align: center;
    color: var(--muted);
    background: var(--surface-soft);
    border: 1px dashed var(--line-strong);
    border-radius: 14px;
    font-size: 14px;
  }

  .chapter-list {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .chapter-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ink-navy);
    padding: 4px 2px 6px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }

  .chapter-head .count {
    font-size: 12px;
    font-weight: 500;
    color: var(--muted);
  }

  .fig-cards {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .fig-card {
    display: flex;
    gap: 14px;
    padding: 12px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
  }

  .fig-card.customized {
    border-color: var(--primary-soft-border);
    background: var(--primary-soft);
  }

  @media (max-width: 680px) {
    .fig-card {
      flex-direction: column;
    }
  }

  .thumb-wrap {
    width: 92px;
    height: 76px;
    flex-shrink: 0;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .thumb-wrap img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .thumb-missing {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 11.5px;
    color: var(--muted);
  }

  .link-btn,
  .line-btn,
  .reset-link {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 999px;
  }

  .reset-link {
    color: var(--danger);
    border-color: rgba(224, 71, 60, 0.35);
    margin-left: auto;
  }

  .fig-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .fig-top {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .fig-no {
    font-size: 12.5px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--surface-soft);
    border: 1px solid var(--line);
    color: var(--ink-navy);
  }

  .fig-cap {
    font-size: 14px;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .dpi-pill {
    font-size: 11.5px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface-soft);
    color: var(--muted);
  }

  .dpi-pill.ok {
    color: #0f766e;
    border-color: rgba(15, 118, 110, 0.28);
    background: rgba(20, 184, 166, 0.12);
  }

  .dpi-pill.warn {
    color: #b45309;
    border-color: rgba(245, 158, 11, 0.35);
    background: rgba(245, 158, 11, 0.12);
  }

  .dpi-pill.error {
    color: var(--danger);
    border-color: rgba(224, 71, 60, 0.35);
    background: rgba(224, 71, 60, 0.12);
  }

  .line-btn {
    margin-left: auto;
  }

  .fig-sub {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12px;
    color: var(--muted);
  }

  .fig-sub code {
    font-size: 11.5px;
    background: var(--surface-soft);
    padding: 1px 6px;
    border-radius: 5px;
  }

  .tag-note {
    font-size: 11.5px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--primary-soft);
    color: var(--primary);
  }

  .fig-advice {
    font-size: 12px;
    padding: 4px 8px;
    border-radius: 8px;
  }

  .fig-advice.warn {
    background: rgba(245, 158, 11, 0.12);
    color: #b45309;
  }

  .fig-advice.error {
    background: rgba(224, 71, 60, 0.12);
    color: var(--danger);
  }

  .fig-controls {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 2px;
  }

  .ctrl-inline {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  .ctrl-inline .lbl {
    font-size: 12px;
    color: var(--muted);
    width: 32px;
    flex-shrink: 0;
  }

  .val-pct {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-navy);
    min-width: 38px;
  }

  .modal-foot {
    padding: 10px 18px;
    border-top: 1px solid var(--line);
    background: var(--surface-bar);
    font-size: 12px;
    color: var(--muted);
  }
`;

export default FigureLayoutModal;
