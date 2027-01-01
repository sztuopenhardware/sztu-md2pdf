import React, { useEffect, useId, useRef, useState } from "react";
import styled, { css } from "styled-components";
import { attachDialogLightDismissFallback } from "../lib/dialogUtils.js";

const PWSH_CMD = `$d = "$env:LOCALAPPDATA\\sztu-md2pdf"
New-Item -ItemType Directory -Force -Path $d | Out-Null
Invoke-WebRequest "https://sztuopenhardware.github.io/sztu-md2pdf/cli/sztu-md2pdf.mjs" -OutFile "$d\\sztu-md2pdf.mjs"
node "$d\\sztu-md2pdf.mjs" ".\\input.md" -o ".\\output.pdf" --json`;

const BASH_CMD = `DIR="\${XDG_CACHE_HOME:-$HOME/.cache}/sztu-md2pdf"
mkdir -p "$DIR"
curl -fsSL "https://sztuopenhardware.github.io/sztu-md2pdf/cli/sztu-md2pdf.mjs" -o "$DIR/sztu-md2pdf.mjs"
node "$DIR/sztu-md2pdf.mjs" ./input.md -o ./output.pdf --json`;

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

const CliGuideModal = ({ open = false, dark = false, onClose }) => {
  const [shell, setShell] = useState("pwsh");
  const [copyState, setCopyState] = useState("idle"); // "idle" | "copied" | "failed"
  const [copyNotice, setCopyNotice] = useState("");
  const dlgRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  const copyTimerRef = useRef(null);
  const lastNoticeRef = useRef("");
  const headingId = useId();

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

  useEffect(() => {
    clearTimeout(copyTimerRef.current);
    setCopyState("idle");
    setCopyNotice("");
    return () => clearTimeout(copyTimerRef.current);
  }, [shell, open]);

  const cmdText = shell === "pwsh" ? PWSH_CMD : BASH_CMD;

  const announceCopy = (ok) => {
    clearTimeout(copyTimerRef.current);
    let msg = ok ? "已复制" : "复制失败";
    if (msg === lastNoticeRef.current) {
      msg += "\u00A0";
    }
    lastNoticeRef.current = msg;
    setCopyState(ok ? "copied" : "failed");
    setCopyNotice("");
    requestAnimationFrame(() => setCopyNotice(msg));
    copyTimerRef.current = setTimeout(() => {
      setCopyState("idle");
      setCopyNotice("");
    }, 2000);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cmdText);
      announceCopy(true);
    } catch {
      const ok = legacyCopy(cmdText);
      announceCopy(ok);
    }
  };

  return (
    <Dialog
      ref={dlgRef}
      data-mwg-dialog=""
      closedby="any"
      $dark={dark}
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault();
        if (openRef.current) onClose?.();
      }}
      onClose={() => {
        if (openRef.current) onClose?.();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <div>
            <h2 id={headingId}>本地 CLI 与 AI 助手快速编译</h2>
            <p className="subtitle">
              本网页适合人工在线预览与试用；批量转换、自动化脚本及 AI 编程助手（如 Antigravity）推荐使用官方本地 CLI。
            </p>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="关闭弹窗">
            ×
          </button>
        </div>

        <ul className="benefits">
          <li>与网页版 1:1 同源编译全部 15 类官方模板（无需安装 Typst / TeX Live / Python / git）。</li>
          <li>直接读取本机文件、图片、<code>.bib</code> 与系统学校字体，免去浏览器附件上传与字体权限弹窗。</li>
          <li>首次运行按 <code>version.json</code> 缓存模板与引擎，后续本地复用，支持 <code>--offline</code>。</li>
        </ul>

        <div className="code-section">
          <div className="code-bar">
            <div className="tabs" role="tablist" aria-label="终端类型">
              <button
                type="button"
                role="tab"
                aria-selected={shell === "pwsh"}
                className={shell === "pwsh" ? "tab active" : "tab"}
                onClick={() => setShell("pwsh")}
              >
                Windows PowerShell
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={shell === "bash"}
                className={shell === "bash" ? "tab active" : "tab"}
                onClick={() => setShell("bash")}
              >
                macOS / Linux
              </button>
            </div>
            <div className="copy-wrap">
              <button
                type="button"
                className="copy-btn"
                data-copied={copyState === "copied" ? "" : undefined}
                data-failed={copyState === "failed" ? "" : undefined}
                onClick={handleCopy}
              >
                {copyState === "copied" ? "已复制" : copyState === "failed" ? "复制失败" : "复制命令"}
              </button>
              <span className="visually-hidden" role="status" aria-live="polite">
                {copyNotice}
              </span>
            </div>
          </div>
          <pre tabIndex={0} aria-label={shell === "pwsh" ? "Windows PowerShell 命令" : "macOS / Linux 命令"}>
            <code>{cmdText}</code>
          </pre>
        </div>

        <p className="font-note">
          字体说明：常规 13 类文档默认启用 <code>school</code> 模式自动扫描本机学校字体；若核心学校字体缺失，会报错提示补充 <code>--font-dir</code> 或使用 <code>--mode reading</code> 降级预览。海报类模板默认内置 MiSans 字体。
        </p>

        <div className="links">
          <a href="./llms.txt" target="_blank" rel="noopener noreferrer">
            查看完整说明 (llms.txt)
          </a>
          <a href="./cli/SKILL.md" target="_blank" rel="noopener noreferrer">
            查看 AI 技能 (SKILL.md)
          </a>
          <a href="./cli/sztu-md2pdf.mjs" target="_blank" rel="noopener noreferrer">
            下载 CLI 脚本 (.mjs)
          </a>
        </div>
      </div>
    </Dialog>
  );
};

