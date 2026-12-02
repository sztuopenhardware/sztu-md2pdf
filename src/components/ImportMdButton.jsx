import React from "react";
import styled from "styled-components";

const ImportMdButton = ({
  id = "open",
  label = "导入文稿",
  disabled = false,
  onClick,
}) => {
  return (
    <StyledWrapper>
      <button
        id={id}
        type="button"
        className="container-btn-file"
        disabled={disabled}
        onClick={onClick}
      >
        <svg
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          width={22}
          height={22}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect
            x="1.5"
            y="4.5"
            width="21"
            height="15"
            rx="2.5"
            stroke="#fff"
            strokeWidth="1.8"
          />
          <path
            d="M5 15V9l2.75 3.4L10.5 9v6"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 9v6m0 0-2.3-2.4M16.5 15l2.3-2.4"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {label}
      </button>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;

  .container-btn-file {
    display: inline-flex;
    position: relative;
    justify-content: center;
    align-items: center;
    height: 40px;
    background-color: #5aa9ff;
    color: #fff;
    border-style: none;
    padding: 0 18px;
    border-radius: 10px;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    z-index: 1;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(90, 169, 255, 0.34);
    transition: all 250ms;
  }

  .container-btn-file > svg {
    margin-right: 0.55em;
    flex-shrink: 0;
  }

  .container-btn-file::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 0;
    transform: translateX(-50%);
    height: 100%;
    width: 0;
    border-radius: 10px;
    background-color: #3b8df6;
    z-index: -1;
    transition: all 350ms;
  }

  .container-btn-file:hover:not(:disabled) {
    background-color: #5aa9ff;
    border-style: none;
  }

  .container-btn-file:hover:not(:disabled)::before {
    width: 100%;
  }

  .container-btn-file:focus-visible {
    outline: 2px solid var(--primary, #4a74fb);
    outline-offset: 2px;
  }

  .container-btn-file:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export default ImportMdButton;
