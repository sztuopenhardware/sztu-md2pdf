import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled, { css, keyframes } from "styled-components";

const ACCENT_MAP = {
  ocean: {
    light: {
      base: "#2E6BE6",
      hover: "#4A74FB",
      shadow: "0 4px 12px rgba(46, 107, 230, 0.28)",
    },
    dark: {
      base: "#2C5CE0",
      hover: "#5380FF",
      shadow: "0 4px 14px rgba(44, 92, 224, 0.36)",
    },
  },
  royal: {
    light: {
      base: "#4A74FB",
      hover: "#6C18FF",
      shadow: "0 4px 12px rgba(74, 116, 251, 0.3)",
    },
    dark: {
      base: "#567BFF",
      hover: "#7C4DFF",
      shadow: "0 4px 14px rgba(86, 123, 255, 0.36)",
    },
  },
};

const pulseLight = keyframes`
  0% {
    box-shadow: 0 0 0 0 rgba(74, 116, 251, 0.45);
  }
  70% {
    box-shadow: 0 0 0 8px rgba(74, 116, 251, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(74, 116, 251, 0);
  }
`;

const pulseDark = keyframes`
  0% {
    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.4);
  }
  70% {
    box-shadow: 0 0 0 8px rgba(255, 255, 255, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);
  }
`;

