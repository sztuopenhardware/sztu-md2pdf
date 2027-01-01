import React from "react";
import styled from "styled-components";

const TopNavRadio = ({ items, value, onChange, name = "sztu-top-nav", legend = "导航模块" }) => {
  const count = Math.max(1, items.length);
  const idx = Math.max(
    0,
    items.findIndex((item) => item.id === value)
  );

  return (
    <StyledWrapper $count={count} $activeIndex={idx}>
      <div className="pill-radio-container" role="radiogroup" aria-label={legend}>
        {items.map((item) => {
          const inputId = `${name}-${item.id}`;
          return (
            <React.Fragment key={item.id}>
              <input
                type="radio"
                id={inputId}
                name={name}
                value={item.id}
                checked={value === item.id}
                onChange={() => onChange(item.id)}
              />
              <label htmlFor={inputId}>{item.label}</label>
            </React.Fragment>
          );
        })}
        <div className="pill-indicator" aria-hidden="true">
          <span />
        </div>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  display: inline-flex;
  justify-content: center;

  .pill-radio-container {
    --total-options: ${(p) => p.$count};
    display: grid;
    grid-template-columns: repeat(${(p) => p.$count}, minmax(108px, 1fr));
    position: relative;
    background: var(--pill-bg, #F1F4FD);
    border: 1px solid var(--pill-border, #DCE5FE);
    border-radius: 3rem;
    padding: 5px;
    box-shadow: var(--pill-shadow, inset 0 1px 4px rgba(0, 5, 75, 0.08));
    width: fit-content;
  }

  .pill-radio-container input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
  }

  .pill-radio-container label {
    position: relative;
    padding: 0.48rem 1.25rem 0.62rem;
    border-radius: 3rem;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
    color: var(--pill-text, #5A6082);
    transition: color 0.3s ease-in-out;
    z-index: 2;
    white-space: nowrap;
    user-select: none;
  }

  .pill-radio-container input:checked + label {
    color: var(--pill-text-active, #00054B);
  }

  .pill-radio-container label:hover {
    color: var(--pill-text-hover, #4A74FB);
  }

  .pill-radio-container input:focus-visible + label {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }

  .pill-indicator {
    position: absolute;
    bottom: 5px;
    left: 5px;
    height: 4px;
    width: calc((100% - 10px) / var(--total-options));
    display: flex;
    justify-content: center;
    transform: translateX(calc(${(p) => p.$activeIndex} * 100%));
    transition: transform 0.3s ease-in-out;
    pointer-events: none;
    z-index: 1;
  }

  .pill-indicator span {
    width: 56%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(
      to right,
      var(--pill-ind-start, #0ED2DA),
      var(--pill-ind-mid, #4A74FB),
      var(--pill-ind-end, #6C18FF)
    );
    box-shadow: var(--pill-ind-glow, 0 1px 6px rgba(74, 116, 251, 0.35));
  }

  @media (max-width: 1024px) {
    .pill-radio-container {
      grid-template-columns: repeat(${(p) => p.$count}, minmax(94px, 1fr));
    }

    .pill-radio-container label {
      padding: 0.46rem 0.9rem 0.58rem;
      font-size: 13.5px;
    }
  }

  @media (max-width: 760px) {
    width: 100%;

    .pill-radio-container {
      width: 100%;
      grid-template-columns: repeat(${(p) => p.$count}, minmax(0, 1fr));
    }

    .pill-radio-container label {
      padding: 0.44rem 0.75rem 0.56rem;
      font-size: 13px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pill-indicator {
      transition: none;
    }

    .pill-radio-container label {
      transition-duration: 0.01ms;
    }
  }
`;

export default TopNavRadio;