const Dialog = styled.dialog`
  padding: 0;
  border: none;
  background: transparent;
  overflow: visible;
  max-width: none;
  max-height: none;
  margin: auto;

  &[open] {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &::backdrop {
    background: ${({ $dark }) =>
      $dark ? "rgba(0, 0, 0, 0.65)" : "rgba(12, 15, 28, 0.42)"};
    backdrop-filter: blur(6px);
  }

  .modal {
    width: min(640px, 94vw);
    max-height: 90vh;
    max-height: 90dvh;
    overflow-y: auto;
    border-radius: 16px;
    padding: 22px 24px 20px;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;

    ${({ $dark }) =>
      $dark
        ? css`
            background: #18191e;
            border: 1px solid rgba(255, 255, 255, 0.12);
            color: #d4d8e8;
            box-shadow: 0 24px 60px rgba(0, 0, 0, 0.68);
          `
        : css`
            background: #ffffff;
            border: 1px solid #e6e9f4;
            color: #333752;
            box-shadow: 0 20px 50px rgba(0, 5, 75, 0.16);
          `}
  }

  .modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
    color: ${({ $dark }) => ($dark ? "#f3f5ff" : "#00054b")};
  }

  .subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: ${({ $dark }) => ($dark ? "#a7adc8" : "#5a6082")};
  }

  .close-btn {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid ${({ $dark }) => ($dark ? "rgba(255,255,255,0.12)" : "#e2e8f0")};
    background: transparent;
    color: ${({ $dark }) => ($dark ? "#cbd5e1" : "#475569")};
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: ${({ $dark }) => ($dark ? "rgba(255,255,255,0.08)" : "#f1f5f9")};
  }

  .benefits {
    margin: 14px 0;
    padding-left: 18px;
    font-size: 13px;
    line-height: 1.7;
  }

  .benefits li + li {
    margin-top: 3px;
  }

  code {
    font-family: Consolas, "Courier New", monospace;
    font-size: 12px;
    padding: 1px 5px;
    border-radius: 4px;
    background: ${({ $dark }) => ($dark ? "rgba(255,255,255,0.08)" : "#f1f5f9")};
  }

  .code-section {
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid ${({ $dark }) => ($dark ? "rgba(255,255,255,0.12)" : "#dbe2f0")};
    background: ${({ $dark }) => ($dark ? "#101217" : "#0f172a")};
  }

  .code-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    background: rgba(255, 255, 255, 0.05);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .tabs {
    display: flex;
    gap: 6px;
  }

  .tab {
    padding: 4px 10px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: #94a3b8;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .tab.active {
    background: rgba(74, 116, 251, 0.28);
    color: #e2e8f0;
  }

  .copy-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }

  .copy-btn {
    min-inline-size: 64px;
    min-block-size: 26px;
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.08);
    color: #f8fafc;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .copy-btn:hover {
    background: rgba(74, 116, 251, 0.5);
    border-color: rgba(123, 155, 255, 0.65);
  }

  .copy-btn[data-copied] {
    background: rgba(16, 185, 129, 0.28);
    border-color: rgba(52, 211, 153, 0.65);
  }

  .copy-btn[data-failed] {
    background: rgba(239, 68, 68, 0.28);
    border-color: rgba(248, 113, 113, 0.65);
  }

  pre {
    margin: 0;
    padding: 12px 14px;
    overflow-x: auto;
    color: #e2e8f0;
    font-size: 12px;
    line-height: 1.65;
  }

  pre code {
    padding: 0;
    background: transparent;
    color: inherit;
    font-size: inherit;
  }

  .font-note {
    margin: 12px 0 0;
    font-size: 12.5px;
    line-height: 1.65;
    color: ${({ $dark }) => ($dark ? "#9aa0c2" : "#5a6082")};
  }

  .links {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid ${({ $dark }) => ($dark ? "rgba(255,255,255,0.08)" : "#e6e9f4")};
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .links a {
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
    padding: 6px 12px;
    border-radius: 8px;
    color: ${({ $dark }) => ($dark ? "#8aa4fc" : "#3660ea")};
    border: 1px solid ${({ $dark }) => ($dark ? "rgba(138,164,252,0.32)" : "#c7d6fe")};
    background: ${({ $dark }) => ($dark ? "rgba(110,143,251,0.1)" : "#f5f8ff")};
    transition: background 0.15s ease, border-color 0.15s ease;
  }

  .links a:hover {
    background: ${({ $dark }) => ($dark ? "rgba(110,143,251,0.2)" : "#e8efff")};
    border-color: ${({ $dark }) => ($dark ? "#8aa4fc" : "#4a74fb")};
  }
`;

export default CliGuideModal;
