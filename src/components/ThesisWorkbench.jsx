import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { examine, unifiedDiff } from "../lib/checks.js";
import { renderPreview } from "../lib/preview.js";
import { updatePosterFrontmatterFields, uriKey } from "../lib/md2typst.js";
import {
  buildPdf,
  loadLocalSystemFonts,
  loadManualFontFiles,
  loadRulesAndExample,
  renderPosterLiveSvg,
  supportsLocalFontsApi,
} from "../lib/compiler.js";
import {
  DOC_CONFIG,
  DOC_OPTION_LABELS,
  DOC_ORDER,
  detectExplicitDocType,
  getPaperCSS,
  isPosterDocType,
  renderPreviewHeaderHtml,
} from "../lib/docConfig.js";
import {
  DEFAULT_FIGURE_CONFIG,
  extractDocumentFigures,
  generateUniqueFigureId,
  isFullFigureDocType,
  parseFigureFrontmatter,
  probeImageDimensions,
  splitFigureKey,
  updateFigureFrontmatter,
} from "../lib/figureLayout.js";
import ExportButton from "./ExportButton.jsx";
import ImportMdButton from "./ImportMdButton.jsx";
import TransferButton from "./TransferButton.jsx";
import DocTypeSelect from "./DocTypeSelect.jsx";
import CodeEditorPane from "./CodeEditorPane.jsx";
import ConfirmCardModal from "./ConfirmCardModal.jsx";
import FigureLayoutModal from "./FigureLayoutModal.jsx";
import PillActionButton from "./PillActionButton.jsx";
import PosterTypographyBar from "./PosterTypographyBar.jsx";
import { attachDialogLightDismissFallback } from "../lib/dialogUtils.js";

const MAX_MD = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 99;
const MAX_SINGLE_ATTACHMENT = 50 * 1024 * 1024;
const MAX_TOTAL_ATTACHMENTS = 100 * 1024 * 1024;
const PREVIEW_THUMB_MAX_DIM = 800;
const PREVIEW_THUMB_MIN_BYTES = 220 * 1024;
const DEFAULT_STORAGE_KEY = "thesis-desk-sztu-pages-v3";
const DEFAULT_PREV_KEY = "thesis-desk-sztu-pages-v2";
const DEFAULT_LEGACY_KEY = "thesis-desk-sztu-pages-v1";

const RULE_LABELS = {
  COVER: "封面",
  DECL: "诚信声明",
  TOC: "目录",
  KZH: "中文关键词",
  KEN: "英文关键词",
  ABSLABEL: "摘要标签",
  ABS: "摘要",
  HEAD: "标题层级",
  HSTYLE: "标题样式",
  FIG: "插图",
  TAB: "表格",
  EQ: "公式",
  UNIT: "计量单位",
  BODY: "正文",
  LIST: "列表",
  CITE: "引文",
  REF: "参考文献",
  ACK: "致谢",
  APPX: "附录",
  PAGE: "页面版式",
  CHECK: "结构检查",
  "TB-COVER": "封面信息",
  "TB-NOTICE": "须知页",
  "TB-CONTENT": "基本内容与要求",
  "TB-SCHED": "进度安排",
  "TB-REF": "参考文献",
  "TB-TOPIC": "选题信息",
  "TB-SIGN": "独立签字页",
  "TB-PAGE": "页面版式",
  "TB-CHECK": "结构检查",
  "PR-HEAD": "表头信息",
  "PR-BODY": "正文栏目",
  "PR-REF": "参考文献",
  "PR-CITE": "引文跳转",
  "PR-SIGN": "独立签字页",
  "PR-PAGE": "页面版式",
  "PR-CHECK": "结构检查",
  "GD-HEAD": "表头信息",
  "GD-ROW": "指导记录",
  "GD-PAGE": "页面版式",
  "GD-CHECK": "结构检查",
  "MT-HEAD": "表头信息",
  "MT-BODY": "正文栏目",
  "MT-TEACHER": "教师勾选与签字",
  "MT-CHECK": "结构检查",
  "RV-HEAD": "表头信息",
  "RV-BODY": "评语与成绩",
  "RV-CHECK": "结构检查",
  "DF-HEAD": "表头信息",
  "DF-QA": "答辩问答与落款",
  "DF-CHECK": "结构检查",
  "GR-HEAD": "表头信息",
  "GR-OPINION": "小组意见与成绩",
  "GR-CHECK": "结构检查",
  "PRP-COVER": "封面信息",
  "PRP-TOC": "自动目录",
  "PRP-ABS": "摘要",
  "PRP-BODY": "正文与标题",
  "PRP-PAGE": "页眉页脚",
  "PRP-EVAL": "批阅与成绩末页",
  "PRP-CHECK": "结构检查",
  "HA-HEAD": "表头与来源",
  "HA-TIME": "学时统计",
  "HA-REASON": "申报理由",
  "HA-OPINION": "教师与小组意见",
  "HA-PAGE": "单页容量",
  "HA-NOTES": "填表说明",
  "HA-CHECK": "结构检查",
  "GRR-HEAD": "课程表头",
  "GRR-TABLE": "成绩明细表",
  "GRR-NOTE": "评分说明与绩点",
  "GRR-PAGE": "页面版式",
  "GRR-CHECK": "结构检查",
  "PST-HEAD": "海报信息",
  "PST-SERIES": "系列艺术字",
  "PST-AVATAR": "主讲人头像",
  "PST-BODY": "双栏正文",
  "PST-FOOTER": "二维码与联系区",
  "PST-PAGE": "A3 单页规格",
  "PST-CHECK": "结构检查",
  "ZD-HEAD": "报告信息",
  "ZD-LOGO": "校院徽与底图",
  "ZD-AVATAR": "报告人头像",
  "ZD-BODY": "双段正文",
  "ZD-PAGE": "A3 单页规格",
  "ZD-CHECK": "结构检查",
  "SYL-COVER": "封面信息",
  "SYL-INFO": "课程基本信息",
  "SYL-CONTENT": "教学内容",
  "SYL-OBE": "OBE 教学目标",
  "SYL-OUTLINE": "教学进度",
  "SYL-GRADING": "考核方式",
  "SYL-MATRIX": "毕业要求支撑",
  "SYL-PAGE": "页面版式",
  "SYL-CHECK": "结构检查",
};

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return "小于 1 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createInitialDrafts(docOrder = DOC_ORDER) {
  return Object.fromEntries(
    docOrder.map((k) => [k, { name: DOC_CONFIG[k].defaultName, source: "", dirty: false }])
  );
}

function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(String(rd.result));
    rd.onerror = () => reject(new Error("附件读取失败"));
    rd.readAsDataURL(file);
  });
}

