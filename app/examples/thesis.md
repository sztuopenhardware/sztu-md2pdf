---
title:
  - 微结构位移测量的
  - 重复性分析
title-en: Repeatability Analysis of Microstructure Displacement Measurement
author: 张三
author-en: Zhang San
student-id: "2022000001"
department: 机电与控制工程学院
department-en: College of Mechatronics and Control Engineering
major: 机械设计制造及其自动化
major-en: Mechanical Engineering
supervisor:
  - 李四
  - 教授
supervisor-en: Prof. Li Si
submit-date: 2026-05-20
---

# 摘要

【摘要】本示例用一组说明性数据展示微米单位的处理方法，不作为真实实验结论。

【关键词】 位移测量; 重复性; 微结构

# 测量方法

## 位移与读数

### 实验步骤

探针每次移动27.5um，记录周期为10ms。以下三个读数仅用于展示论文排版。

| 序号 | 位移（μm） |
|:----:|-----------:|
| 1 | 27.4 |
| 2 | 27.5 |
| 3 | 27.6 |

: 三次位移读数

平均值由以下公式计算：

$$
\bar{x}=\frac{x_1+x_2+x_3}{3}
$$

仪器命令 `STEP 27.5um` 和公式 $x=2$ 保留原样。

# 结果讨论

三次读数的均值为27.5μm。源文件中的数值不因格式修复发生改变。

# 致谢

感谢参与本示例复核的同学。

# Abstract

【Abstract】This example illustrates the formatting of displacement measurements.

【Key words】 displacement；repeatability;microstructure

# 附录 实验原始数据

## 原始读数说明

本附录用于验证深圳大学本科论文附录编号（如「附录 A」及「附录 A 原始读数说明」）的自动排版效果。
