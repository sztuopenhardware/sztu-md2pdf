import React from "react";
import styled from "styled-components";

const ProjectReportView = ({ onSwitchToThesis }) => {
  return (
    <Wrapper>
      <Intro>
        <div className="kicker">深圳技术大学　/　项目报告</div>
        <h1>项目报告工作台</h1>
        <p>面向深圳技术大学课程实验、综合实训与科研项目报告的在线排版工具正在建设中。</p>
      </Intro>

      <ComingCard>
        <div className="card-head">
          <h2>即将上线</h2>
          <span className="tag-soon">模板接入中</span>
        </div>
        <p className="lead">
          正式上线后，只需选择项目报告模板并导入文稿，无需安装任何软件即可直接导出标准 PDF，支持实时预览。
        </p>
        <ul>
          <li>计划支持：项目报告封面信息、多级章节、图表与公式自动编号及表格排版</li>
          <li>便捷体验：打开网页即可在线编辑与导出，无需配置复杂排版环境</li>
        </ul>
        <div className="actions">
          <button type="button" className="primary-pill" onClick={onSwitchToThesis}>
            切换至本科毕业论文工作台
          </button>
        </div>
      </ComingCard>

      <Footer>
        <span>深圳技术大学文档排版工作台 · 项目报告</span>
        <span>所见即所得 · 规范自动排版</span>
      </Footer>
    </Wrapper>
  );
};

const Wrapper = styled.div`
  width: min(1530px, 95%);
  margin: auto;
`;

const Intro = styled.section`
  padding: 28px 0 22px;

  .kicker {
    font: 600 13px/1.3 "Microsoft YaHei", "PingFang SC", sans-serif;
    letter-spacing: 0.06em;
    color: var(--primary);
  }

  h1 {
    font: 700 clamp(28px, 3vw, 38px) / 1.22 "Microsoft YaHei", "PingFang SC", sans-serif;
    margin: 6px 0 8px;
    color: var(--ink-navy);
  }

  p {
    margin: 0;
    color: var(--ink-body);
    font-size: 15px;
    line-height: 1.65;
  }
`;

const ComingCard = styled.section`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 24px;
  padding: 30px 28px;
  margin: 8px 0 32px;
  max-width: 780px;
  box-shadow: var(--shadow-soft, 0 4px 20px rgba(0, 5, 75, 0.04));

  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  h2 {
    margin: 0;
    font-size: 21px;
    color: var(--ink-navy);
  }

  .tag-soon {
    font-size: 12px;
    font-weight: 600;
    padding: 4px 11px;
    border-radius: 999px;
    background: var(--tag-soon-bg, #FFF5EB);
    color: var(--tag-soon-fg, #C45A1A);
    border: 1px solid var(--tag-soon-border, #FAD7B8);
  }

  .lead {
    color: var(--ink-body);
    font-size: 15px;
    line-height: 1.75;
    margin: 14px 0 12px;
  }

  ul {
    margin: 0 0 20px;
    padding-left: 18px;
    color: var(--ink-body);
    font-size: 14px;
    line-height: 1.85;
  }

  .actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .primary-pill {
    padding: 10px 22px;
    font-weight: 600;
    border-radius: 999px;
    color: #FFFFFF;
    background: var(--primary);
    border-color: var(--primary);
    box-shadow: 0 4px 12px rgba(74, 116, 251, 0.22);
  }

  .primary-pill:hover {
    background: var(--primary-hover);
    border-color: var(--primary-hover);
  }
`;

const Footer = styled.footer`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  background: var(--glass-bg, rgba(255, 255, 255, 0.84));
  backdrop-filter: blur(14px);
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.72));
  border-radius: 14px;
  padding: 12px 16px;
  margin: 16px 0 24px;
  color: var(--ink-body);
  font-size: 13px;
`;

export default ProjectReportView;