async function buildRasterPreviewThumbnail(file, ext, rawBytes, dims) {
  const targetMime = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  }[ext];
  if (!targetMime) {
    return { previewBytes: null, dataUrl: await readDataUrl(file) };
  }
  const maxSide = dims ? Math.max(dims.width || 0, dims.height || 0) : 0;
  if (rawBytes.byteLength <= PREVIEW_THUMB_MIN_BYTES && maxSide > 0 && maxSide <= 900) {
    return { previewBytes: null, dataUrl: await readDataUrl(file) };
  }
  const objUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("图片解码失败"));
      el.src = objUrl;
    });
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) {
      return { previewBytes: null, dataUrl: await readDataUrl(file) };
    }
    const scale = Math.min(1, PREVIEW_THUMB_MAX_DIM / Math.max(natW, natH));
    const tw = Math.max(1, Math.round(natW * scale));
    const th = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { previewBytes: null, dataUrl: await readDataUrl(file) };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, tw, th);
    const quality = targetMime === "image/png" ? undefined : 0.85;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, targetMime, quality));
    if (blob && blob.type === targetMime && blob.size > 0 && blob.size < rawBytes.byteLength) {
      const thumbBytes = new Uint8Array(await blob.arrayBuffer());
      const dataUrl = await readDataUrl(blob);
      return { previewBytes: thumbBytes, dataUrl };
    }
  } catch {
    // Fallback cleanly to original bytes when thumbnail generation fails
  } finally {
    URL.revokeObjectURL(objUrl);
  }
  return { previewBytes: null, dataUrl: await readDataUrl(file) };
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const ThesisWorkbench = ({
  hidden = false,
  darkMode = false,
  docOrder = DOC_ORDER,
  defaultDocType = "thesis",
  storageKey = DEFAULT_STORAGE_KEY,
  legacyKeys = [DEFAULT_PREV_KEY, DEFAULT_LEGACY_KEY],
  headingTitle = "论文编辑室",
}) => {
  const [initData, setInitData] = useState(null);
  const [ready, setReady] = useState(false);
  const [docType, setDocType] = useState(defaultDocType);
  const [source, setSource] = useState("");
  const [currentName, setCurrentName] = useState((DOC_CONFIG[defaultDocType] || DOC_CONFIG.thesis).defaultName);
  const [dirty, setDirty] = useState(false);
  const [draftNote, setDraftNote] = useState("");
  const [mode, setMode] = useState("reading");
  const [filesMap, setFilesMap] = useState(() => new Map());
  const [status, setStatus] = useState({ text: "正在加载编辑器…", error: false });
  const [previewState, setPreviewState] = useState("等待载入");
  const [previewDoc, setPreviewDoc] = useState("");
  const [dragging, setDragging] = useState(false);
  const [building, setBuilding] = useState(false);
  const [resultState, setResultState] = useState(null);
  const [lastUndo, setLastUndo] = useState(null);
  const [modalState, setModalState] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [assetErr, setAssetErr] = useState("");
  const [selectedFigKey, setSelectedFigKey] = useState(null);
  const [figureModalOpen, setFigureModalOpen] = useState(false);

  const [schoolFontState, setSchoolFontState] = useState({
    buffers: [],
    label: "",
    hasZhongsong: false,
    hasCalibri: false,
    hasXingkai: false,
    hasFzxbs: false,
    hasYahei: false,
  });

  const draftsRef = useRef(createInitialDrafts(docOrder));
  const legacyKeysRef = useRef(legacyKeys);
  legacyKeysRef.current = legacyKeys;
  const revRef = useRef(0);
  const liveSeqRef = useRef(0);
  const previewTimerRef = useRef(null);
  const typstPosterSeqRef = useRef(0);
  const typstPosterTimerRef = useRef(null);
  const lastTypstPosterRef = useRef(null);
  const pdfUrlRef = useRef("");
  const darkModeRef = useRef(darkMode);
  const sourceRef = useRef(source);
  const docTypeRef = useRef(docType);
  const filesMapRef = useRef(filesMap);
  const modeRef = useRef(mode);
  const schoolFontStateRef = useRef(schoolFontState);
  const prevFontModeKeyRef = useRef("");
  const confirmResolverRef = useRef(null);
  const selectedFigKeyRef = useRef(selectedFigKey);
  const previewClickAttachedDocRef = useRef(null);
  const posterAssetsRef = useRef(null);
  darkModeRef.current = darkMode;
  sourceRef.current = source;
  docTypeRef.current = docType;
  filesMapRef.current = filesMap;
  modeRef.current = mode;
  schoolFontStateRef.current = schoolFontState;
  selectedFigKeyRef.current = selectedFigKey;
  posterAssetsRef.current = initData?.posterAssets || null;

  const textareaRef = useRef(null);
  const iframeRef = useRef(null);
  const scrollYRef = useRef(0);
  const mdInputRef = useRef(null);
  const assetInputRef = useRef(null);
  const fontInputRef = useRef(null);
  const dialogRef = useRef(null);
  const modalOpenRef = useRef(false);
  modalOpenRef.current = Boolean(modalState);

  const cfg = DOC_CONFIG[docType] || DOC_CONFIG[defaultDocType] || DOC_CONFIG.thesis;

  const katexCssUrl = useMemo(
    () => new URL("./vendor/katex/katex.min.css", window.location.href).href,
    []
  );
  const miSansRegularUrl = useMemo(
    () => new URL("./fonts/MiSans-Regular.ttf", window.location.href).href,
    []
  );
  const miSansBoldUrl = useMemo(
    () => new URL("./fonts/MiSans-Bold.ttf", window.location.href).href,
    []
  );

  const forgetResult = useCallback(() => {
    if (pdfUrlRef.current) {
      URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = "";
    }
    setResultState(null);
  }, []);

  const persistDrafts = useCallback(
    (nextDocType, nextName, nextSource, nextDirty, hasFiles) => {
      draftsRef.current[nextDocType] = {
        name: nextName,
        source: nextSource,
        dirty: nextDirty,
      };
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({
            docType: nextDocType,
            drafts: draftsRef.current,
            hadFiles: hasFiles,
          })
        );
      } catch {}
    },
    [storageKey]
  );

  const buildPosterFallbackDoc = useCallback(
    (html, isDark) => {
      const canvasBg = isDark ? "#141518" : "#f4f6fb";
      const posterFontCss =
        `@font-face{font-family:"MiSans";src:url("${miSansRegularUrl}") format("truetype");font-weight:400;font-style:normal;font-display:swap;}` +
        `@font-face{font-family:"MiSans";src:url("${miSansBoldUrl}") format("truetype");font-weight:700 800;font-style:normal;font-display:swap;}`;
      const fontOrigin = (() => {
        try {
          const o = new URL(miSansRegularUrl).origin;
          return o && o !== "null" ? o : "";
        } catch {
          return "";
        }
      })();
      const fontSrc = ["'self'", fontOrigin, "data:"].filter(Boolean).join(" ");
      return (
        '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
        `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; font-src ${fontSrc}; img-src data:; base-uri 'none'; form-action 'none'">` +
        `<style>${posterFontCss}html,body{margin:0;padding:12px;background:${canvasBg};min-height:100%;box-sizing:border-box}</style></head><body>` +
        html +
        "</body></html>"
      );
    },
    [miSansRegularUrl, miSansBoldUrl]
  );

  const buildPosterTypstIframeDoc = useCallback((svg, overflow, isDark) => {
    const canvasBg = isDark ? "#141518" : "#f4f6fb";
    const warnBg = isDark ? "rgba(220,38,38,.18)" : "#fef2f2";
    const warnBorder = isDark ? "rgba(248,113,113,.45)" : "#fecaca";
    const warnColor = isDark ? "#fca5a5" : "#b91c1c";
    const warnHtml = overflow
      ? `<div class="pst-overflow-warn">已超出单页 A3 有效区域（讲座摘要距下方二维码不足 5mm），请适当调小字号或行距，或精简文字。</div>`
      : "";
    return (
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">' +
      `<style>
        html,body{margin:0;padding:12px;background:${canvasBg};min-height:100%;box-sizing:border-box;font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif}
        .pst-stage{width:100%;display:flex;flex-direction:column;align-items:center;padding:8px 0 18px;gap:10px}
        .pst-overflow-warn{width:min(100%,660px);box-sizing:border-box;padding:9px 12px;border-radius:8px;background:${warnBg};border:1px solid ${warnBorder};color:${warnColor};font-size:13px;line-height:1.5;font-weight:600}
        .pst-typst-frame{width:min(100%,660px);aspect-ratio:297/420;border-radius:10px;overflow:hidden;box-shadow:0 16px 42px rgba(3,8,48,.34);background:#15128a;position:relative}
        .pst-typst-frame>svg{display:block;width:100%!important;height:auto!important;overflow:hidden!important}
        .tsel,.tsel span{color:transparent!important;pointer-events:none!important}
      </style></head><body>` +
      `<div class="pst-stage">${warnHtml}<div class="pst-typst-frame">${svg}</div></div>` +
      "</body></html>"
    );
  }, []);

  const triggerPosterTypstPreview = useCallback(
    (textToRender, activeFiles, { immediate = false } = {}) => {
      clearTimeout(typstPosterTimerRef.current);
      const typstSeq = ++typstPosterSeqRef.current;
      const targetDocType = docTypeRef.current;
      typstPosterTimerRef.current = setTimeout(async () => {
        if (
          typstSeq !== typstPosterSeqRef.current ||
          !isPosterDocType(docTypeRef.current) ||
          docTypeRef.current !== targetDocType
        ) {
          return;
        }
        try {
          const sf = schoolFontStateRef.current;
          const res = await renderPosterLiveSvg({
            source: textToRender,
            docType: targetDocType,
            mode: modeRef.current,
            attachments: [...activeFiles.values()],
            schoolFontBuffers: sf.buffers,
            hasYahei: sf.hasYahei,
            shouldAbort: () =>
              typstSeq !== typstPosterSeqRef.current || docTypeRef.current !== targetDocType,
          });
          if (!res || res.aborted || typstSeq !== typstPosterSeqRef.current || docTypeRef.current !== targetDocType) {
            return;
          }
          if (res.fallbackReason === "need-school-fonts") {
            lastTypstPosterRef.current = null;
            const rFallback = renderPreview(textToRender, targetDocType, activeFiles, posterAssetsRef.current);
            scrollYRef.current = iframeRef.current?.contentWindow?.scrollY || 0;
            setPreviewDoc(buildPosterFallbackDoc(rFallback.html, darkModeRef.current));
            setPreviewState("已同步 · 请先载入电脑字体以启用真排版预览");
            return;
          }
          if (res.svg) {
            lastTypstPosterRef.current = {
              docType: targetDocType,
              svg: res.svg,
              pageCount: res.pageCount,
              overflow: res.overflow,
            };
            scrollYRef.current = iframeRef.current?.contentWindow?.scrollY || 0;
            setPreviewDoc(buildPosterTypstIframeDoc(res.svg, res.overflow, darkModeRef.current));
            setPreviewState(res.overflow ? "已同步 · 超出单页" : "已同步 · 与导出 PDF 一致");
            return;
          }
          if (res.error) {
            setPreviewState("待修正文稿");
          }
        } catch {
          if (typstSeq === typstPosterSeqRef.current && docTypeRef.current === targetDocType) {
            setPreviewState("待修正文稿");
          }
        }
      }, immediate ? 0 : 180);
    },
    [buildPosterFallbackDoc, buildPosterTypstIframeDoc]
  );

  const updateLivePreview = useCallback(
    (seq, textToRender, activeType, activeFiles, isDark = darkModeRef.current, extraAssets = posterAssetsRef.current) => {
      try {
        const r = renderPreview(textToRender, activeType, activeFiles, extraAssets);
        if (seq !== liveSeqRef.current) return;
        if (r.isPosterCanvas) {
          if (!lastTypstPosterRef.current || lastTypstPosterRef.current.docType !== activeType) {
            lastTypstPosterRef.current = null;
            scrollYRef.current = iframeRef.current?.contentWindow?.scrollY || 0;
            setPreviewDoc(buildPosterFallbackDoc(r.html, isDark));
            setPreviewState("真排版加载中…");
          } else {
            setPreviewState("更新中");
          }
          triggerPosterTypstPreview(textToRender, activeFiles, { immediate: true });
          return;
        }
        clearTimeout(typstPosterTimerRef.current);
        typstPosterSeqRef.current += 1;
        lastTypstPosterRef.current = null;
        const body = r.html.replace(/<img\b[^>]*\bsrc="cid:paperasset-(\d+)"[^>]*>/g, (_, idx) => {
          const ref = r.images[Number(idx)];
          const item = activeFiles.get(uriKey(ref));
          return item && item.dataUrl
            ? `<img alt="${ref.replace(/"/g, "&quot;")}" src="${item.dataUrl}">`
            : `<span class="unlinked">待添加图片：${ref.replace(/[<>&]/g, "")}</span>`;
        });
        const headHtml = renderPreviewHeaderHtml(activeType, r);
        scrollYRef.current = iframeRef.current?.contentWindow?.scrollY || 0;
        const htmlDoc =
          '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
          '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; img-src data:; base-uri \'none\'; form-action \'none\'">' +
          `<link rel="stylesheet" href="${katexCssUrl}"><style>${getPaperCSS(isDark)}</style></head><body>` +
          headHtml +
          (body || "<p>输入正文内容，实时预览会在这里显示。</p>") +
          "</body></html>";
        setPreviewDoc(htmlDoc);
        setPreviewState("已同步");
      } catch (e) {
        if (seq === liveSeqRef.current) {
          setPreviewState("预览未更新");
          setStatus({ text: e.message, error: true });
        }
      }
    },
    [katexCssUrl, buildPosterFallbackDoc, triggerPosterTypstPreview]
  );

  useEffect(() => {
    if (!ready) return;
    if (isPosterDocType(docTypeRef.current) && lastTypstPosterRef.current?.docType === docTypeRef.current) {
      scrollYRef.current = iframeRef.current?.contentWindow?.scrollY || 0;
      const { svg, overflow } = lastTypstPosterRef.current;
      setPreviewDoc(buildPosterTypstIframeDoc(svg, overflow, darkMode));
      return;
    }
    const seq = ++liveSeqRef.current;
    updateLivePreview(seq, sourceRef.current, docTypeRef.current, filesMapRef.current, darkMode);
  }, [darkMode, ready, updateLivePreview, buildPosterTypstIframeDoc]);

  useEffect(() => {
    if (!ready) return;
    const key = `${mode}:${schoolFontState.buffers.map((b) => b.byteLength).join(",")}:${schoolFontState.hasYahei ? 1 : 0}`;
    if (!prevFontModeKeyRef.current) {
      prevFontModeKeyRef.current = key;
      return;
    }
    if (prevFontModeKeyRef.current === key) return;
    prevFontModeKeyRef.current = key;
    if (isPosterDocType(docTypeRef.current)) {
      setPreviewState("更新中");
      triggerPosterTypstPreview(sourceRef.current, filesMapRef.current, { immediate: true });
    }
  }, [ready, mode, schoolFontState, triggerPosterTypstPreview]);

  useEffect(() => {
    clearTimeout(typstPosterTimerRef.current);
    typstPosterSeqRef.current += 1;
    if (lastTypstPosterRef.current?.docType !== docType) {
      lastTypstPosterRef.current = null;
    }
  }, [docType]);

  const scheduleChange = useCallback(
    (nextSource, nextType, nextName, nextDirty, nextFiles, { markEdit = true, customDraftNote } = {}) => {
      revRef.current += 1;
      if (markEdit) {
        setLastUndo(null);
      }
      forgetResult();
      setDraftNote(customDraftNote !== undefined ? customDraftNote : nextDirty ? "· 已编辑" : "");
      setPreviewState("更新中");
      clearTimeout(previewTimerRef.current);
      const seq = ++liveSeqRef.current;
      previewTimerRef.current = setTimeout(() => {
        updateLivePreview(seq, nextSource, nextType, nextFiles);
      }, 180);
      persistDrafts(nextType, nextName, nextSource, nextDirty, nextFiles.size > 0);
    },
    [forgetResult, persistDrafts, updateLivePreview]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadRulesAndExample();
        if (cancelled) return;
        posterAssetsRef.current = data.posterAssets || null;
        setInitData(data);
        for (const k of docOrder) {
          draftsRef.current[k].source = data.examples?.[k] ?? (k === "thesis" ? data.example : "");
        }
        let saved = null;
        try {
          saved = JSON.parse(sessionStorage.getItem(storageKey));
        } catch {}
        let legacyFallback = null;
        if (!saved && Array.isArray(legacyKeysRef.current)) {
          for (const legacyKey of legacyKeysRef.current) {
            try {
              const cand = JSON.parse(sessionStorage.getItem(legacyKey));
              if (cand) {
                legacyFallback = cand;
                break;
              }
            } catch {}
          }
        }
        const restored = saved?.drafts ? saved : legacyFallback?.drafts ? legacyFallback : null;
        const legacy = !restored && legacyFallback && typeof legacyFallback.source === "string" ? legacyFallback : null;
        let initialType = defaultDocType;
        if (restored?.drafts) {
          initialType = docOrder.includes(restored.docType) ? restored.docType : defaultDocType;
          for (const k of docOrder) {
            if (restored.drafts[k] && typeof restored.drafts[k].source === "string") {
              draftsRef.current[k] = {
                name: restored.drafts[k].name || DOC_CONFIG[k].defaultName,
                source: restored.drafts[k].source,
                dirty: Boolean(restored.drafts[k].dirty),
              };
            }
          }
        } else if (legacy && docOrder.includes("thesis")) {
          draftsRef.current.thesis = {
            name: legacy.name || DOC_CONFIG.thesis.defaultName,
            source: legacy.source,
            dirty: Boolean(legacy.dirty),
          };
        }
        const cur = draftsRef.current[initialType];
        setDocType(initialType);
        setSource(cur.source);
        setCurrentName(cur.name);
        setDirty(cur.dirty);
        setReady(true);
        scheduleChange(cur.source, initialType, cur.name, cur.dirty, new Map(), { markEdit: false });
        setStatus({
          text:
            restored?.hadFiles || legacy?.hadFiles
              ? "已恢复本页面的文字草稿，请重新添加图片或文献附件。"
              : "就绪。可切换文档类型，导入文稿或直接修改示例。",
          error: false,
        });
      } catch (e) {
        if (!cancelled) {
          setStatus({ text: "初始化失败：" + e.message, error: true });
        }
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(previewTimerRef.current);
      clearTimeout(typstPosterTimerRef.current);
      typstPosterSeqRef.current += 1;
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
    };
  }, [defaultDocType, docOrder, scheduleChange, storageKey]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return undefined;
    if (modalState) {
      if (!dlg.open) dlg.showModal();
      return attachDialogLightDismissFallback(dlg, () => {
        if (modalOpenRef.current) setModalState(null);
      });
    }
    if (dlg.open) dlg.close();
    return undefined;
  }, [modalState]);

  const filenameBase = useCallback(
    (nameVal = currentName, typeVal = docType) =>
      nameVal.replace(/\.(md|markdown|txt)$/i, "").replace(/[\\/:*?"<>|]/g, "_") ||
      DOC_CONFIG[typeVal]?.fallbackBase ||
      "论文",
    [currentName, docType]
  );

  const fontNote = useMemo(() => {
    if (mode === "reading") {
      if (isPosterDocType(docType)) {
        return "当前默认使用内置免费商用字体 MiSans（常规 + 粗体，打开即用）；如需改用电脑字体可切换上方模式。";
      }
      if (docType === "honors_application") {
        return "当前使用内置 MiSans 字体快速预览；正式提交可切换为电脑字体（微软雅黑）。";
      }
      return "当前使用内置通用字体，方便快速查看；正式提交请切换为学校规定字体。";
    }
    return schoolFontState.buffers.length
      ? `已载入电脑字体（${schoolFontState.label}），提交前请再次核对版式。`
      : "请点击「读取电脑字体」或「导入字体文件」（如宋体、黑体、楷体等）。";
  }, [mode, docType, schoolFontState]);

  const requestConfirm = useCallback((opts) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(false);
      confirmResolverRef.current = null;
    }
    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState(opts);
    });
  }, []);

  const settleConfirm = useCallback((accepted) => {
    const resolve = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolve) resolve(accepted);
  }, []);

  const confirmDiscard = useCallback(async () => {
    if (!dirty) return true;
    return requestConfirm({
      title: "替换当前编辑内容？",
      description: "当前文稿有未保存的修改，继续操作将覆盖编辑区内容。",
      confirmText: "确认替换",
      cancelText: "取消",
      showSaveLink: true,
    });
  }, [dirty, requestConfirm]);

  const handleSourceChange = (e) => {
    const next = e.target.value;
    setSource(next);
    setDirty(true);
    scheduleChange(next, docType, currentName, true, filesMap, { markEdit: true });
  };

  const handleSaveMd = useCallback(() => {
    triggerDownload(new Blob([source], { type: "text/markdown;charset=utf-8" }), `${filenameBase()}.md`);
    setDirty(false);
    setDraftNote("· 已下载");
    persistDrafts(docType, currentName, source, false, filesMap.size > 0);
    setStatus({ text: "文稿已保存。", error: false });
  }, [currentName, docType, filenameBase, filesMap.size, persistDrafts, source]);

  const figureSummary = useMemo(() => {
    if (!isFullFigureDocType(docType)) return null;
    try {
      return extractDocumentFigures(source, docType, filesMap);
    } catch {
      return null;
    }
  }, [source, docType, filesMap]);

  const selectedGroup = useMemo(
    () => (selectedFigKey && figureSummary?.groupByFirstKey ? figureSummary.groupByFirstKey.get(selectedFigKey) || null : null),
    [figureSummary, selectedFigKey]
  );

  const selectedFig = useMemo(
    () => (!selectedGroup && selectedFigKey && figureSummary ? figureSummary.byKey.get(selectedFigKey) || null : null),
    [figureSummary, selectedFigKey, selectedGroup]
  );

  const syncPreviewSelection = useCallback((doc, key) => {
    if (!doc) return;
    try {
      const nodes = doc.querySelectorAll("figure[data-fig-key]");
      for (const el of nodes) {
        if (key && el.getAttribute("data-fig-key") === key) {
          el.classList.add("fig-selected");
        } else {
          el.classList.remove("fig-selected");
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    syncPreviewSelection(iframeRef.current?.contentDocument, selectedFigKey);
  }, [selectedFigKey, syncPreviewSelection]);

  const applyFigureConfigUpdate = useCallback(
    (nextDefaults, nextEntries) => {
      const nextSource = updateFigureFrontmatter(sourceRef.current, {
        defaults: nextDefaults,
        entries: nextEntries,
      });
      if (nextSource === sourceRef.current) return;
      setSource(nextSource);
      setDirty(true);
      scheduleChange(nextSource, docTypeRef.current, currentName, true, filesMapRef.current, { markEdit: true });
    },
    [currentName, scheduleChange]
  );

  const handleUpdateFigureDefaults = useCallback(
    (patch) => {
      const parsed = parseFigureFrontmatter(sourceRef.current);
      const nextDefaults = { ...parsed.defaults, ...patch };
      applyFigureConfigUpdate(nextDefaults, parsed.entries);
    },
    [applyFigureConfigUpdate]
  );

  const handleUpdateSingleFigure = useCallback(
    (figKey, patch) => {
      const parsed = parseFigureFrontmatter(sourceRef.current);
      const fig = figureSummary?.byKey.get(figKey);
      const canonicalSrc = figKey.includes("#") ? figKey : (fig?.baseKey || figKey);
      const entries = [...parsed.entries];
      const idx = entries.findIndex((e) => e.src && !Array.isArray(e.group) && splitFigureKey(e.src).figKey === figKey);
      const base = idx >= 0 ? { ...entries[idx] } : { src: canonicalSrc, extra: {} };
      if ("width" in patch) {
        base.width = patch.width ? String(patch.width) : undefined;
      }
      if ("float" in patch) {
        base.float = patch.float || undefined;
      }
      if ("maxHeight" in patch) {
        base.maxHeight = patch.maxHeight ? String(patch.maxHeight) : undefined;
      }
      if (idx >= 0) entries[idx] = base;
      else entries.push(base);
      applyFigureConfigUpdate(parsed.defaults, entries);
    },
    [applyFigureConfigUpdate, figureSummary]
  );

  const handleResetSingleFigure = useCallback(
    (figKey) => {
      handleUpdateSingleFigure(figKey, { width: null, float: null, maxHeight: null });
    },
    [handleUpdateSingleFigure]
  );

  const handleResetAllFigures = useCallback(() => {
    const parsed = parseFigureFrontmatter(sourceRef.current);
    const preserved = parsed.entries
      .filter((e) => !Array.isArray(e.group) && (e.id || (e.extra && Object.keys(e.extra).length > 0)))
      .map((e) => (e.extra && Object.keys(e.extra).length > 0 ? e : { src: e.src, id: e.id, extra: {} }));
    applyFigureConfigUpdate({ ...DEFAULT_FIGURE_CONFIG }, preserved);
  }, [applyFigureConfigUpdate]);

  const handleCreateFigureGroup = useCallback(
    (figKeys, mode = "subfigure") => {
      if (!Array.isArray(figKeys) || figKeys.length < 2) return;
      const parsed = parseFigureFrontmatter(sourceRef.current);
      const keySet = new Set(figKeys);
      const subIds = figKeys.map((fk) => {
        const existing = parsed.entries.find(
          (e) => e.src && !Array.isArray(e.group) && splitFigureKey(e.src).figKey === fk
        );
        return existing?.id || "";
      });
      const remainingEntries = parsed.entries.filter(
        (e) => !(e.src && !Array.isArray(e.group) && keySet.has(splitFigureKey(e.src).figKey))
      );
      const items = figKeys.map((fk) => figureSummary?.byKey.get(fk)).filter(Boolean);
      const autoCap = mode === "subfigure"
        ? (items.map((x) => x.alt).filter(Boolean).join("与") || "组合图")
        : undefined;
      const cols = items.length === 3 ? 3 : 2;
      const newGroup = {
        group: figKeys.map((fk) => (fk.includes("#") ? fk : (figureSummary?.byKey.get(fk)?.baseKey || fk))),
        mode,
        cols,
        caption: autoCap,
        subIds: subIds.some(Boolean) ? subIds : undefined,
        alignHeight: parsed.defaults.alignHeight,
        extra: {},
      };
      remainingEntries.push(newGroup);
      applyFigureConfigUpdate(parsed.defaults, remainingEntries);
      setSelectedFigKey(figKeys[0]);
      setStatus({
        text: mode === "subfigure" ? `已合并为子图组合（${figKeys.length} 张）。` : `已合并为并排独立图号（${figKeys.length} 张）。`,
        error: false,
      });
    },
    [applyFigureConfigUpdate, figureSummary]
  );

  const handleUpdateFigureGroup = useCallback(
    (groupKey, patch) => {
      const parsed = parseFigureFrontmatter(sourceRef.current);
      const entries = [...parsed.entries];
      const idx = entries.findIndex(
        (e) => Array.isArray(e.group) && e.group.length >= 2 && splitFigureKey(e.group[0]).figKey === groupKey
      );
      if (idx < 0) return;
      const cur = { ...entries[idx] };
      if ("mode" in patch) cur.mode = patch.mode;
      if ("cols" in patch) cur.cols = patch.cols;
      if ("caption" in patch) cur.caption = patch.caption;
      if ("alignHeight" in patch) cur.alignHeight = patch.alignHeight;
      if ("width" in patch) cur.width = patch.width ? String(patch.width) : undefined;
      if ("float" in patch) cur.float = patch.float || undefined;
      if ("id" in patch) cur.id = patch.id || undefined;
      if ("subIds" in patch) cur.subIds = patch.subIds;
      entries[idx] = cur;
      applyFigureConfigUpdate(parsed.defaults, entries);
    },
    [applyFigureConfigUpdate]
  );

  const handleUngroupFigures = useCallback(
    (groupKey) => {
      const parsed = parseFigureFrontmatter(sourceRef.current);
      const entries = [...parsed.entries];
      const idx = entries.findIndex(
        (e) => Array.isArray(e.group) && e.group.length >= 2 && splitFigureKey(e.group[0]).figKey === groupKey
      );
      if (idx < 0) return;
      const grp = entries[idx];
      entries.splice(idx, 1);
      if (Array.isArray(grp.subIds)) {
        grp.group.forEach((src, i) => {
          if (grp.subIds[i]) entries.push({ src, id: grp.subIds[i], extra: {} });
        });
      }
      applyFigureConfigUpdate(parsed.defaults, entries);
      setSelectedFigKey(groupKey);
      setStatus({ text: "已拆分为独立图片。", error: false });
    },
    [applyFigureConfigUpdate]
  );

  const ensureFigureTargetId = useCallback(
    (targetInfo) => {
      const oldSource = sourceRef.current;
      const parsed = parseFigureFrontmatter(oldSource);
      const usedIds = new Set(figureSummary?.refTargets ? [...figureSummary.refTargets.keys()] : []);
      for (const e of parsed.entries) {
        if (e.id) usedIds.add(e.id);
        if (Array.isArray(e.subIds)) e.subIds.filter(Boolean).forEach((s) => usedIds.add(s));
      }

      const entries = parsed.entries.map((e) => ({
        ...e,
        subIds: Array.isArray(e.subIds) ? [...e.subIds] : undefined,
      }));

      if (targetInfo.kind === "single") {
        const fk = targetInfo.figKey;
        const fig = figureSummary?.byKey.get(fk);
        const idx = entries.findIndex((e) => e.src && !Array.isArray(e.group) && splitFigureKey(e.src).figKey === fk);
        if (idx >= 0 && entries[idx].id) {
          return { id: entries[idx].id, nextSource: oldSource };
        }
        const id = generateUniqueFigureId(fig?.baseKey || fk, usedIds);
        if (idx >= 0) {
          entries[idx] = { ...entries[idx], id };
        } else {
          entries.push({ src: fk.includes("#") ? fk : (fig?.baseKey || fk), id, extra: {} });
        }
        const nextSource = updateFigureFrontmatter(oldSource, { defaults: parsed.defaults, entries });
        return { id, nextSource };
      }

      const gk = targetInfo.groupKey;
      const gIdx = entries.findIndex(
        (e) => Array.isArray(e.group) && e.group.length >= 2 && splitFigureKey(e.group[0]).figKey === gk
      );
      if (gIdx < 0) return { id: "", nextSource: oldSource };
      const grp = entries[gIdx];
      if (targetInfo.kind === "group-parent") {
        if (grp.id) return { id: grp.id, nextSource: oldSource };
        const id = generateUniqueFigureId(`${gk}-group`, usedIds);
        entries[gIdx] = { ...grp, id };
        const nextSource = updateFigureFrontmatter(oldSource, { defaults: parsed.defaults, entries });
        return { id, nextSource };
      }

      const ci = targetInfo.childIndex || 0;
      const subIds = Array.isArray(grp.subIds) ? [...grp.subIds] : Array(grp.group.length).fill("");
      while (subIds.length < grp.group.length) subIds.push("");
      if (subIds[ci]) return { id: subIds[ci], nextSource: oldSource };
      const childHint = grp.group[ci] || `${gk}-${ci + 1}`;
      const id = generateUniqueFigureId(childHint, usedIds);
      subIds[ci] = id;
      entries[gIdx] = { ...grp, subIds };
      const nextSource = updateFigureFrontmatter(oldSource, { defaults: parsed.defaults, entries });
      return { id, nextSource };
    },
    [figureSummary]
  );

  const handleCopyFigureRef = useCallback(
    async (targetInfo) => {
      const { id, nextSource } = ensureFigureTargetId(targetInfo);
      if (!id) return;
      if (nextSource !== sourceRef.current) {
        setSource(nextSource);
        setDirty(true);
        scheduleChange(nextSource, docTypeRef.current, currentName, true, filesMapRef.current, { markEdit: true });
      }
      const refText = `[](#${id})`;
      try {
        await navigator.clipboard?.writeText(refText);
        setStatus({ text: `已复制动态引用 ${refText}，粘贴到正文即可自动更新图号。`, error: false });
      } catch {
        setStatus({ text: `已生成动态引用 ${refText}（可点击「插入正文」直接插入光标处）。`, error: false });
      }
    },
    [currentName, ensureFigureTargetId, scheduleChange]
  );

  const handleInsertFigureRef = useCallback(
    (targetInfo) => {
      const el = textareaRef.current;
      const oldSource = sourceRef.current;
      const selStart = typeof el?.selectionStart === "number" ? el.selectionStart : oldSource.length;
      const selEnd = typeof el?.selectionEnd === "number" ? el.selectionEnd : selStart;
      const { id, nextSource } = ensureFigureTargetId(targetInfo);
      if (!id) return;
      const delta = nextSource.length - oldSource.length;
      const pos = Math.max(0, Math.min(nextSource.length, selStart + delta));
      const end = Math.max(pos, Math.min(nextSource.length, selEnd + delta));
      const refText = `[](#${id})`;
      const finalSource = nextSource.slice(0, pos) + refText + nextSource.slice(end);
      setSource(finalSource);
      setDirty(true);
      setFigureModalOpen(false);
      scheduleChange(finalSource, docTypeRef.current, currentName, true, filesMapRef.current, { markEdit: true });
      setStatus({ text: `已在正文插入动态引用 ${refText}。`, error: false });
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(pos + refText.length, pos + refText.length);
        }
      });
    },
    [currentName, ensureFigureTargetId, scheduleChange]
  );

  const handleDocTypeChange = (e) => {
    const nextType = e.target.value;
    if (nextType === docType) return;
    persistDrafts(docType, currentName, source, dirty, filesMap.size > 0);
    const nextDraft = draftsRef.current[nextType];
    const nextName = nextDraft.name || DOC_CONFIG[nextType].defaultName;
    const nextSource = nextDraft.source || initData?.examples?.[nextType] || "";
    const nextDirty = Boolean(nextDraft.dirty);
    setSelectedFigKey(null);
    setFigureModalOpen(false);
    setDocType(nextType);
    setCurrentName(nextName);
    setSource(nextSource);
    setDirty(nextDirty);
    scheduleChange(nextSource, nextType, nextName, nextDirty, filesMap, { markEdit: false });
    const label = DOC_CONFIG[nextType]?.label || nextType;
    setStatus({
      text:
        nextType === "thesis"
          ? "已切换至「本科毕业论文」模式。"
          : `已切换至「${label}」模式，可直接上传对应文稿或基于示例编辑。`,
      error: false,
    });
  };

  const importMDFile = async (file) => {
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name) || file.size > MAX_MD) {
      throw new Error("请选择不超过 10 MB 的文稿文件。");
    }
    const txt = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (!(await confirmDiscard())) return;

    const explicit = detectExplicitDocType(txt);
    let nextType = docType;
    let switched = false;
    if (explicit && explicit !== docType && docOrder.includes(explicit)) {
      persistDrafts(docType, currentName, source, dirty, filesMap.size > 0);
      nextType = explicit;
      switched = true;
    }

    const emptyFiles = new Map();
    setSelectedFigKey(null);
    setFigureModalOpen(false);
    setDocType(nextType);
    setSource(txt);
    setCurrentName(file.name);
    setDirty(false);
    setFilesMap(emptyFiles);
    scheduleChange(txt, nextType, file.name, false, emptyFiles, { markEdit: false });

    const label = DOC_CONFIG[nextType]?.label || "毕业论文";
    setStatus({
      text: switched
        ? `已自动识别文档类型并切换至「${label}」，已导入 ${file.name}。`
        : `已导入 ${file.name}；原文件不会被覆盖。`,
      error: false,
    });
  };

  const handlePosterTypographyChange = useCallback(
    (updates) => {
      const next = updatePosterFrontmatterFields(sourceRef.current, updates);
      if (next === sourceRef.current) return;
      setSource(next);
      setDirty(true);
      scheduleChange(next, docTypeRef.current, currentName, true, filesMapRef.current);
    },
    [currentName, scheduleChange]
  );

  const handleLoadExample = async () => {
    if (!(await confirmDiscard())) return;
    const emptyFiles = new Map();
    const nextName = cfg.defaultName;
    const nextSource = initData?.examples?.[docType] || "";
    setSelectedFigKey(null);
    setFigureModalOpen(false);
    setFilesMap(emptyFiles);
    setCurrentName(nextName);
    setSource(nextSource);
    setDirty(false);
    scheduleChange(nextSource, docType, nextName, false, emptyFiles, { markEdit: false });
    setStatus({
      text: docType === "thesis" ? "已加载示例。" : `已加载${cfg.label}示例。`,
      error: false,
    });
  };

  const handleClearSource = async () => {
    if (!source) return;
    const ok = await requestConfirm({
      title: "清空当前编辑区？",
      description: "清空后当前内容将从编辑区移除，建议先保存文稿。",
      confirmText: "确认清空",
      cancelText: "取消",
      showSaveLink: true,
    });
    if (!ok) return;
    setSelectedFigKey(null);
    setSource("");
    setDirty(true);
    scheduleChange("", docType, currentName, true, filesMap, { markEdit: true });
    setStatus({ text: "已清空当前编辑区内容。", error: false });
  };

  const goLine = (lineNum) => {
    setModalState(null);
    const el = textareaRef.current;
    if (!el) return;
    const rows = source.split("\n");
    let pos = 0;
    for (let i = 0; i < lineNum - 1; i++) pos += (rows[i] || "").length + 1;
    el.focus();
    el.setSelectionRange(pos, pos + (rows[lineNum - 1] || "").length);
    el.scrollTop = Math.max(0, (lineNum - 3) * 26);
    el.dispatchEvent(new Event("scroll"));
  };

  const handleCheckFormat = () => {
    const capturedRev = revRef.current;
    setStatus({ text: "正在检查格式…", error: false });
    const [fixed, issues] = examine(source, docType, filesMap);
    const diff = unifiedDiff(source, fixed, "原稿", "修订稿");
    setModalState({
      kind: "check",
      title: cfg.checkTitle,
      rev: capturedRev,
      fixed,
      issues,
      diff,
    });
    setStatus({ text: "检查完成。", error: false });
  };

  const handleApplySafeFix = () => {
    if (!modalState || modalState.kind !== "check") return;
    if (revRef.current !== modalState.rev) {
      setStatus({ text: "文稿内容已发生变化，请重新检查。", error: true });
      return;
    }
    const oldSource = source;
    const nextSource = modalState.fixed;
    setSource(nextSource);
    setDirty(true);
    setLastUndo(oldSource);
    setModalState(null);
    scheduleChange(nextSource, docType, currentName, true, filesMap, { markEdit: false });
    setStatus({ text: "格式修正已应用。如需恢复，可在「格式检查」中撤销。", error: false });
  };

  const handleUndoFix = () => {
    if (lastUndo === null) return;
    const restored = lastUndo;
    setSource(restored);
    setDirty(true);
    setLastUndo(null);
    setModalState(null);
    scheduleChange(restored, docType, currentName, true, filesMap, { markEdit: false });
    setStatus({ text: "已恢复上次修正前的文本。", error: false });
  };

  const handleOpenRules = () => {
    const list = initData?.rulesJson?.[cfg.rulesKey] || [];
    setModalState({
      kind: "rules",
      title: cfg.rulesTitle,
      rules: list,
    });
  };

  const handleOpenAssets = () => {
    setAssetErr("");
    setModalState({ kind: "assets", title: "文稿附件" });
  };

  const handleAddFiles = async (fileList) => {
    setAssetErr("");
    const next = new Map(filesMap);
    for (const f of fileList) {
      const ext = f.name.split(".").pop().toLowerCase();
      const mime = {
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        webp: "image/webp",
        svg: "image/svg+xml",
      }[ext];
      if (!mime && !["bib", "pdf"].includes(ext)) {
        throw new Error("不支持的文件格式：" + f.name);
      }
      if (f.size > MAX_SINGLE_ATTACHMENT) {
        throw new Error(`单个附件不能超过 50 MB：${f.name}`);
      }
      if (next.has(f.name.toLowerCase()) || next.size >= MAX_ATTACHMENTS) {
        throw new Error(`附件重名或数量超过 ${MAX_ATTACHMENTS} 个。`);
      }
      if (!mime && [...next.values()].some((x) => x.ext === ext)) {
        throw new Error("同类文献库或前置 PDF 只能选一份。");
      }
      if ([...next.values()].reduce((n, x) => n + x.size, 0) + f.size > MAX_TOTAL_ATTACHMENTS) {
        throw new Error("附件合计超过 100 MB。");
      }
      const bytes = new Uint8Array(await f.arrayBuffer());
      const dims = mime ? probeImageDimensions(bytes, ext) : null;
      let previewBytes = null;
      let dataUrl = "";
      if (mime) {
        if (["jpg", "jpeg", "png", "webp"].includes(ext)) {
          const thumb = await buildRasterPreviewThumbnail(f, ext, bytes, dims);
          previewBytes = thumb.previewBytes;
          dataUrl = thumb.dataUrl;
        } else {
          dataUrl = await readDataUrl(f);
        }
      }
      next.set(f.name.toLowerCase(), { name: f.name, size: f.size, mime, ext, bytes, previewBytes, dataUrl, dims });
    }
    setFilesMap(next);
    scheduleChange(source, docType, currentName, dirty, next, { markEdit: false });
  };

  const handleRemoveAsset = (key) => {
    const next = new Map(filesMap);
    next.delete(key);
    setFilesMap(next);
    scheduleChange(source, docType, currentName, dirty, next, { markEdit: false });
  };

  const handleAuthLocalFonts = async () => {
    setStatus({ text: "请在浏览器弹窗中授权读取本机字体…", error: false });
    const res = await loadLocalSystemFonts();
    if (!res.buffers.length) {
      throw new Error("未读取到所需学校字体，请尝试「导入字体文件」或切换「阅读稿」。");
    }
    setSchoolFontState({
      buffers: res.buffers,
      label: res.foundFamilies.join("、"),
      hasZhongsong: Boolean(res.hasZhongsong),
      hasCalibri: Boolean(res.hasCalibri),
      hasXingkai: Boolean(res.hasXingkai),
      hasFzxbs: Boolean(res.hasFzxbs),
      hasYahei: Boolean(res.hasYahei),
    });
    if (res.missingFamilies.length) {
      setStatus({ text: `已读取 ${res.foundFamilies.join("、")}；缺少：${res.missingFamilies.join("、")}`, error: true });
    } else {
      setStatus({ text: `已授权读取全部学校字体：${res.foundFamilies.join("、")}`, error: false });
    }
  };

  const handleUploadFonts = async (fileList) => {
    const res = await loadManualFontFiles(fileList);
    if (res.buffers.length) {
      setSchoolFontState({
        buffers: res.buffers,
        label: `${res.names.length} 个文件`,
        hasZhongsong: Boolean(res.hasZhongsong),
        hasCalibri: Boolean(res.hasCalibri),
        hasXingkai: Boolean(res.hasXingkai),
        hasFzxbs: Boolean(res.hasFzxbs),
        hasYahei: Boolean(res.hasYahei),
      });
      setStatus({ text: `已导入字体文件：${res.names.join("、")}`, error: false });
    }
  };

  const handleBuild = async () => {
    if (building) return;
    setBuilding(true);
    const v = revRef.current;
    forgetResult();
    setResultState({
      title: "正在生成 PDF",
      progress: 0,
      log: "",
      pdfUrl: "",
      pdfFilename: "",
      report: null,
    });
    setStatus({ text: "正在整理排版并生成 PDF…", error: false });

    let logAcc = "";
    let progAcc = 0;

    try {
      const out = await buildPdf({
        source,
        mode,
        docType,
        attachments: [...filesMap.values()],
        schoolFontBuffers: schoolFontState.buffers,
        hasZhongsong: schoolFontState.hasZhongsong,
        hasCalibri: schoolFontState.hasCalibri,
        hasXingkai: schoolFontState.hasXingkai,
        hasFzxbs: schoolFontState.hasFzxbs,
        hasYahei: schoolFontState.hasYahei,
        onEvent: (msg) => {
          if (v !== revRef.current) return;
          logAcc += msg + "\n";
          const m = msg.match(/^步骤 (\d)\/6/);
          if (m) progAcc = Number(m[1]);
          setResultState((prev) => ({
            ...(prev || {}),
            title: "正在生成 PDF",
            progress: progAcc,
            log: logAcc,
            pdfUrl: "",
            pdfFilename: "",
            pdfBytes: 0,
            report: null,
          }));
        },
      });
      if (v !== revRef.current) {
        setStatus({ text: "文稿已更改，请为当前版本重新生成 PDF。", error: false });
        return;
      }

      const blob = new Blob([out.pdfBytes], { type: "application/pdf" });
      const pdfUrl = URL.createObjectURL(blob);
      pdfUrlRef.current = pdfUrl;
      const pdfFilename = `${filenameBase()}${mode === "reading" && !isPosterDocType(docType) ? "-阅读稿" : ""}-${out.pages}p.pdf`;

      setResultState({
        title: `PDF 已生成 · ${out.pages} 页`,
        progress: 6,
        log: logAcc,
        pdfUrl,
        pdfFilename,
        pdfBytes: out.pdfBytes.byteLength,
        report: out.report,
      });
      setStatus({ text: "PDF 已生成并开始下载，也可点击「在线查看」。", error: false });

      const autoLink = document.createElement("a");
      autoLink.href = pdfUrl;
      autoLink.download = pdfFilename;
      autoLink.click();
    } catch (e) {
      if (v === revRef.current) {
        if (e.issues) {
          for (const x of e.issues.filter((i) => i.level === "error")) {
            logAcc += `第 ${x.line || "—"} 行：${x.before}\n`;
          }
        }
        logAcc += e.message + "\n";
        setResultState({
          title: "未生成 PDF",
          progress: progAcc,
          log: logAcc,
          pdfUrl: "",
          pdfFilename: "",
          report: null,
        });
        setStatus({ text: e.message, error: true });
      }
    } finally {
      setBuilding(false);
    }
  };

  return (
    <Wrapper hidden={hidden}>
      <Intro>
        <div>
          <div className="kicker" id="kicker">
            {cfg.kicker}
          </div>
          <h1>{headingTitle}</h1>
          <p id="introDesc">{cfg.desc}</p>
        </div>
        <div className="actions">
          <ImportMdButton
            id="open"
            label="导入文稿"
            disabled={!ready}
            onClick={() => mdInputRef.current?.click()}
          />
          <ExportButton
            id="build"
            loading={building}
            disabled={!ready}
            idleText="导出 PDF"
            loadingText="正在导出 PDF..."
            tooltip={isPosterDocType(docType) ? "导出标准 A3 PDF" : "导出标准 A4 PDF"}
            onClick={() => handleBuild().catch((e) => setStatus({ text: e.message, error: true }))}
          />
        </div>
      </Intro>

      <input
        ref={mdInputRef}
        type="file"
        id="mdfile"
        accept=".md,.markdown,.txt"
        hidden
        onChange={async (e) => {
          try {
            await importMDFile(e.target.files?.[0]);
          } catch (err) {
            setStatus({ text: err.message, error: true });
          } finally {
            e.target.value = "";
          }
        }}
      />
      <input
        ref={assetInputRef}
        type="file"
        id="assets"
        accept=".png,.jpg,.jpeg,.webp,.svg,.bib,.pdf"
        multiple
        hidden
        onChange={async (e) => {
          try {
            await handleAddFiles([...(e.target.files || [])]);
          } catch (err) {
            setAssetErr(err.message);
          } finally {
            e.target.value = "";
          }
        }}
      />
      <input
        ref={fontInputRef}
        type="file"
        id="fontFiles"
        accept=".ttf,.otf,.ttc"
        multiple
        hidden
        onChange={async (e) => {
          try {
            await handleUploadFonts([...(e.target.files || [])]);
          } catch (err) {
            setStatus({ text: err.message, error: true });
          } finally {
            e.target.value = "";
          }
        }}
      />

      <Shelf>
        <div className="shelf-left">
          <label htmlFor="docType" className="doc-type-label">
            文档类型
          </label>
          <DocTypeSelect
            id="docType"
            accent="ocean"
            dark={darkMode}
            value={docType}
            onChange={handleDocTypeChange}
            options={docOrder.map((k) => ({ value: k, label: DOC_OPTION_LABELS[k] }))}
          />
          <span className="file-icon" aria-hidden="true">
            文稿
          </span>
          <strong id="filename">{currentName}</strong>
          <span id="draftState" className="muted">
            {draftNote}
          </span>
        </div>
        <div className="tools">
          <TransferButton
            id="save"
            direction="export"
            variant="secondary"
            compact
            label="保存文稿"
            tooltip="保存当前文稿"
            onClick={handleSaveMd}
          />
          <PillActionButton id="assetBtn" onClick={handleOpenAssets}>
            附件 <span id="assetCount">{filesMap.size}</span>
          </PillActionButton>
          {isFullFigureDocType(docType) && (
            <PillActionButton id="figureLayoutBtn" onClick={() => setFigureModalOpen(true)}>
              图片排版 <span>{figureSummary?.stats.total || 0}</span>
              {(figureSummary?.stats.warnCount || 0) + (figureSummary?.stats.errorCount || 0) > 0 && (
                <span className="warn-dot" title="存在印刷 DPI 或比例提示" />
              )}
            </PillActionButton>
          )}
          {docType !== "practice_report" && (
            <PillActionButton id="check" onClick={handleCheckFormat}>
              格式检查
            </PillActionButton>
          )}
        </div>
      </Shelf>

      <Workspace>
        <div className="pane editor">
          <CodeEditorPane
            textareaRef={textareaRef}
            dark={darkMode}
            value={source}
            disabled={!ready}
            placeholder={cfg.placeholder}
            dragging={dragging}
            charCount={source.length}
            onChange={handleSourceChange}
            onClear={handleClearSource}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                handleSaveMd();
              }
            }}
            onDragEnter={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
                setDragging(true);
              }
            }}
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
                setDragging(true);
              }
            }}
            onDragLeave={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
                setDragging(false);
              }
            }}
            onDrop={(e) => {
              if (!e.dataTransfer?.types?.includes("Files")) return;
              e.preventDefault();
              setDragging(false);
              importMDFile(e.dataTransfer.files?.[0]).catch((err) =>
                setStatus({ text: err.message, error: true })
              );
            }}
          />
        </div>
        <div className="pane preview">
          <div className="bar">
            <h2>实时预览</h2>
            <span id="previewState" aria-live="polite">
              {previewState}
            </span>
          </div>
          {selectedGroup && (
            <FigurePopoverBar>
              <div className="pop-head">
                <span className="pop-no">{selectedGroup.groupNumber}</span>
                <span className="pop-cap">
                  {selectedGroup.mode === "subfigure" ? "子图组合" : "并排独立"} · {selectedGroup.items.length} 张
                </span>
                <div className="pop-links">
                  {selectedGroup.mode === "subfigure" && (
                    <button
                      type="button"
                      onClick={() => handleCopyFigureRef({ kind: "group-parent", groupKey: selectedGroup.groupKey })}
                    >
                      复制引用
                    </button>
                  )}
                  <button type="button" onClick={() => handleUngroupFigures(selectedGroup.groupKey)}>
                    拆分
                  </button>
                  <button type="button" onClick={() => setFigureModalOpen(true)}>
                    全部管理
                  </button>
                  <button type="button" aria-label="收起图片调节条" onClick={() => setSelectedFigKey(null)}>
                    ×
                  </button>
                </div>
              </div>
              <div className="pop-row">
                <div className="pop-group">
                  <span className="pop-lbl">模式</span>
                  <button
                    type="button"
                    className={selectedGroup.mode === "subfigure" ? "active" : ""}
                    onClick={() => handleUpdateFigureGroup(selectedGroup.groupKey, { mode: "subfigure" })}
                  >
                    子图 (a)(b)
                  </button>
                  <button
                    type="button"
                    className={selectedGroup.mode === "side-by-side" ? "active" : ""}
                    onClick={() => handleUpdateFigureGroup(selectedGroup.groupKey, { mode: "side-by-side" })}
                  >
                    并排独立
                  </button>
                  <button
                    type="button"
                    className={selectedGroup.metrics.alignHeight ? "active" : ""}
                    onClick={() =>
                      handleUpdateFigureGroup(selectedGroup.groupKey, {
                        alignHeight: !selectedGroup.metrics.alignHeight,
                      })
                    }
                  >
                    等高
                  </button>
                </div>
                <div className="pop-group">
                  <span className="pop-lbl">行宽</span>
                  {[80, 90, 96, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={
                        !selectedGroup.metrics.isAutoWidth && Math.round(selectedGroup.metrics.groupWidthPct) === pct
                          ? "active"
                          : ""
                      }
                      onClick={() => handleUpdateFigureGroup(selectedGroup.groupKey, { width: `${pct}%` })}
                    >
                      {pct}%
                    </button>
                  ))}
                  <input
                    type="range"
                    min={50}
                    max={100}
                    step={1}
                    value={Math.round(selectedGroup.metrics.groupWidthPct)}
                    aria-label="微调组合宽度"
                    onChange={(e) =>
                      handleUpdateFigureGroup(selectedGroup.groupKey, { width: `${e.target.value}%` })
                    }
                  />
                  <span className="pop-pct">{Math.round(selectedGroup.metrics.groupWidthPct)}%</span>
                </div>
              </div>
            </FigurePopoverBar>
          )}
          {selectedFig && (
            <FigurePopoverBar>
              <div className="pop-head">
                <span className="pop-no">{selectedFig.figNumber}</span>
                <span className="pop-cap" title={selectedFig.alt || selectedFig.src}>
                  {selectedFig.alt || selectedFig.src}
                </span>
                <span className={`pop-dpi ${selectedFig.health.level}`}>{selectedFig.health.label}</span>
                <div className="pop-links">
                  <button
                    type="button"
                    onClick={() => handleCopyFigureRef({ kind: "single", figKey: selectedFig.figKey })}
                  >
                    复制引用
                  </button>
                  {selectedFig.canGroupWithNext && selectedFig.nextFigKey && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCreateFigureGroup([selectedFig.figKey, selectedFig.nextFigKey], "subfigure")
                      }
                    >
                      与下图并排
                    </button>
                  )}
                  <button type="button" onClick={() => goLine(selectedFig.line)}>
                    源码行
                  </button>
                  <button type="button" onClick={() => setFigureModalOpen(true)}>
                    全部管理
                  </button>
                  <button type="button" aria-label="收起图片调节条" onClick={() => setSelectedFigKey(null)}>
                    ×
                  </button>
                </div>
              </div>
              <div className="pop-row">
                <div className="pop-group">
                  <span className="pop-lbl">宽度</span>
                  <button
                    type="button"
                    className={selectedFig.metrics.isAutoWidth ? "active" : ""}
                    onClick={() => handleUpdateSingleFigure(selectedFig.figKey, { width: null })}
                  >
                    自动
                  </button>
                  {[50, 65, 80, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={
                        !selectedFig.metrics.isAutoWidth && Math.round(selectedFig.metrics.widthPct) === pct
                          ? "active"
                          : ""
                      }
                      onClick={() => handleUpdateSingleFigure(selectedFig.figKey, { width: `${pct}%` })}
                    >
                      {pct}%
                    </button>
                  ))}
                  <input
                    type="range"
                    min={25}
                    max={100}
                    step={1}
                    value={Math.round(selectedFig.metrics.widthPct)}
                    aria-label="微调图片宽度"
                    onChange={(e) => handleUpdateSingleFigure(selectedFig.figKey, { width: `${e.target.value}%` })}
                  />
                  <span className="pop-pct">{Math.round(selectedFig.metrics.widthPct)}%</span>
                </div>
                <div className="pop-group">
                  <span className="pop-lbl">浮动</span>
                  {[
                    { value: null, label: "全局" },
                    { value: "auto", label: "自动" },
                    { value: "none", label: "固定" },
                    { value: "top", label: "页顶" },
                    { value: "bottom", label: "页底" },
                  ].map((opt) => {
                    const active = opt.value === null
                      ? !selectedFig.override?.float
                      : selectedFig.override?.float === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        className={active ? "active" : ""}
                        onClick={() => handleUpdateSingleFigure(selectedFig.figKey, { float: opt.value })}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </FigurePopoverBar>
          )}
          <iframe
            ref={iframeRef}
            id="preview"
            title="文档内容预览"
            sandbox="allow-same-origin"
            referrerPolicy="no-referrer"
            srcDoc={previewDoc}
            onLoad={() => {
              try {
                const win = iframeRef.current?.contentWindow;
                const doc = iframeRef.current?.contentDocument;
                win?.scrollTo(0, scrollYRef.current);
                if (doc && previewClickAttachedDocRef.current !== doc) {
                  previewClickAttachedDocRef.current = doc;
                  doc.addEventListener("click", (evt) => {
                    const refEl = evt.target?.closest?.(".fig-ref[data-ref-id]");
                    if (refEl) {
                      const refId = refEl.getAttribute("data-ref-id");
                      const targetNode = refId
                        ? doc.querySelector(`[data-fig-id="${CSS.escape(refId)}"]`)
                        : null;
                      const parentFig = targetNode?.closest?.("figure[data-fig-key]");
                      if (parentFig) {
                        parentFig.scrollIntoView({ behavior: "smooth", block: "center" });
                        setSelectedFigKey(parentFig.getAttribute("data-fig-key"));
                        return;
                      }
                    }
                    const figEl = evt.target?.closest?.("figure[data-fig-key]");
                    if (figEl) {
                      setSelectedFigKey(figEl.getAttribute("data-fig-key"));
                    } else {
                      setSelectedFigKey(null);
                    }
                  });
                }
                syncPreviewSelection(doc, selectedFigKeyRef.current);
              } catch {}
            }}
          />
        </div>
      </Workspace>

      <ExportBar>
        <label htmlFor="mode">PDF 排版</label>
        <DocTypeSelect
          id="mode"
          accent="royal"
          icon="pdf"
          dark={darkMode}
          ariaLabel="选择 PDF 排版字体模式"
          value={mode}
          onChange={(e) => {
            revRef.current += 1;
            forgetResult();
            setMode(e.target.value);
          }}
          options={[
            { value: "reading", label: "快速预览字体（打开即用）" },
            { value: "school", label: "学校规定字体（使用电脑字体）" },
          ]}
        />
        {mode === "school" && (
          <span id="schoolFontControls" className="font-controls">
            {supportsLocalFontsApi() && (
              <PillActionButton
                id="authLocalFonts"
                onClick={() =>
                  handleAuthLocalFonts().catch((err) => setStatus({ text: err.message, error: true }))
                }
              >
                读取电脑字体
              </PillActionButton>
            )}
            <TransferButton
              id="uploadFonts"
              direction="import"
              variant="secondary"
              compact
              width="120px"
              label="导入字体文件"
              tooltip="选择电脑中的字体"
              onClick={() => fontInputRef.current?.click()}
            />
          </span>
        )}
        <span className="muted" id="fontNote">
          {fontNote}
        </span>
        <PillActionButton id="example" wrapperClassName="push-right" onClick={handleLoadExample}>
          载入示例
        </PillActionButton>
        <PillActionButton id="rules" onClick={handleOpenRules}>
          查看规则
        </PillActionButton>
      </ExportBar>

      {isPosterDocType(docType) && (
        <PosterTypographyBar
          docType={docType}
          source={source}
          dark={darkMode}
          onChangeFields={handlePosterTypographyChange}
        />
      )}

      <Notice id="status" role="status" className={status.error ? "error" : ""}>
        {status.text}
      </Notice>

      {resultState && (
        <ResultPanel id="result">
          <div className="panel-head">
            <h2 id="resultTitle">{resultState.title}</h2>
            <div id="downloads">
              {resultState.pdfUrl && (
                <>
                  <PillActionButton as="a" href={resultState.pdfUrl} target="_blank" rel="noopener">
                    在线查看
                  </PillActionButton>
                  <TransferButton
                    as="a"
                    href={resultState.pdfUrl}
                    download={resultState.pdfFilename}
                    direction="export"
                    variant="primary"
                    compact
                    label="下载 PDF"
                    tooltip={formatFileSize(resultState.pdfBytes)}
                  />
                  <TransferButton
                    direction="export"
                    variant="secondary"
                    compact
                    label="导出报告"
                    tooltip="保存排版核对单"
                    onClick={() =>
                      triggerDownload(
                        new Blob([JSON.stringify(resultState.report, null, 2)], {
                          type: "application/json",
                        }),
                        `${filenameBase()}-格式报告.json`
                      )
                    }
                  />
                </>
              )}
            </div>
          </div>
          <progress id="progress" max={6} value={resultState.progress} aria-label="排版进度" />
          <pre id="log">{resultState.log}</pre>
        </ResultPanel>
      )}

      <Footer>
        <span id="footerSpec">{cfg.footer}</span>
        <span>{isPosterDocType(docType) ? "右侧为真排版实时预览，与导出 PDF 效果一致。" : "右侧实时预览仅供参考，最终分页与版式以导出的 PDF 为准。"}</span>
      </Footer>

      <StyledDialog
        ref={dialogRef}
        id="dialog"
        data-mwg-dialog=""
        closedby="any"
        aria-labelledby="dialogTitle"
        onCancel={(e) => {
          e.preventDefault();
          if (modalOpenRef.current) setModalState(null);
        }}
        onClose={() => {
          if (modalOpenRef.current) setModalState(null);
        }}
      >
        <div className="panel-head">
          <h2 id="dialogTitle">{modalState?.title || ""}</h2>
          <PillActionButton id="close" compact ariaLabel="关闭面板" onClick={() => setModalState(null)}>
            关闭
          </PillActionButton>
        </div>

        <div id="dialogContent">
          {modalState?.kind === "check" && (
            <>
              <p>
                可一键修正 {modalState.issues.filter((x) => x.level === "fixed").length} 项，需先修改{" "}
                {modalState.issues.filter((x) => x.level === "error").length} 项。建议核对项不会改动你的原文。
              </p>
              {modalState.issues.map((x, idx) => {
                const kind = { error: "需先修改", review: "建议核对", fixed: "可一键修正" }[x.level] || x.level;
                const ruleName = RULE_LABELS[x.rule] || x.rule;
                return (
                  <div className="entry" key={idx}>
                    <strong>{`${ruleName} · ${kind} `}</strong>
                    <span>{x.before}</span>
                    {x.line && (
                      <PillActionButton compact wrapperClassName="entry-btn" onClick={() => goLine(x.line)}>
                        第 {x.line} 行
                      </PillActionButton>
                    )}
                  </div>
                );
              })}
              {modalState.diff && (
                <>
                  <h3>修改对比</h3>
                  <pre className="diff">{modalState.diff}</pre>
                </>
              )}
            </>
          )}

          {modalState?.kind === "rules" &&
            modalState.rules.map((r, idx) => {
              const ruleName = RULE_LABELS[r.id] || r.id;
              return (
                <div className="entry" key={idx}>
                  <strong>{`${ruleName} · ${r.mode} · ${r.page} `}</strong>
                  <span>{r.rule}</span>
                </div>
              );
            })}

          {modalState?.kind === "assets" && (
            <>
              <p>
                {docType === "thesis"
                  ? `可添加 PNG、JPG、WebP、SVG 图片、一份参考文献文件（.bib）和一份可选的 A4 前置 PDF（默认由模板自动生成深圳技术大学封面与诚信声明；上传前置 PDF 时将直接替代）。按文件名自动对应文中插入的图片，最多 ${MAX_ATTACHMENTS} 个，单件 50 MB，总计 100 MB。`
                  : docType === "practice_report"
                    ? `实践课程报告模式支持添加文内引用的 PNG、JPG、WebP、SVG 图片以及可选的参考文献文件（.bib），按文件名自动匹配，最多 ${MAX_ATTACHMENTS} 个，单件 50 MB，总计 100 MB。`
                    : isPosterDocType(docType)
                      ? `海报模式支持添加主讲人头像照片及自定义二维码图片（PNG、JPG、WebP、SVG），按文首填写的文件名自动匹配，头像会自动居中裁切为正圆形。实时预览自动使用轻量化缩略图以保持流畅，导出 PDF 保留完整原图。最多 ${MAX_ATTACHMENTS} 个，单件 50 MB，总计 100 MB。`
                      : `${cfg.label}模式支持添加文内引用的 PNG、JPG、WebP、SVG 图片，按文件名自动匹配，最多 ${MAX_ATTACHMENTS} 个，单件 50 MB，总计 100 MB。`}
              </p>
              {[...filesMap.entries()].map(([k, f]) => (
                <div className="entry" key={k}>
                  <span>{`${f.name} · ${Math.ceil(f.size / 1024)} KB`}</span>
                  <PillActionButton compact wrapperClassName="entry-btn" onClick={() => handleRemoveAsset(k)}>
                    移除
                  </PillActionButton>
                </div>
              ))}
              {!filesMap.size && <p>当前没有附件。</p>}
              {assetErr && <p className="bad">{assetErr}</p>}
            </>
          )}
        </div>

        <div id="dialogActions">
          {modalState?.kind === "check" && modalState.diff && (
            <PillActionButton onClick={handleApplySafeFix}>一键修正格式</PillActionButton>
          )}
          {modalState?.kind === "check" && lastUndo !== null && (
            <PillActionButton onClick={handleUndoFix}>撤销上次修正</PillActionButton>
          )}
          {modalState?.kind === "assets" && (
            <PillActionButton onClick={() => assetInputRef.current?.click()}>选择附件</PillActionButton>
          )}
        </div>
      </StyledDialog>

      <ConfirmCardModal
        open={Boolean(confirmState)}
        dark={darkMode}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmText={confirmState?.confirmText || "确认"}
        cancelText={confirmState?.cancelText || "取消"}
        showSaveLink={Boolean(confirmState?.showSaveLink)}
        onSaveFirst={handleSaveMd}
        onConfirm={() => settleConfirm(true)}
        onCancel={() => settleConfirm(false)}
      />

      <FigureLayoutModal
        open={figureModalOpen}
        onClose={() => setFigureModalOpen(false)}
        figureSummary={figureSummary}
        onUpdateDefaults={handleUpdateFigureDefaults}
        onUpdateFigure={handleUpdateSingleFigure}
        onResetFigure={handleResetSingleFigure}
        onResetAll={handleResetAllFigures}
        onCreateGroup={handleCreateFigureGroup}
        onUpdateGroup={handleUpdateFigureGroup}
        onUngroup={handleUngroupFigures}
        onCopyRef={handleCopyFigureRef}
        onInsertRef={handleInsertFigureRef}
        onJumpLine={goLine}
        onOpenAssets={() => {
          setFigureModalOpen(false);
          handleOpenAssets();
        }}
      />
    </Wrapper>
  );
};

