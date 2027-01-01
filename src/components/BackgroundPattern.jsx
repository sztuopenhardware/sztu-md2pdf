import React from "react";
import styled, { css, keyframes } from "styled-components";

const moveStripes = keyframes`
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(40px, 40px, 0);
  }
`;

const BackgroundPattern = ({ dark = false }) => {
  return (
    <PatternLayer aria-hidden="true">
      <PatternSurface $dark={dark} />
    </PatternLayer>
  );
};

const PatternLayer = styled.div`
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
`;

const PatternSurface = styled.div`
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;

  ${({ $dark }) =>
    $dark
      ? css`
          background: #121212;

          &::before {
            content: "";
            position: absolute;
            inset: -40px;
            background: linear-gradient(
              135deg,
              #121212 25%,
              #1a1a1a 25%,
              #1a1a1a 50%,
              #121212 50%,
              #121212 75%,
              #1a1a1a 75%,
              #1a1a1a
            );
            background-size: 40px 40px;
            pointer-events: none;
            @media (prefers-reduced-motion: no-preference) {
              animation: ${moveStripes} 4s linear infinite;
            }
          }
        `
      : css`
          background: linear-gradient(
              to bottom,
              #fff 0%,
              #fff 40%,
              rgba(255, 255, 255, 0) 100%
            ),
            linear-gradient(to right, #0ed2da, #5f29c7);

          &::before {
            content: "";
            position: absolute;
            inset: 0;
            background-image: linear-gradient(90deg, #ccc 1px, transparent 1px);
            background-size: 50px 100%;
            pointer-events: none;
            mask-image: linear-gradient(
              to bottom,
              rgba(0, 0, 0, 1) 0%,
              rgba(0, 0, 0, 0) 70%
            );
            -webkit-mask-image: linear-gradient(
              to bottom,
              rgba(0, 0, 0, 1) 0%,
              rgba(0, 0, 0, 0) 70%
            );
          }
        `}
`;

export default BackgroundPattern;
