import React from "react";
import styled, { css, keyframes } from "styled-components";
import sztuEmblemUrl from "../assets/sztu-emblem.svg";

const FACES = ["S", "Z", "T", "U"];

const spinCube = keyframes`
  0% {
    transform: rotateX(-28deg) rotateY(0deg);
  }
  100% {
    transform: rotateX(-28deg) rotateY(-360deg);
  }
`;

const BrandCubeIcon = ({ dark = false }) => {
  return (
    <StyledWrapper $dark={dark} aria-hidden="true">
      <div className="cube-loader">
        <div className="cube-top">
          <img src={sztuEmblemUrl} alt="" className="emblem-img" />
        </div>
        <div className="cube-wrapper">
          {FACES.map((letter, idx) => (
            <span key={letter} style={{ "--i": idx }} className="cube-span">
              {letter}
            </span>
          ))}
        </div>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  width: 52px;
  height: 52px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  perspective: 320px;
  flex-shrink: 0;
  user-select: none;

  .cube-loader {
    position: relative;
    width: 32px;
    height: 32px;
    transform-style: preserve-3d;
    transform: rotateX(-28deg);
    @media (prefers-reduced-motion: no-preference) {
      animation: ${spinCube} 4.5s linear infinite;
    }
  }

  .cube-wrapper {
    position: absolute;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
  }

  .cube-span {
    position: absolute;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotateY(calc(90deg * var(--i))) translateZ(16px);
    color: #ffffff;
    font: 800 17px/1 "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    text-shadow: 0 1px 3px rgba(0, 5, 75, 0.38);
    backface-visibility: hidden;

    ${({ $dark }) =>
      $dark
        ? css`
            background: linear-gradient(
              to bottom,
              hsl(330, 3.13%, 25.1%) 0%,
              hsl(177.27, 21.71%, 32.06%) 5.5%,
              hsl(176.67, 34.1%, 36.88%) 12.1%,
              hsl(176.61, 42.28%, 40.7%) 19.6%,
              hsl(176.63, 48.32%, 43.88%) 27.9%,
              hsl(176.66, 53.07%, 46.58%) 36.6%,
              hsl(176.7, 56.94%, 48.91%) 45.6%,
              hsl(176.74, 62.39%, 50.91%) 54.6%,
              hsl(176.77, 69.86%, 52.62%) 63.4%,
              hsl(176.8, 76.78%, 54.08%) 71.7%,
              hsl(176.83, 83.02%, 55.29%) 79.4%,
              hsl(176.85, 88.44%, 56.28%) 86.2%,
              hsl(176.86, 92.9%, 57.04%) 91.9%,
              hsl(176.88, 96.24%, 57.59%) 96.3%,
              hsl(176.88, 98.34%, 57.93%) 99%,
              hsl(176.89, 99.07%, 58.04%) 100%
            );
            border: 1px solid rgba(74, 240, 232, 0.35);
          `
        : css`
            background: linear-gradient(
              to bottom,
              hsl(200, 85%, 52%) 0%,
              hsl(218, 90%, 60%) 100%
            );
            border: 1px solid rgba(255, 255, 255, 0.3);
          `}
  }

  .cube-top {
    position: absolute;
    width: 32px;
    height: 32px;
    padding: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotateX(90deg) translateZ(16px);
    transform-style: preserve-3d;

    ${({ $dark }) =>
      $dark
        ? css`
            background: hsl(330, 3.13%, 25.1%);
            border: 1px solid rgba(74, 240, 232, 0.35);
          `
        : css`
            background: #ffffff;
            border: 1px solid rgba(28, 68, 156, 0.28);
          `}
  }

  .emblem-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    pointer-events: none;
    filter: ${({ $dark }) =>
      $dark ? "drop-shadow(0 0 2px rgba(255, 255, 255, 0.45))" : "none"};
  }

  .cube-top::before {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateZ(-36px);
    filter: blur(7px);
    pointer-events: none;

    ${({ $dark }) =>
      $dark
        ? css`
            background: hsl(176.61, 42.28%, 40.7%);
            box-shadow:
              0 0 8px #323232,
              0 0 14px hsl(176.61, 42.28%, 40.7%),
              0 0 20px #323232,
              0 0 26px hsl(176.61, 42.28%, 40.7%);
          `
        : css`
            background: hsl(200, 80%, 60%);
            box-shadow: 0 0 10px rgba(0, 5, 75, 0.24), 0 0 16px hsl(200, 80%, 60%);
          `}
  }
`;

export default BrandCubeIcon;