const Wrapper = styled.div`
  width: min(1530px, 95%);
  margin: auto;

  .sr {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .muted {
    color: var(--muted);
    font-size: 13px;
  }
`;

const Intro = styled.section`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 26px 0 20px;

  .kicker {
    font: 600 13px/1.3 "Microsoft YaHei", "PingFang SC", sans-serif;
    letter-spacing: 0.06em;
    color: var(--primary);
  }

  h1 {
    font: 700 clamp(28px, 3vw, 38px) / 1.22 "Microsoft YaHei", "PingFang SC", sans-serif;
    margin: 6px 0 8px;
    letter-spacing: 0.02em;
    color: var(--ink-navy);
  }

  p {
    margin: 0;
    color: var(--ink-body);
    font-size: 15px;
    line-height: 1.65;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }

  .secondary {
    padding: 10px 20px;
    font-weight: 600;
    border-radius: 999px;
    color: var(--ink-navy);
    background: var(--surface);
    border-color: var(--line-strong);
  }

  .secondary:hover {
    background: var(--surface-soft);
    border-color: var(--hover-border, #BFC7E3);
  }

  @media (max-width: 760px) {
    align-items: flex-start;
    flex-direction: column;
    padding: 18px 0;
  }
`;

const Shelf = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-bottom: 0;
  padding: 11px 16px;
  border-radius: 16px 16px 0 0;
  min-height: 54px;

  .shelf-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .doc-type-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
  }

  .file-icon {
    font: 600 12px/1 "Microsoft YaHei", "PingFang SC", sans-serif;
    color: var(--primary);
    background: var(--primary-soft);
    padding: 5px 8px;
    border-radius: 6px;
  }

  .tools {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .tools button {
    white-space: nowrap;
  }

  .warn-dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #f59e0b;
    margin-left: 1px;
  }

  @media (max-width: 760px) {
    align-items: flex-start;
    flex-direction: column;

    strong {
      font-size: 15px;
    }

    .tools {
      flex-wrap: wrap;
    }
  }
