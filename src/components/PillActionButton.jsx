import React from "react";
import styled from "styled-components";

const PillActionButton = ({
  id,
  as,
  href,
  target,
  rel,
  children,
  onClick,
  disabled = false,
  ariaLabel,
  wrapperClassName,
  compact = false,
}) => {
  const isAnchor = as === "a" || Boolean(href);

  return (
    <StyledWrapper className={wrapperClassName} $compact={compact}>
      {isAnchor ? (
        <a
          id={id}
          className="btn"
          href={href}
          target={target}
          rel={rel}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          {children}
        </a>
      ) : (
        <button
          id={id}
          type="button"
          className="btn"
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          {children}
        </button>
      )}
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  display: inline-flex;
  position: relative;
  isolation: isolate;
  flex-shrink: 0;

  .btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: ${(p) => (p.$compact ? "30px" : "34px")};
    padding: ${(p) => (p.$compact ? "0 13px" : "0 16px")};
    border-radius: 6em;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-size: ${(p) => (p.$compact ? "12.5px" : "13.5px")};
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    transition: all 0.2s ease;
    color: var(--pill-btn-fg, #0f172a);
    background-color: var(--pill-btn-bg, #ffffff);
    border: 1px solid var(--pill-btn-border, #d9e1f5);
    box-shadow: var(--pill-btn-shadow, 0 2px 8px rgba(0, 5, 75, 0.07));
  }

  .btn:hover:not(:disabled) {
    transform: translateY(-3px);
    background-color: var(--pill-btn-hover-bg, #ffffff);
    border-color: var(--pill-btn-hover-border, #b8c9fb);
    box-shadow: var(--pill-btn-hover-shadow, 0 10px 20px rgba(74, 116, 251, 0.18));
  }

  .btn:active:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: var(--pill-btn-active-shadow, 0 5px 10px rgba(74, 116, 251, 0.16));
  }

  .btn::after {
    content: "";
    display: inline-block;
    height: 100%;
    width: 100%;
    border-radius: 100px;
    position: absolute;
    top: 0;
    left: 0;
    z-index: -1;
    transition: all 0.4s;
    background-color: var(--pill-btn-halo, rgba(74, 116, 251, 0.26));
    pointer-events: none;
  }

  .btn:hover:not(:disabled)::after {
    transform: scaleX(1.35) scaleY(1.55);
    opacity: 0;
  }

  .btn:disabled {
    opacity: 0.56;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    .btn {
      transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .btn:hover:not(:disabled),
    .btn:active:not(:disabled) {
      transform: none;
    }

    .btn::after {
      display: none;
    }
  }
`;

export default PillActionButton;
