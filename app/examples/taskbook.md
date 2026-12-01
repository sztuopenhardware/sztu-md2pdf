---
title: 基于TI C2000 的LLC电源设计与实现
year: 2027
department: 中德智能制造学院
major: 电子科学与技术
class: 电子2班
student-id: "202300102047"
author: 陈柏熹
supervisor: 陈宇龙
topic-nature: 毕业论文
topic-source: 师生共拟
research-other: ""
project-id: ""
---

# 基本内容与要求

本毕业设计以TI C2000系列微控制器为控制核心，基于LLC谐振变换器拓扑，开展数字控制电源的设计与实现工作。

该电源需实现输出电压闭环调节，完成谐振参数设计、功率电路与控制电路设计、控制程序开发及硬件样机制作，并通过仿真和实验验证系统性能。

**核心功能与设计指标：**

1. 额定直流输入电压为48V
2. 额定输出电压为24V，额定输出电流为4A，额定输出功率为96W
3. 在额定输入电压、额定输出功率条件下，电源转换效率不低于90%
4. 具有良好的稳态性能，在规定负载范围内保持输出电压稳定，控制输出电压偏差与纹波
5. 具有良好的动态响应性能，负载发生变化时，输出电压能够较快恢复稳定，并抑制电压超调与跌落
6. 具有过流保护功能，发生过流故障时能够及时触发保护，避免功率器件及负载损坏

**仿真设计：**

构建LLC谐振变换器及其控制系统的仿真模型，开展工作模态、稳态特性和动态特性分析；结合电压增益及软开关条件，确定变压器变比、谐振电感、励磁电感、谐振电容和开关频率范围等关键参数，验证输入电压和负载变化时的系统运行情况。

**硬件设计：**

完成LLC功率主电路、驱动电路、电压电流采样电路、辅助供电及保护电路设计；结合TI C2000控制器完成接口设计和控制程序开发，实现采样、闭环调节、软启动及故障处理功能；完成原理图绘制、PCB设计、器件采购、样机焊接与系统调试。

**软件联调：**

基于TI C2000完成控制程序与硬件电路的联合调试，检查PWM输出、死区设置、ADC采样及中断时序，验证驱动信号与采样数据的正确性；完成输出电压闭环控制调试，整定控制参数，验证软启动、负载变化时的控制响应及过流保护功能；排查程序运行与软硬件配合中的问题，优化控制逻辑，形成完整的程序说明与联调记录。

**工作内容：**

1. 查阅LLC谐振变换器及C2000数字电源控制相关文献，完成总体方案论证和主要参数计算；
2. 完成开题报告，明确选题意义、研究内容、技术路线、研究步骤及预期成果；
3. 完成电源仿真、硬件设计、控制程序开发与实物样机搭建，实现输出稳压及必要的保护功能；
4. 完成样机性能测试，整理实验数据与调试记录，结合测试结果优化设计；
5. 整理提交原理图、PCB文件、主要元器件清单、控制程序、仿真模型及测试报告等设计资料；
6. 撰写毕业设计论文，系统说明理论分析、参数设计、软硬件实现及实验结果，按照学校、学院及指导教师要求完成修改和归档。

# 进度安排

1. 2026年12月：收集并整理国内外相关文献，确定设计方案。
2. 2027年1月：完成电路仿真，开展仿真分析，确定参数。
3. 2027年2月：完成硬件电路及PCB设计，开展样机制作与初步调试。
4. 2027年3月：完成C2000控制程序开发与系统联调，开展性能测试，记录实验数据并分析结果，优化设计。
5. 2027年4月：完成毕业论文撰写，完成毕业论文初稿，并按要求完成查重。
6. 2027年5月：完成毕业论文，确定终稿，做好答辩准备。

# 需收集的资料和指导性参考文献

\[1\] YANG B. [Topology Investigation for Front End DC/DC Power Conversion for Distributed Power System](https://vtechworks.lib.vt.edu/server/api/core/bitstreams/7ed53e77-3221-443c-b946-af0beb9b2e72/content)\[D\]. Blacksburg: Virginia Polytechnic Institute and State University, 2003.

\[2\] HUANG H. [Designing an LLC Resonant Half-Bridge Power Converter](https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/188/slup263.pdf)\[R\]. Texas Instruments, 2010. SLUP263.

\[3\] YU S Y, CHEN R, VISWANATHAN A. [Survey of Resonant Converter Topologies](https://www.ti.com/seclit/ml/slup376/slup376.pdf)\[R\]. Texas Instruments, 2018. SLUP376.

\[4\] STMICROELECTRONICS. [An Introduction to LLC Resonant Half-Bridge Converter](https://www.st.com/resource/en/application_note/an2644-an-introduction-to-llc-resonant-halfbridge-converter-stmicroelectronics.pdf)\[R\]. 2008. AN2644.

\[5\] ABDEL-RAHMAN S. [Resonant LLC Converter: Operation and Design](https://www.infineon.com/assets/row/public/documents/24/42/infineon-design-example-resonant-llc-converter-operation-and-design-applicationnotes-en.pdf)\[R\]. Infineon Technologies, 2012. AN 2012-09.

\[6\] ON SEMICONDUCTOR. [Basic Principles of LLC Resonant Half Bridge Converter and DC/Dynamic Circuit Simulation Examples](https://www.onsemi.com/pub/collateral/and9408-d.pdf)\[R\]. 2016. AND9408/D.

\[7\] ZHANG Y, ZHENG K, XIE R, et al. [Design of an LLC Resonant Converter Experimental Platform](https://www.sciopen.com/article/10.16791/j.cnki.sjg.2026.03.006)\[J\]. Experimental Technology and Management, 2026, 43(3): 43-51.

\[8\] TEXAS INSTRUMENTS. [Two Phase Interleaved LLC Resonant Converter Reference Design Using C2000 MCUs](https://www.ti.com/tool/TIDM-1001)\[EB/OL\]. \[2026-11-21\].

\[9\] TEXAS INSTRUMENTS. [DigitalPower Software Development Kit for C2000 MCUs](https://www.ti.com/tool/C2000WARE-DIGITALPOWER-SDK)\[EB/OL\]. \[2026-11-21\].

\[10\] TEXAS INSTRUMENTS. [C2000 Software Guide](https://software-dl.ti.com/C2000/docs/software_guide/index.html)\[EB/OL\]. \[2026-11-21\].