`;

const Workspace = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  height: clamp(390px, 58vh, 760px);
  height: clamp(390px, 58dvh, 760px);
  border: 1px solid var(--line);
  border-radius: 0 0 16px 16px;
  overflow: hidden;
  background: var(--surface);
  box-shadow: var(--shadow-soft, 0 4px 20px rgba(0, 5, 75, 0.04));

  .pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--surface);
  }

  .editor {
    border-right: 1px solid var(--line);
  }

  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    height: 42px;
    flex-shrink: 0;
    background: var(--surface-bar, #F8F9FC);
    padding: 0 16px;
    border-bottom: 1px solid var(--line);
    color: var(--ink-navy);
  }

  .bar h2 {
    font-size: 14px;
    margin: 0;
  }

  .bar span {
    color: var(--muted);
    font-size: 13px;
  }

  .preview iframe {
    width: 100%;
    flex: 1;
    border: 0;
    background: var(--surface);
  }

  @media (max-width: 760px) {
    height: auto;
    grid-template-columns: 1fr;

    .editor {
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }

    .pane {
      height: 42vh;
      height: 42dvh;
      min-height: 230px;
    }
  }
`;

const ExportBar = styled.section`
  display: flex;
  justify-content: flex-start;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 16px;
  margin-top: 12px;
  background: var(--glass-bg, rgba(255, 255, 255, 0.84));
  backdrop-filter: blur(14px);
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.72));
  border-radius: 14px;
  box-shadow: var(--shadow-soft, 0 2px 10px rgba(0, 5, 75, 0.04));

  label {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink-navy);
  }

  #fontNote {
    color: var(--ink-body);
  }

  .font-controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  button {
    white-space: nowrap;
  }

  .push-right {
    margin-left: auto;
  }

  @media (max-width: 760px) {
    .push-right {
      margin-left: 0;
    }
  }
`;

