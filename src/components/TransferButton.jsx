import React from "react";
import styled from "styled-components";

const EXPORT_ARROW_PATH =
  "M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17";
const IMPORT_ARROW_PATH =
  "M12 3v12m0-12l-4 4m4-4l4 4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17";

const TransferButton = ({
  id,
  as,
  href,
  download,
  target,
  rel,
  label,
  tooltip,
  direction = "export",
  variant = "primary",
  compact = false,
  width,
  disabled = false,
  onClick,
  title,
}) => {
  const isAnchor = as === "a" || Boolean(href);
  const pathD = direction === "import" ? IMPORT_ARROW_PATH : EXPORT_ARROW_PATH;
  const resolvedWidth =
    width || (label && label.length >= 6 ? (compact ? "124px" : "136px") : compact ? "98px" : "118px");

  const inner = (
    <div className="button-wrapper">
      <div className="text">{label}</div>
      <span className="icon" aria-hidden="true">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          width="2em"
          height="2em"
          preserveAspectRatio="xMidYMid meet"
          viewBox="0 0 24 24"
        >
          <path
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={pathD}
          />
        </svg>
      </span>
    </div>
  );

  return (
    <StyledWrapper $variant={variant} $compact={compact} $width={resolvedWidth} $hasTooltip={Boolean(tooltip)}>
      {isAnchor ? (
        <a
          id={id}
          className="button transfer-btn"
          href={href}
          download={download}
          target={target}
          rel={rel}
          title={title}
          data-tooltip={tooltip || undefined}
          onClick={onClick}
        >
          {inner}
        </a>
      ) : (
        <button
          id={id}
          type="button"
          className="button transfer-btn"
          title={title}
          disabled={disabled}
          data-tooltip={tooltip || undefined}
          onClick={onClick}
        >
          {inner}
        </button>
      )}
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;

  .transfer-btn {
    --width: ${(p) => p.$width};
    --height: ${(p) => (p.$compact ? "34px" : "40px")};
    --tooltip-height: ${(p) => (p.$compact ? "30px" : "32px")};
    --tooltip-width: ${(p) => (p.$compact ? "116px" : "126px")};
    --gap-between-tooltip-to-button: 16px;
    --button-color: ${(p) => (p.$variant === "secondary" ? "#2E4C8C" : "#4A74FB")};
    --button-hover-color: ${(p) => (p.$variant === "secondary" ? "#4A74FB" : "#6C18FF")};
    --tooltip-color: #ffffff;
    width: var(--width);
    height: var(--height);
    background: var(--button-color);
    position: relative;
    text-align: center;
    border-radius: ${(p) => (p.$compact ? "9px" : "10px")};
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-size: ${(p) => (p.$compact ? "13px" : "14px")};
    font-weight: 600;
    border: none;
    padding: 0;
    cursor: pointer;
    box-shadow: ${(p) =>
      p.$variant === "secondary"
        ? "0 3px 10px rgba(46, 76, 140, 0.2)"
        : "0 4px 12px rgba(74, 116, 251, 0.26)"};
    transition: background 0.3s, box-shadow 0.2s ease, opacity 0.2s ease;
    display: inline-block;
    text-decoration: none;
  }

  .transfer-btn::before {
    display: ${(p) => (p.$hasTooltip ? "block" : "none")};
    position: absolute;
    content: attr(data-tooltip);
    min-width: var(--tooltip-width);
    width: max-content;
    max-width: 190px;
    padding: 0 10px;
    height: var(--tooltip-height);
    background-color: var(--tooltip-color);
    font-size: 12px;
    font-weight: 500;
    color: #131523;
    border-radius: 6px;
    line-height: var(--tooltip-height);
    bottom: calc(var(--height) + var(--gap-between-tooltip-to-button) + 10px);
    left: 50%;
    transform: translateX(-50%);
    box-shadow: 0 6px 18px rgba(0, 5, 75, 0.16);
    border: 1px solid rgba(0, 5, 75, 0.08);
    pointer-events: none;
    white-space: nowrap;
    z-index: 20;
  }

  .transfer-btn::after {
    display: ${(p) => (p.$hasTooltip ? "block" : "none")};
    position: absolute;
    content: "";
    width: 0;
    height: 0;
    border: 8px solid transparent;
    border-top-color: var(--tooltip-color);
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(100% + var(--gap-between-tooltip-to-button) - 8px);
    pointer-events: none;
    z-index: 20;
  }

  .transfer-btn::after,
  .transfer-btn::before {
    opacity: 0;
    visibility: hidden;
    transition: all 0.35s ease;
  }

  .text {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 8px;
    white-space: nowrap;
  }

  .button-wrapper,
  .text,
  .icon {
    overflow: hidden;
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    color: #fff;
    border-radius: inherit;
    pointer-events: none;
  }

  .text {
    transform: translateY(0);
  }

  .text,
  .icon {
    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .icon {
    color: #fff;
    transform: translateY(100%);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .icon svg {
    width: ${(p) => (p.$compact ? "20px" : "22px")};
    height: ${(p) => (p.$compact ? "20px" : "22px")};
  }

  .transfer-btn:hover:not(:disabled),
  .transfer-btn:focus-visible:not(:disabled) {
    background: var(--button-hover-color);
    border: none;
  }

  .transfer-btn:hover:not(:disabled) .text,
  .transfer-btn:focus-visible:not(:disabled) .text {
    transform: translateY(-100%);
  }

  .transfer-btn:hover:not(:disabled) .icon,
  .transfer-btn:focus-visible:not(:disabled) .icon {
    transform: translateY(0);
  }

  @media (prefers-reduced-motion: reduce) {
    .text,
    .icon {
      transition: none;
    }

    .transfer-btn::after,
    .transfer-btn::before {
      transition: opacity 0.1s ease;
    }

    .transfer-btn:hover:not(:disabled) .text,
    .transfer-btn:focus-visible:not(:disabled) .text {
      transform: translateY(0);
    }

    .transfer-btn:hover:not(:disabled) .icon,
    .transfer-btn:focus-visible:not(:disabled) .icon {
      transform: translateY(100%);
    }
  }

  .transfer-btn:hover:not(:disabled)::before,
  .transfer-btn:hover:not(:disabled)::after,
  .transfer-btn:focus-visible:not(:disabled)::before,
  .transfer-btn:focus-visible:not(:disabled)::after {
    opacity: 1;
    visibility: visible;
  }

  .transfer-btn:hover:not(:disabled)::after,
  .transfer-btn:focus-visible:not(:disabled)::after {
    bottom: calc(var(--height) + var(--gap-between-tooltip-to-button) - 16px);
  }

  .transfer-btn:hover:not(:disabled)::before,
  .transfer-btn:focus-visible:not(:disabled)::before {
    bottom: calc(var(--height) + var(--gap-between-tooltip-to-button));
  }

  .transfer-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    pointer-events: none;
  }
`;

export default TransferButton;
