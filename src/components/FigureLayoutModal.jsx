import React, { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import PillActionButton from "./PillActionButton.jsx";
import { DEFAULT_FIGURE_CONFIG } from "../lib/figureLayout.js";
import { attachDialogLightDismissFallback } from "../lib/dialogUtils.js";

const FLOAT_OPTIONS = [
  { value: "auto", label: "智能浮动" },
  { value: "none", label: "原地固定" },
  { value: "top", label: "页顶" },
  { value: "bottom", label: "页底" },
];

const WIDTH_PRESETS = [50, 65, 80, 100];
const GROUP_WIDTH_PRESETS = [80, 90, 96, 100];
const HEIGHT_PRESETS_MM = [70, 85, 95, 110, 130];

const FigureLayoutModal = ({
  open,
  onClose,
  figureSummary,
  onUpdateDefaults,
  onUpdateFigure,
  onResetFigure,
  onResetAll,
  onCreateGroup,
  onUpdateGroup,
  onUngroup,
  onCopyRef,
  onInsertRef,
  onJumpLine,
  onOpenAssets,
}) => {
  const dlgRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  const [selectedKeys, setSelectedKeys] = useState([]);

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return undefined;
    if (open) {
      if (!dlg.open) dlg.showModal();
      return attachDialogLightDismissFallback(dlg, () => {
        if (openRef.current) onClose?.();
      });
    }
    if (dlg.open) dlg.close();
    return undefined;
  }, [open, onClose]);

  // Keep selectedKeys valid against current ungrouped standalone figures
  useEffect(() => {
    if (!figureSummary) {
      setSelectedKeys([]);
      return;
    }
    setSelectedKeys((prev) =>
      prev.filter((k) => {
        const fig = figureSummary.byKey.get(k);
        return fig && fig.isStandalone && !fig.groupKey;
      })
    );
  }, [figureSummary]);

  const defaults = figureSummary?.defaults || DEFAULT_FIGURE_CONFIG;
  const figures = figureSummary?.figures || [];
  const stats = figureSummary?.stats || {
    total: 0,
    linked: 0,
    missing: 0,
    customized: 0,
    groupCount: 0,
    warnCount: 0,
    errorCount: 0,
  };

  const selectionCheck = useMemo(() => {
    if (!figureSummary || selectedKeys.length < 2) {
      return { ok: false, orderedKeys: [], reason: "勾选正文中相邻的 2~4 张独立插图，即可一键合并成子图或并排排版。" };
    }
    if (selectedKeys.length > 4) {
      return { ok: false, orderedKeys: [], reason: "单组最多支持 4 张插图（2×2 网格），请减少勾选数量。" };
    }
    const items = selectedKeys
      .map((k) => figureSummary.byKey.get(k))
      .filter(Boolean)
      .sort((a, b) => a.index - b.index);
    if (items.length !== selectedKeys.length) {
      return { ok: false, orderedKeys: [], reason: "所选图片已变更，请重新勾选。" };
    }
    for (let i = 1; i < items.length; i++) {
      const prev = items[i - 1];
      const cur = items[i];
      if (
        cur.index !== prev.index + 1 ||
        cur.paraBlockIndex !== prev.paraBlockIndex + 1 ||
        cur.chapterKey !== prev.chapterKey
      ) {
        return {
          ok: false,
          orderedKeys: [],
          reason: "仅支持合并正文中紧邻连续的独立插图（中间不能夹有正文段落、标题或表格）。",
        };
      }
    }
    return { ok: true, orderedKeys: items.map((x) => x.figKey), reason: "" };
  }, [figureSummary, selectedKeys]);

  const chapters = useMemo(() => {
    const groups = [];
    const map = new Map();
    const seenGroupKeys = new Set();
    for (const fig of figures) {
      if (!map.has(fig.chapterKey)) {
        const g = { key: fig.chapterKey, title: fig.chapterTitle, entries: [] };
        map.set(fig.chapterKey, g);
        groups.push(g);
      }
      if (fig.groupKey && figureSummary?.groupByAnyKey?.has(fig.figKey)) {
        if (!seenGroupKeys.has(fig.groupKey)) {
          seenGroupKeys.add(fig.groupKey);
          map.get(fig.chapterKey).entries.push({
            kind: "group",
            group: figureSummary.groupByAnyKey.get(fig.figKey),
          });
        }
      } else {
        map.get(fig.chapterKey).entries.push({ kind: "single", fig });
      }
    }
    return groups;
  }, [figureSummary, figures]);

  const toggleSelectKey = (key) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const warnTotal = stats.warnCount + stats.errorCount;

  return (
    <Dialog
      ref={dlgRef}
      id="figureLayoutDialog"
      data-mwg-dialog=""
      closedby="any"
      aria-labelledby="figure-layout-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (openRef.current) onClose?.();
      }}
      onClose={() => {
        if (openRef.current) onClose?.();
      }}
    >
      <div className="panel-head">
        <div className="head-left">
          <h2 id="figure-layout-heading">图片排版管理</h2>
          <div className="badges">
            <span className="badge">共 {stats.total} 张</span>
            {stats.groupCount > 0 && <span className="badge accent">并排组 {stats.groupCount} 组</span>}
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
              <span className="ctrl-heading">默认分页与浮动</span>
              <div className="seg-row" role="group" aria-label="默认分页与浮动">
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
              <label htmlFor="fig-max-height">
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
                  id="fig-max-height"
                  type="range"
                  min={60}
                  max={150}
                  step={5}
                  value={defaults.maxHeightMm}
                  onChange={(e) => onUpdateDefaults({ maxHeightMm: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="ctrl-group">
              <label htmlFor="fig-wide-width">
                横图默认宽度 <strong>{Math.round(defaults.wideWidthPct)}%</strong>
              </label>
              <div className="slider-line">
                <input
                  id="fig-wide-width"
                  type="range"
                  min={50}
                  max={100}
                  step={1}
                  value={defaults.wideWidthPct}
                  onChange={(e) => onUpdateDefaults({ wideWidthPct: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="ctrl-group">
              <label htmlFor="fig-square-width">
                方图默认宽度 <strong>{Math.round(defaults.squareWidthPct)}%</strong>
              </label>
              <div className="slider-line">
                <input
                  id="fig-square-width"
                  type="range"
                  min={40}
                  max={90}
                  step={1}
                  value={defaults.squareWidthPct}
                  onChange={(e) => onUpdateDefaults({ squareWidthPct: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
        </section>

        {selectedKeys.length > 0 && (
          <div className={`group-toolbar ${selectionCheck.ok ? "ready" : "invalid"}`}>
            <div className="gt-info">
              <strong>已选 {selectedKeys.length} 张插图</strong>
              <span>{selectionCheck.ok ? "相邻独立插图已就绪，可合并排版：" : selectionCheck.reason}</span>
            </div>
            <div className="gt-actions">
              <button
                type="button"
                className="chip active"
                disabled={!selectionCheck.ok}
                onClick={() => {
                  onCreateGroup(selectionCheck.orderedKeys, "subfigure");
                  setSelectedKeys([]);
                }}
              >
                合并为子图 (a)(b)
              </button>
              <button
                type="button"
                className="chip active"
                disabled={!selectionCheck.ok}
                onClick={() => {
                  onCreateGroup(selectionCheck.orderedKeys, "side-by-side");
                  setSelectedKeys([]);
                }}
              >
                并排独立图号
              </button>
              <button type="button" className="chip" onClick={() => setSelectedKeys([])}>
                取消选择
              </button>
            </div>
          </div>
        )}

        {!figures.length ? (
          <div className="empty-box">
            当前文稿尚未检测到 Markdown 插图（<code>![图题](文件名.png)</code>）。插入图片并导入附件后，可在此统一调宽、合并子图、切换浮动与插入动态交叉引用。
          </div>
        ) : (
          <div className="chapter-list">
            {chapters.map((ch) => (
              <section key={ch.key} className="chapter-block">
                <div className="chapter-head">
                  <span>{ch.title}</span>
                  <span className="count">{ch.entries.length} 项</span>
                </div>
                <div className="fig-cards">
                  {ch.entries.map((entry) => {
                    if (entry.kind === "group") {
                      const grp = entry.group;
                      const gm = grp.metrics;
                      const widthRounded = Math.round(gm.groupWidthPct);
                      const ovFloat = grp.entry.float || "";
                      return (
                        <div key={`grp-${grp.groupKey}`} className="group-card">
                          <div className="group-head">
                            <span className="fig-no">{grp.groupNumber}</span>
                            <span className="tag-note">
                              {grp.mode === "subfigure" ? "共享主图号 · 子图 (a)(b)" : "并排独立编号"}
                            </span>
                            <span className="sub">共 {grp.items.length} 张 · {gm.cols} 列</span>
                            <div className="group-head-btns">
                              <button
                                type="button"
                                className="line-btn"
                                onClick={() => {
                                  onClose();
                                  onJumpLine(grp.line);
                                }}
                              >
                                第 {grp.line} 行
                              </button>
                              <button
                                type="button"
                                className="reset-link"
                                onClick={() => onUngroup(grp.groupKey)}
                              >
                                拆分组合
                              </button>
                            </div>
                          </div>

                          <div className="group-thumbs">
                            {grp.items.map((it, idx) => (
                              <div key={it.figKey} className="g-thumb">
                                <div className="g-thumb-img">
                                  {it.dataUrl ? (
                                    <img src={it.dataUrl} alt={it.alt || it.src} />
                                  ) : (
                                    <span className="muted">缺附件</span>
                                  )}
                                </div>
                                <div className="g-thumb-meta">
                                  <span className="g-lbl">
                                    {grp.mode === "subfigure" ? `(${String.fromCharCode(97 + idx)})` : it.figNumber}
                                  </span>
                                  <span className={`dpi-pill ${it.health.level}`}>{it.health.label}</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="fig-controls">
                            <div className="ctrl-inline">
                              <span className="lbl">模式</span>
                              <button
                                type="button"
                                className={grp.mode === "subfigure" ? "chip active" : "chip"}
                                onClick={() => onUpdateGroup(grp.groupKey, { mode: "subfigure" })}
                              >
                                子图 (a)(b)
                              </button>
                              <button
                                type="button"
                                className={grp.mode === "side-by-side" ? "chip active" : "chip"}
                                onClick={() => onUpdateGroup(grp.groupKey, { mode: "side-by-side" })}
                              >
                                并排独立编号
                              </button>
                              {grp.items.length >= 3 && (
                                <>
                                  <span className="lbl-sep">|</span>
                                  <button
                                    type="button"
                                    className={gm.cols === 2 ? "chip active" : "chip"}
                                    onClick={() => onUpdateGroup(grp.groupKey, { cols: 2 })}
                                  >
                                    2 列{grp.items.length === 4 ? " (2×2)" : ""}
                                  </button>
                                  <button
                                    type="button"
                                    className={gm.cols === 3 ? "chip active" : "chip"}
                                    onClick={() => onUpdateGroup(grp.groupKey, { cols: 3 })}
                                  >
                                    3 列
                                  </button>
                                </>
                              )}
                              <span className="lbl-sep">|</span>
                              <button
                                type="button"
                                className={gm.alignHeight ? "chip active" : "chip"}
                                onClick={() => onUpdateGroup(grp.groupKey, { alignHeight: !gm.alignHeight })}
                              >
                                等高对齐：{gm.alignHeight ? "开" : "关"}
                              </button>
                            </div>

                            {grp.mode === "subfigure" && (
                              <div className="ctrl-inline">
                                <span className="lbl">总图题</span>
                                <input
                                  type="text"
                                  className="text-input"
                                  value={grp.caption}
                                  placeholder="填写总图题（例如：顶板与底板 PCB 布局对比）"
                                  onChange={(e) => onUpdateGroup(grp.groupKey, { caption: e.target.value })}
                                />
                                <button
                                  type="button"
                                  className="chip"
                                  onClick={() => onCopyRef({ kind: "group-parent", groupKey: grp.groupKey })}
                                >
                                  复制主引用
                                </button>
                                <button
                                  type="button"
                                  className="chip"
                                  onClick={() => onInsertRef({ kind: "group-parent", groupKey: grp.groupKey })}
                                >
                                  插入正文
                                </button>
                              </div>
                            )}

                            <div className="ctrl-inline">
                              <span className="lbl">行宽</span>
                              <button
                                type="button"
                                className={gm.isAutoWidth ? "chip active" : "chip"}
                                onClick={() => onUpdateGroup(grp.groupKey, { width: null })}
                              >
                                自动
                              </button>
                              {GROUP_WIDTH_PRESETS.map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  className={!gm.isAutoWidth && widthRounded === pct ? "chip active" : "chip"}
                                  onClick={() => onUpdateGroup(grp.groupKey, { width: `${pct}%` })}
                                >
                                  {pct}%
                                </button>
                              ))}
                              <input
                                type="range"
                                min={50}
                                max={100}
                                step={1}
                                value={widthRounded}
                                aria-label={`${grp.groupNumber} 组合宽度`}
                                onChange={(e) => onUpdateGroup(grp.groupKey, { width: `${e.target.value}%` })}
                              />
                              <span className="val-pct">{widthRounded}%</span>
                            </div>

                            <div className="ctrl-inline">
                              <span className="lbl">浮动</span>
                              <button
                                type="button"
                                className={!ovFloat ? "chip active" : "chip"}
                                onClick={() => onUpdateGroup(grp.groupKey, { float: null })}
                              >
                                跟随全局
                              </button>
                              {FLOAT_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  className={ovFloat === opt.value ? "chip active" : "chip"}
                                  onClick={() => onUpdateGroup(grp.groupKey, { float: opt.value })}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <div className="sub-ref-list">
                              {grp.items.map((it, idx) => (
                                <div key={it.figKey} className="sub-ref-row">
                                  <span className="sub-no">{it.figNumber}</span>
                                  <span className="sub-alt">{it.alt || it.src}</span>
                                  {it.id && <code className="id-tag">#{it.id}</code>}
                                  <div className="sub-ref-btns">
                                    <button
                                      type="button"
                                      className="chip"
                                      onClick={() =>
                                        onCopyRef({ kind: "group-child", groupKey: grp.groupKey, childIndex: idx })
                                      }
                                    >
                                      复制引用
                                    </button>
                                    <button
                                      type="button"
                                      className="chip"
                                      onClick={() =>
                                        onInsertRef({ kind: "group-child", groupKey: grp.groupKey, childIndex: idx })
                                      }
                                    >
                                      插入正文
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const fig = entry.fig;
                    const isAuto = fig.metrics.isAutoWidth;
                    const ovFloat = fig.override?.float || "";
                    const widthRounded = Math.round(fig.metrics.widthPct);
                    const dimText = fig.dims
                      ? `${Math.round(fig.dims.widthPx)} × ${Math.round(fig.dims.heightPx)} px → ${fig.metrics.widthMm.toFixed(1)} × ${fig.metrics.heightMm?.toFixed(1) || "?"} mm`
                      : "未关联图片附件";
                    const checked = selectedKeys.includes(fig.figKey);
                    return (
                      <div key={fig.figKey} className={`fig-card ${fig.isCustomized ? "customized" : ""}`}>
                        <label
                          className={`select-col ${!fig.isStandalone ? "disabled" : ""}`}
                          title={fig.isStandalone ? "勾选相邻插图以合并成组" : "非独立段落图片暂不支持成组"}
                        >
                          <input
                            type="checkbox"
                            disabled={!fig.isStandalone}
                            checked={checked}
                            onChange={() => toggleSelectKey(fig.figKey)}
                          />
                        </label>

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
                            {fig.id && <code className="id-tag">#{fig.id}</code>}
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
                              <span className="lbl-sep">|</span>
                              <button
                                type="button"
                                className="chip"
                                onClick={() => onCopyRef({ kind: "single", figKey: fig.figKey })}
                              >
                                复制引用
                              </button>
                              <button
                                type="button"
                                className="chip"
                                onClick={() => onInsertRef({ kind: "single", figKey: fig.figKey })}
                              >
                                插入正文
                              </button>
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
        <span>勾选相邻图片可一键合并子图 (a)(b) 或并排独立编号；点击「复制引用 / 插入正文」生成动态引用 [](#fig-xxx)，增删或合并图片后编号全自动更新。</span>
      </div>
    </Dialog>
  );
};

const Dialog = styled.dialog`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 0;
  width: min(1020px, 95vw);
  max-height: 88vh;
  max-height: 88dvh;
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

  .sub {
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

  .ctrl-group label,
  .ctrl-group .ctrl-heading {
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

  .group-toolbar {
    position: sticky;
    top: 0;
    z-index: 4;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--primary-soft-border);
    background: var(--primary-soft);
    box-shadow: var(--shadow-soft);
  }

  .group-toolbar.invalid {
    border-color: var(--tag-soon-border);
    background: var(--tag-soon-bg);
  }

  .gt-info {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 13px;
  }

  .gt-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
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

  .fig-card,
  .group-card {
    padding: 12px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
  }

  .fig-card {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .fig-card.customized,
  .group-card {
    border-color: var(--primary-soft-border);
    background: var(--primary-soft);
  }

  .group-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .group-head {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .group-head-btns {
    margin-left: auto;
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .group-thumbs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 8px;
  }

  .g-thumb {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
  }

  .g-thumb-img {
    height: 64px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .g-thumb-img img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .g-thumb-meta {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
  }

  .g-lbl {
    font-weight: 700;
    color: var(--ink-navy);
  }

  .select-col {
    display: flex;
    align-items: center;
    padding-top: 6px;
    cursor: pointer;
  }

  .select-col.disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .select-col input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: var(--primary);
    cursor: inherit;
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
    background: var(--surface);
    border: 1px solid var(--line);
    color: var(--ink-navy);
  }

  .fig-cap {
    font-size: 14px;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .id-tag {
    font-size: 11.5px;
    background: var(--surface);
    border: 1px solid var(--line);
    padding: 1px 6px;
    border-radius: 6px;
    color: var(--primary);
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
    background: var(--surface);
    border: 1px solid var(--primary-soft-border);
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
    min-width: 36px;
    flex-shrink: 0;
  }

  .lbl-sep {
    color: var(--line-strong);
    margin: 0 2px;
  }

  .text-input {
    flex: 1;
    min-width: 180px;
    font: inherit;
    font-size: 12.5px;
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
  }

  .val-pct {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-navy);
    min-width: 38px;
  }

  .sub-ref-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-top: 4px;
    padding-top: 6px;
    border-top: 1px dashed var(--line-strong);
  }

  .sub-ref-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12px;
  }

  .sub-no {
    font-weight: 700;
    color: var(--ink-navy);
  }

  .sub-alt {
    color: var(--ink-body);
    flex: 1;
    min-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sub-ref-btns {
    display: flex;
    gap: 4px;
    margin-left: auto;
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