const Notice = styled.div`
  padding: 10px 16px;
  margin-top: 10px;
  background: var(--glass-bg, rgba(255, 255, 255, 0.84));
  backdrop-filter: blur(14px);
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.72));
  border-radius: 12px;
  color: var(--ink-body);
  font-size: 14px;

  &.error {
    color: var(--danger);
  }
`;

const ResultPanel = styled.section`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 18px;
  margin-top: 8px;
  box-shadow: var(--shadow-soft, 0 4px 16px rgba(0, 5, 75, 0.04));

  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  h2 {
    font-size: 16px;
    margin: 0;
    color: var(--ink-navy);
  }

  #downloads {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  progress {
    accent-color: var(--primary);
    width: 100%;
    height: 8px;
    margin-top: 12px;
  }

  pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--surface-soft);
    color: var(--ink);
    padding: 12px;
    font-size: 14px;
    border-radius: 10px;
  }
`;

const Footer = styled.footer`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: var(--glass-bg, rgba(255, 255, 255, 0.84));
  backdrop-filter: blur(14px);
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.72));
  border-radius: 14px;
  padding: 12px 16px;
  margin: 12px 0 24px;
  flex-wrap: wrap;
  color: var(--ink-body);
  font-size: 13px;
`;

const StyledDialog = styled.dialog`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 18px;
  width: min(700px, 94%);
  max-height: 84vh;
  max-height: 84dvh;
  color: inherit;
  box-shadow: 0 16px 48px rgba(0, 5, 75, 0.12);

  &::backdrop {
    background: rgba(19, 21, 35, 0.35);
  }

  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    border-bottom: 1px solid var(--line);
    padding-bottom: 10px;
  }

  .panel-head h2 {
    font-size: 16px;
    margin: 0;
    color: var(--ink-navy);
  }

  #dialogContent {
    font-size: 15px;
    color: var(--ink-body);
  }

  .entry {
    padding: 11px 0;
    border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  .entry button,
  .entry .entry-btn {
    margin-left: 8px;
  }

  .diff {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--surface-soft);
    color: var(--ink);
    padding: 12px;
    font-size: 14px;
    border-radius: 10px;
    max-height: 250px;
    overflow: auto;
  }

  .bad {
    color: var(--danger);
  }

  #dialogActions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }
`;

