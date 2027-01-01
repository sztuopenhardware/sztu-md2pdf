import React, { useEffect, useMemo, useRef } from "react";
import styled, { css } from "styled-components";

function escHtml(s) {
  return String(s).replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));
}

function highlightInline(text) {
  let out = "";
  const tokenRe =
    /(`[^`\n]+`|\$\$?[^$\n]+\$\$?|!\[[^\]]*\]\([^)]*\)|\[[^\]]+\]\([^)]*\)|\*\*[^*\n]+\*\*|【[^】\n]+】)/g;
  let last = 0;
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) {
      out += escHtml(text.slice(last, m.index));
    }
    const tok = m[0];
    if (tok.startsWith("`")) {
      out += `<span class="color-3">${escHtml(tok)}</span>`;
    } else if (tok.startsWith("$")) {
      out += `<span class="color-1">${escHtml(tok)}</span>`;
    } else if (tok.startsWith("![") || tok.startsWith("[")) {
      out += `<span class="color-2">${escHtml(tok)}</span>`;
    } else {
      out += `<span class="color-0">${escHtml(tok)}</span>`;
    }
    last = tokenRe.lastIndex;
  }
  if (last < text.length) {
    out += escHtml(text.slice(last));
  }
  return out;
}

function highlightMarkdown(source) {
  if (!source) return "";
  const lines = source.split("\n");
  let inFrontmatter = false;
  let inFence = false;
  const htmlLines = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (i === 0 && trimmed === "---") {
      inFrontmatter = true;
      htmlLines.push(`<span class="color-0">${escHtml(raw)}</span>`);
      continue;
    }

    if (inFrontmatter) {
      if (trimmed === "---" || trimmed === "...") {
        inFrontmatter = false;
        htmlLines.push(`<span class="color-0">${escHtml(raw)}</span>`);
        continue;
      }
      if (trimmed.startsWith("#")) {
        htmlLines.push(`<span class="color-muted">${escHtml(raw)}</span>`);
        continue;
      }
      const kv = raw.match(/^(\s*[A-Za-z0-9_-]+)(\s*:\s*)(.*)$/);
      if (kv) {
        const [, keyPart, colonPart, valPart] = kv;
        const valClass = /^\s*-?\d+(?:\.\d+)?\s*$/.test(valPart) ? "color-1" : "color-3";
        htmlLines.push(
          `<span class="color-2">${escHtml(keyPart)}</span>` +
            `<span class="color-sep">${escHtml(colonPart)}</span>` +
            `<span class="${valClass}">${escHtml(valPart)}</span>`
        );
        continue;
      }
      const listItem = raw.match(/^(\s*-\s+)(.*)$/);
      if (listItem) {
        htmlLines.push(
          `<span class="color-0">${escHtml(listItem[1])}</span>` +
            `<span class="color-3">${escHtml(listItem[2])}</span>`
        );
        continue;
      }
      htmlLines.push(`<span class="color-3">${escHtml(raw)}</span>`);
      continue;
    }

    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      htmlLines.push(`<span class="color-1">${escHtml(raw)}</span>`);
      continue;
    }

    if (inFence) {
      htmlLines.push(`<span class="color-3">${escHtml(raw)}</span>`);
      continue;
    }

    const heading = raw.match(/^(\s*#{1,6}\s+)(.*)$/);
    if (heading) {
      htmlLines.push(
        `<span class="color-0">${escHtml(heading[1])}${escHtml(heading[2])}</span>`
      );
      continue;
    }

    const blockquote = raw.match(/^(\s*>\s?)(.*)$/);
    if (blockquote) {
      htmlLines.push(
        `<span class="color-1">${escHtml(blockquote[1])}</span>${highlightInline(blockquote[2])}`
      );
      continue;
    }

    const listLine = raw.match(/^(\s*(?:[-+*]|\d+[.)])\s+)(.*)$/);
    if (listLine) {
      htmlLines.push(
        `<span class="color-2">${escHtml(listLine[1])}</span>${highlightInline(listLine[2])}`
      );
      continue;
    }

    if (trimmed.startsWith("|")) {
      htmlLines.push(`<span class="color-2">${escHtml(raw)}</span>`);
      continue;
    }

    htmlLines.push(highlightInline(raw));
  }

  return htmlLines.join("\n") + (source.endsWith("\n") ? " " : "");
}

