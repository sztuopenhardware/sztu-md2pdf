import React, { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import TopNavRadio from "./components/TopNavRadio.jsx";
import ThesisWorkbench from "./components/ThesisWorkbench.jsx";
import BackgroundPattern from "./components/BackgroundPattern.jsx";
import ThemeSwitch from "./components/ThemeSwitch.jsx";
import BrandCubeIcon from "./components/BrandCubeIcon.jsx";
import CliGuideModal from "./components/CliGuideModal.jsx";
import { POSTER_DOC_ORDER, REPORT_DOC_ORDER, TEACHING_DOC_ORDER } from "./lib/docConfig.js";

const NAV_ITEMS = [
  { id: "thesis", label: "本科毕业论文" },
  { id: "report", label: "项目报告" },
  { id: "poster", label: "海报" },
  { id: "teaching", label: "教学文档" },
];

const THEME_STORAGE_KEY = "sztu-theme-mode";

function readThemeOverride() {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === "dark" || val === "light" ? val : null;
  } catch {
    return null;
  }
}

const App = () => {
  const [activeModule, setActiveModule] = useState("thesis");
  const [cliModalOpen, setCliModalOpen] = useState(false);
  const [themeOverride, setThemeOverride] = useState(readThemeOverride);
  const [systemDark, setSystemDark] = useState(() => {
    try {
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    } catch {
      return false;
    }
  });

  const darkMode = themeOverride ? themeOverride === "dark" : systemDark;

  useEffect(() => {
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mql) return undefined;
    const handleMediaChange = (event) => setSystemDark(event.matches);
    mql.addEventListener("change", handleMediaChange);
    return () => mql.removeEventListener("change", handleMediaChange);
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        setThemeOverride(readThemeOverride());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = themeOverride || "light dark";
    }
  }, [darkMode, themeOverride]);

  useEffect(() => {
    const activeNav = NAV_ITEMS.find((item) => item.id === activeModule);
    document.title = activeNav
      ? `${activeNav.label} · 文档工作台 · 深圳技术大学`
      : "文档工作台 · 深圳技术大学";
  }, [activeModule]);

  const handleThemeChange = useCallback(
    (nextDark) => {
      if (nextDark === systemDark) {
        setThemeOverride(null);
        try {
          localStorage.removeItem(THEME_STORAGE_KEY);
        } catch {}
        return;
      }
      const nextValue = nextDark ? "dark" : "light";
      setThemeOverride(nextValue);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextValue);
      } catch {}
    },
    [systemDark]
  );

  return (
    <>
      <BackgroundPattern dark={darkMode} />
      <AppLayer>
        <a href="#main-content" className="skip-link visually-hidden">
          跳至主要内容
        </a>
        <StickyHeader>
          <div className="header-inner">
            <div className="brand">
              <BrandCubeIcon dark={darkMode} />
              <strong>文档工作台</strong>
              <span className="en">深圳技术大学</span>
            </div>

            <nav className="nav-center" aria-label="文档模块">
              <TopNavRadio
                items={NAV_ITEMS}
                value={activeModule}
                onChange={setActiveModule}
                name="sztu-module-nav"
                legend="文档工具切换"
              />
            </nav>

            <div className="header-right">
              <CliGuideBtn
                type="button"
                $dark={darkMode}
                onClick={() => setCliModalOpen(true)}
                title="网页适合在线试用；批量与 AI 助手推荐使用本地 CLI"
              >
                本地 CLI / AI
              </CliGuideBtn>
              <ThemeSwitch checked={darkMode} onChange={handleThemeChange} />
            </div>
          </div>
        </StickyHeader>

        <main id="main-content" tabIndex={-1}>
          {activeModule === "thesis" ? (
            <ThesisWorkbench key="thesis" darkMode={darkMode} />
          ) : activeModule === "report" ? (
            <ThesisWorkbench
              key="report"
              darkMode={darkMode}
              docOrder={REPORT_DOC_ORDER}
              defaultDocType="practice_report"
              storageKey="project-report-sztu-pages-v1"
              legacyKeys={[]}
              headingTitle="项目报告编辑室"
            />
          ) : activeModule === "poster" ? (
            <ThesisWorkbench
              key="poster"
              darkMode={darkMode}
              docOrder={POSTER_DOC_ORDER}
              defaultDocType="lecture_poster"
              storageKey="poster-sztu-pages-v1"
              legacyKeys={[]}
              headingTitle="海报编辑室"
            />
          ) : (
            <ThesisWorkbench
              key="teaching"
              darkMode={darkMode}
              docOrder={TEACHING_DOC_ORDER}
              defaultDocType="course_syllabus"
              storageKey="teaching-doc-sztu-pages-v1"
              legacyKeys={[]}
              headingTitle="教学文档编辑室"
            />
          )}
        </main>
      </AppLayer>
      <CliGuideModal
        open={cliModalOpen}
        dark={darkMode}
        onClose={() => setCliModalOpen(false)}
      />
    </>
  );
};

const AppLayer = styled.div`
  position: relative;
  z-index: 1;
  min-height: 100vh;
  min-height: 100dvh;

  main:focus {
    outline: none;
  }
`;

const StickyHeader = styled.header`
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--header-bg, rgba(255, 255, 255, 0.86));
  backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid var(--header-border, #EBECF0);
  transition: background 0.25s ease, border-color 0.25s ease;

  .header-inner {
    width: min(1530px, 95%);
    margin: auto;
    min-height: 68px;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 14px;
    padding: 6px 0;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .brand strong {
    font-size: 17px;
    letter-spacing: 0.06em;
    color: var(--ink-navy);
    white-space: nowrap;
  }

  .en {
    font: 600 12px/1.3 "Microsoft YaHei", "PingFang SC", sans-serif;
    letter-spacing: 0.08em;
    color: var(--muted);
    white-space: nowrap;
  }

  .nav-center {
    display: flex;
    justify-content: center;
  }

  .header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }

  @media (max-width: 960px) {
    .en {
      display: none;
    }
  }

  @media (max-width: 760px) {
    .header-inner {
      grid-template-columns: 1fr auto;
      grid-template-areas:
        "brand right"
        "nav nav";
      gap: 10px;
      padding: 10px 0;
    }

    .brand {
      grid-area: brand;
    }

    .header-right {
      grid-area: right;
    }

    .nav-center {
      grid-area: nav;
    }
  }
`;

const CliGuideBtn = styled.button`
  height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  font: 600 12px/1 "Microsoft YaHei", "PingFang SC", sans-serif;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  color: ${({ $dark }) => ($dark ? "#b7c5ff" : "#3660ea")};
  border: 1px solid ${({ $dark }) => ($dark ? "rgba(138, 164, 252, 0.3)" : "#cdd9fc")};
  background: ${({ $dark }) => ($dark ? "rgba(110, 143, 251, 0.1)" : "#f3f6ff")};

  &:hover {
    background: ${({ $dark }) => ($dark ? "rgba(110, 143, 251, 0.2)" : "#e7eeff")};
    border-color: ${({ $dark }) => ($dark ? "rgba(138, 164, 252, 0.55)" : "#8aa7fa")};
  }
`;

export default App;