const FigurePopoverBar = styled.div`
  flex-shrink: 0;
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--primary-soft);
  display: flex;
  flex-direction: column;
  gap: 6px;

  .pop-head {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .pop-no {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink-navy);
    background: var(--surface);
    border: 1px solid var(--line);
    padding: 1px 7px;
    border-radius: 6px;
  }

  .pop-cap {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pop-dpi {
    font-size: 11px;
    padding: 1px 7px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--muted);
  }

  .pop-dpi.ok {
    color: #0f766e;
    border-color: rgba(15, 118, 110, 0.3);
  }

  .pop-dpi.warn {
    color: #b45309;
    border-color: rgba(245, 158, 11, 0.4);
  }

  .pop-dpi.error {
    color: var(--danger);
    border-color: rgba(224, 71, 60, 0.4);
  }

  .pop-links {
    margin-left: auto;
    display: flex;
    gap: 4px;
  }

  .pop-links button {
    font-size: 11.5px;
    padding: 2px 8px;
    border-radius: 999px;
  }

  .pop-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px 14px;
    flex-wrap: wrap;
  }

  .pop-group {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .pop-lbl {
    font-size: 11.5px;
    color: var(--muted);
    margin-right: 2px;
  }

  .pop-group button {
    font-size: 11.5px;
    padding: 2px 8px;
    border-radius: 999px;
  }

  .pop-group button.active {
    background: var(--primary);
    border-color: var(--primary);
    color: #fff;
  }

  .pop-group input[type="range"] {
    accent-color: var(--primary);
    width: 84px;
    cursor: pointer;
  }

  .pop-pct {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--ink-navy);
    min-width: 34px;
  }
`;

export default ThesisWorkbench;