const CodeEditorPane = ({
  textareaRef,
  dark = false,
  value,
  disabled = false,
  placeholder = "",
  dragging = false,
  charCount = 0,
  onChange,
  onKeyDown,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onClear,
}) => {
  const highlightRef = useRef(null);

  const highlightedHtml = useMemo(() => highlightMarkdown(value), [value]);

  const syncScroll = () => {
    const ta = textareaRef?.current;
    const pre = highlightRef.current;
    if (!ta || !pre) return;
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
  };

  useEffect(() => {
    syncScroll();
  }, [value]);

  return (
    <StyledWrapper $dark={dark}>
      <div className="editor-shell">
        <div className="code-editor">
          <div className="header">
            <span className="title">文稿编辑区</span>
            <div className="header-right">
              <span id="stats">{charCount.toLocaleString()} 字符</span>
              <button
                type="button"
                className="icon-btn"
                title="清空当前编辑内容"
                aria-label="清空当前编辑内容"
                onClick={onClear}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  className="icon"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeWidth={2}
                    stroke="currentColor"
                    d="M6 6L18 18"
                  />
                  <path
                    strokeLinecap="round"
                    strokeWidth={2}
                    stroke="currentColor"
                    d="M18 6L6 18"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div className="editor-content">
            <pre
              ref={highlightRef}
              className="code-highlight"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />
            <label htmlFor="source" className="sr">
              文稿编辑区
            </label>
            <textarea
              ref={textareaRef}
              id="source"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={placeholder}
              disabled={disabled}
              value={value}
              className={dragging ? "drag" : ""}
              onChange={onChange}
              onKeyDown={onKeyDown}
              onScroll={syncScroll}
              onDragEnter={onDragEnter}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
            />
          </div>
        </div>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;

  .editor-shell {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 8px;
    background: var(--surface-bar, #f8f9fc);
  }

  .code-editor {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: 10px;
    padding: 2px;
    overflow: hidden;
    transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

    ${({ $dark }) =>
      $dark
        ? css`
            background-color: #141518;
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: 0px 4px 30px rgba(0, 0, 0, 0.55);
          `
        : css`
            background-color: #ffffff;
            border: 1px solid var(--line, #e6e9f4);
            box-shadow: 0 4px 20px rgba(0, 5, 75, 0.06);
          `}
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px 8px;
    border-bottom: 1px solid
      ${({ $dark }) => ($dark ? "rgba(255, 255, 255, 0.08)" : "#eef0f7")};
    flex-shrink: 0;
  }

  .title {
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-weight: 900;
    font-size: 14px;
    letter-spacing: 1.2px;
    color: ${({ $dark }) => ($dark ? "rgb(212, 212, 212)" : "#00054b")};
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  #stats {
    color: ${({ $dark }) => ($dark ? "rgb(164, 170, 184)" : "#72759c")};
    font-size: 13px;
  }

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    background: transparent;
    color: ${({ $dark }) => ($dark ? "#9ba0b0" : "#72759c")};
    border-radius: 50px;
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  .icon-btn:hover {
    background-color: ${({ $dark }) => ($dark ? "#6e7281" : "#eef2ff")};
    color: ${({ $dark }) => ($dark ? "#ffffff" : "#00054b")};
    border: none;
  }

  .icon {
    width: 18px;
    height: 18px;
    display: block;
  }

  .editor-content {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .code-highlight,
  #source {
    margin: 0;
    width: 100%;
    height: 100%;
    padding: 14px 16px;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-size: 15px;
    line-height: 1.75;
    letter-spacing: normal;
    tab-size: 4;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-wrap: break-word;
    overflow-y: scroll;
    overflow-x: hidden;
    box-sizing: border-box;
  }

  .code-highlight {
    --scrollbar-thumb: transparent;
    --scrollbar-track: transparent;
    position: absolute;
    inset: 0;
    z-index: 1;
    color: ${({ $dark }) => ($dark ? "rgb(228, 232, 240)" : "#1e2438")};
    pointer-events: none;
    user-select: none;
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }

  #source {
    --scrollbar-thumb: ${({ $dark }) => ($dark ? "#5e667a" : "#8089a6")};
    --scrollbar-track: ${({ $dark }) => ($dark ? "#141518" : "#f5f6fa")};
    position: relative;
    z-index: 2;
    display: block;
    resize: none;
    border: none;
    outline: none;
    background: transparent;
    color: transparent;
    caret-color: ${({ $dark }) => ($dark ? "#ffffff" : "#131523")};
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
  }

  @supports not (scrollbar-color: auto) {
    .code-highlight,
    #source {
      scrollbar-width: auto;
    }

    .code-highlight::-webkit-scrollbar,
    #source::-webkit-scrollbar {
      width: 8px;
    }

    .code-highlight::-webkit-scrollbar-track,
    .code-highlight::-webkit-scrollbar-thumb {
      background: transparent;
    }

    #source::-webkit-scrollbar-track {
      background: var(--scrollbar-track);
    }

    #source::-webkit-scrollbar-thumb {
      background: var(--scrollbar-thumb);
      border-radius: 4px;
    }
  }

  #source::placeholder {
    color: ${({ $dark }) =>
      $dark ? "rgba(212, 212, 212, 0.42)" : "rgba(114, 117, 156, 0.58)"};
  }

  #source::selection {
    background: ${({ $dark }) =>
      $dark ? "rgba(86, 156, 214, 0.36)" : "rgba(74, 116, 251, 0.22)"};
    color: transparent;
  }

  #source.drag {
    outline: 2px dashed ${({ $dark }) => ($dark ? "rgb(86, 156, 214)" : "#4a74fb")};
    outline-offset: -4px;
  }

  .color-0 {
    color: ${({ $dark }) => ($dark ? "rgb(86, 156, 214)" : "#1d5cd6")};
    font-weight: 600;
  }

  .color-1 {
    color: ${({ $dark }) => ($dark ? "rgb(182, 206, 168)" : "#2e7d32")};
  }

  .color-2 {
    color: ${({ $dark }) => ($dark ? "rgb(156, 220, 254)" : "#0b7285")};
  }

  .color-3 {
    color: ${({ $dark }) => ($dark ? "rgb(207, 146, 120)" : "#b85024")};
  }

  .color-muted {
    color: ${({ $dark }) => ($dark ? "rgb(125, 134, 150)" : "#858ca6")};
  }

  .color-sep {
    color: ${({ $dark }) => ($dark ? "rgb(212, 212, 212)" : "#5a6082")};
  }
`;

export default CodeEditorPane;