const DocTypeSelect = ({
  id = "docType",
  value,
  options = [],
  onChange,
  ariaLabel = "选择文档类型",
  accent = "ocean",
  icon = "doc",
  dark = false,
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: 12, top: 0, bottom: null, minWidth: 236 });
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const closeTimerRef = useRef(null);
  const popoverId = useId();

  const current = options.find((opt) => opt.value === value) || options[0];
  const group = ACCENT_MAP[accent] || ACCENT_MAP.ocean;
  const palette = dark ? group.dark : group.light;

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const minWidth = Math.max(236, Math.round(rect.width));
    const maxW = Math.min(340, window.innerWidth - 24);
    const estWidth = Math.min(maxW, Math.max(minWidth, 260));
    const estHeight = Math.min(410, options.length * 46 + 24);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < estHeight && spaceAbove > spaceBelow;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - estWidth - 12));

    if (openUp) {
      setPos({
        left,
        top: null,
        bottom: window.innerHeight - rect.top + 8,
        minWidth,
      });
    } else {
      setPos({
        left,
        top: rect.bottom + 8,
        bottom: null,
        minWidth,
      });
    }
  }, [options.length]);

  useEffect(() => {
    return () => clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();
    const rafId = requestAnimationFrame(() => {
      const checkedRadio = popoverRef.current?.querySelector('input[type="radio"]:checked');
      (checkedRadio || popoverRef.current?.querySelector('input[type="radio"]'))?.focus({
        preventScroll: true,
      });
    });

    const handleOutside = (e) => {
      if (triggerRef.current?.contains(e.target) || popoverRef.current?.contains(e.target)) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updatePosition]);

  const handleSelect = (nextValue) => {
    clearTimeout(closeTimerRef.current);
    onChange?.({ target: { value: nextValue } });
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      triggerRef.current?.focus();
    }, 140);
  };

  return (
    <StyledWrapper $palette={palette} $open={open}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="container-btn-file"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        {icon === "pdf" ? (
          <svg
            className="doc-icon"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            width={18}
            height={18}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="3"
              width="16"
              height="18"
              rx="2.5"
              stroke="#fff"
              strokeWidth="1.9"
            />
            <path
              d="M8 8h8M8 12h8M8 16h5"
              stroke="#fff"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            className="doc-icon"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            width={18}
            height={18}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M14 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10a2.5 2.5 0 0 0 2.5-2.5V8L14 2.5Z"
              stroke="#fff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14 2.5V8h5.5M8.5 13h7M8.5 17h4.5"
              stroke="#fff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span className="selected-text">{current?.label || value}</span>
        <svg
          className="chevron-icon"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          width={15}
          height={15}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="m6 9 6 6 6-6"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open &&
        createPortal(
          <PopoverContainer
            ref={popoverRef}
            id={popoverId}
            $dark={dark}
            role="radiogroup"
            aria-label={ariaLabel}
            style={{
              left: `${pos.left}px`,
              top: pos.top !== null ? `${pos.top}px` : "auto",
              bottom: pos.bottom !== null ? `${pos.bottom}px` : "auto",
              minWidth: `${pos.minWidth}px`,
            }}
          >
            <div className="popover-card">
              <div className="radio-input">
                {options.map((opt) => {
                  const checked = opt.value === value;
                  const optId = `${id}-opt-${opt.value}`;
                  return (
                    <label
                      key={opt.value}
                      htmlFor={optId}
                      className={`label${checked ? " is-checked" : ""}`}
                    >
                      <input
                        id={optId}
                        type="radio"
                        name={`${id}-radio`}
                        value={opt.value}
                        checked={checked}
                        onChange={() => handleSelect(opt.value)}
                      />
                      <p className="text">{opt.label}</p>
                    </label>
                  );
                })}
              </div>
            </div>
          </PopoverContainer>,
          document.body
        )}
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  display: inline-flex;
  align-items: center;
  max-width: 100%;

  button.container-btn-file {
    display: inline-flex;
    position: relative;
    justify-content: center;
    align-items: center;
    gap: 8px;
    height: 34px;
    max-width: 100%;
    background-color: ${(p) => p.$palette.base};
    color: #fff;
    border: none;
    padding: 0 14px;
    border-radius: 9px;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    z-index: 1;
    cursor: pointer;
    box-shadow: ${(p) => p.$palette.shadow};
    transition: all 250ms;
  }

  .doc-icon,
  .chevron-icon {
    flex-shrink: 0;
    pointer-events: none;
  }

  .chevron-icon {
    transition: transform 0.25s ease;
    transform: rotate(${(p) => (p.$open ? "180deg" : "0deg")});
  }

  .selected-text {
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }

  button.container-btn-file::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 0;
    transform: translateX(-50%);
    height: 100%;
    width: ${(p) => (p.$open ? "100%" : "0")};
    border-radius: 9px;
    background-color: ${(p) => p.$palette.hover};
    z-index: -1;
    transition: all 350ms;
  }

  button.container-btn-file:hover:not(:disabled) {
    background-color: ${(p) => p.$palette.base};
    border: none;
  }

  button.container-btn-file:hover:not(:disabled)::before,
  button.container-btn-file:focus-visible::before {
    width: 100%;
  }

  button.container-btn-file:focus-visible {
    outline: 2px solid var(--primary, #4a74fb);
    outline-offset: 2px;
  }
`;

const PopoverContainer = styled.div`
  position: fixed;
  z-index: 80;
  max-width: min(340px, calc(100vw - 24px));

  .popover-card {
    isolation: isolate;
    padding: 8px;
    border-radius: 14px;
    max-height: min(410px, calc(100vh - 28px));
    overflow-y: auto;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;

    ${({ $dark }) =>
      $dark
        ? css`
            background: #171920;
            border: 1px solid rgba(255, 255, 255, 0.12);
            box-shadow: 0 18px 44px rgba(0, 0, 0, 0.65);
          `
        : css`
            background: rgba(255, 255, 255, 0.97);
            backdrop-filter: blur(16px);
            border: 1px solid #dce5fe;
            box-shadow: 0 14px 36px rgba(0, 5, 75, 0.14);
          `}
  }

  .radio-input {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .radio-input * {
    box-sizing: border-box;
    padding: 0;
    margin: 0;
  }

  .radio-input label {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 14px;
    width: 100%;
    cursor: pointer;
    height: 40px;
    position: relative;
  }

  .radio-input label::before {
    position: absolute;
    content: "";
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    height: 36px;
    z-index: -1;
    transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    border-radius: 10px;
    border: 2px solid transparent;
  }

  .radio-input label:hover::before {
    transition: all 0.2s ease;
    background-color: ${({ $dark }) => ($dark ? "#2a2e3c" : "#f2f5ff")};
  }

  .radio-input .label:has(input:checked)::before,
  .radio-input .label.is-checked::before {
    background-color: ${({ $dark }) => ($dark ? "#2d3750" : "#eef2ff")};
    border-color: ${({ $dark }) => ($dark ? "#435dd8" : "#4a74fb")};
    height: 40px;
  }

  .radio-input .label .text {
    color: ${({ $dark }) => ($dark ? "#e8ecf8" : "#283048")};
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
  }

  .radio-input .label.is-checked .text {
    color: ${({ $dark }) => ($dark ? "#ffffff" : "#00054b")};
    font-weight: 600;
  }

  .radio-input .label input[type="radio"] {
    flex-shrink: 0;
    appearance: none;
    width: 17px;
    height: 17px;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    background-color: ${({ $dark }) => ($dark ? "#202030" : "#e3e8f6")};
    border: 1px solid
      ${({ $dark }) => ($dark ? "rgba(255, 255, 255, 0.16)" : "#c5cfe8")};
  }

  .radio-input .label input[type="radio"]:checked {
    background-color: ${({ $dark }) => ($dark ? "#435dd8" : "#4a74fb")};
    border-color: ${({ $dark }) => ($dark ? "#435dd8" : "#4a74fb")};
    @media (prefers-reduced-motion: no-preference) {
      animation: ${({ $dark }) => ($dark ? pulseDark : pulseLight)} 0.7s forwards;
    }
  }

  .radio-input .label input[type="radio"]::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    transition: transform 0.12s cubic-bezier(0.165, 0.84, 0.44, 1);
    background-color: #ffffff;
    transform: scale(0);
  }

  .radio-input .label input[type="radio"]:checked::before {
    transform: scale(1);
  }

  @media (prefers-reduced-motion: reduce) {
    .radio-input label::before,
    .radio-input .label input[type="radio"]::before {
      transition-duration: 0.01ms;
      transition-timing-function: linear;
    }
  }
`;

export default DocTypeSelect;
