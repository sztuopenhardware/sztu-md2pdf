import React, { useEffect } from "react";
import styled, { css } from "styled-components";

const ConfirmCardModal = ({
  open = false,
  dark = false,
  title = "",
  description = "",
  confirmText = "确认",
  cancelText = "取消",
  showSaveLink = false,
  onSaveFirst,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <Overlay
      $dark={dark}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-card-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel?.();
        }
      }}
    >
      <div className="card">
        <svg
          className="noticeSvg"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="8"
            width="44"
            height="48"
            rx="10"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M32 22v14"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <circle cx="32" cy="44" r="2.6" fill="currentColor" />
        </svg>

        <p id="confirm-card-heading" className="cookieHeading">
          {title}
        </p>

        <p className="cookieDescription">
          {description}
          {showSaveLink && onSaveFirst && (
            <>
              <br />
              <button
                type="button"
                className="saveLink"
                onClick={() => {
                  onSaveFirst();
                }}
              >
                先保存当前文稿
              </button>
            </>
          )}
        </p>

        <div className="buttonContainer">
          <button type="button" className="acceptButton" onClick={onConfirm}>
            {confirmText}
          </button>
          <button type="button" className="declineButton" onClick={onCancel}>
            {cancelText}
          </button>
        </div>
      </div>
    </Overlay>
  );
};

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: ${({ $dark }) =>
    $dark ? "rgba(0, 0, 0, 0.62)" : "rgba(12, 15, 28, 0.42)"};
  backdrop-filter: blur(6px);

  .card {
    width: min(340px, 92vw);
    min-height: 232px;
    border-radius: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px 28px;
    gap: 13px;
    position: relative;
    overflow: hidden;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;

    ${({ $dark }) =>
      $dark
        ? css`
            background-color: #18191e;
            border: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
          `
        : css`
            background-color: #ffffff;
            border: 1px solid #e6e9f4;
            box-shadow: 0 16px 40px rgba(0, 5, 75, 0.14);
          `}
  }

  .noticeSvg {
    width: 48px;
    height: 48px;
    color: ${({ $dark }) => ($dark ? "#7b9bff" : "#4a74fb")};
    flex-shrink: 0;
  }

  .cookieHeading {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
    text-align: center;
    color: ${({ $dark }) => ($dark ? "#f3f5ff" : "#00054b")};
  }

  .cookieDescription {
    margin: 0;
    text-align: center;
    font-size: 13px;
    line-height: 1.65;
    font-weight: 500;
    color: ${({ $dark }) => ($dark ? "#a7adc8" : "#5a6082")};
  }

  .saveLink {
    display: inline;
    margin-top: 4px;
    padding: 0;
    border: none;
    background: transparent;
    color: ${({ $dark }) => ($dark ? "#7b9bff" : "#4a74fb")};
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    border-radius: 4px;
  }

  .saveLink:hover {
    text-decoration: underline;
    background: transparent;
    border: none;
  }

  .buttonContainer {
    display: flex;
    gap: 16px;
    flex-direction: row;
    margin-top: 4px;
  }

  .acceptButton {
    min-width: 96px;
    height: 34px;
    padding: 0 18px;
    border: none;
    color: #ffffff;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    border-radius: 20px;
    transition: all 0.25s ease;

    ${({ $dark }) =>
      $dark
        ? css`
            background-color: #6e8ffb;
            box-shadow: 0 4px 12px -1px rgba(110, 143, 251, 0.45);

            &:hover {
              background-color: #8b6dff;
              border: none;
              box-shadow: 0 8px 18px -3px rgba(139, 109, 255, 0.48);
            }
          `
        : css`
            background-color: #4a74fb;
            box-shadow: 0 4px 10px -1px rgba(74, 116, 251, 0.45);

            &:hover {
              background-color: #6c18ff;
              border: none;
              box-shadow: 0 8px 16px -3px rgba(108, 24, 255, 0.45);
            }
          `}
  }

  .declineButton {
    min-width: 96px;
    height: 34px;
    padding: 0 18px;
    border: none;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    border-radius: 20px;
    transition: all 0.25s ease;

    ${({ $dark }) =>
      $dark
        ? css`
            background-color: #2a2d36;
            color: #e2e5f2;
            box-shadow: 0 4px 10px -2px rgba(0, 0, 0, 0.45);

            &:hover {
              background-color: #373b47;
              border: none;
              box-shadow: 0 8px 14px -3px rgba(0, 0, 0, 0.55);
            }
          `
        : css`
            background-color: #e5e8f2;
            color: #2e334d;
            box-shadow: 0 4px 8px -2px rgba(0, 5, 75, 0.14);

            &:hover {
              background-color: #d7dcec;
              border: none;
              box-shadow: 0 8px 14px -3px rgba(0, 5, 75, 0.2);
            }
          `}
  }
`;

export default ConfirmCardModal;
