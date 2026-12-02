---
doc-type: proposal
title: 基于TI C2000的LLC电源设计与实现
author: 陈柏熹
student-id: "202300102047"
major: 电子科学与技术
department: 中德智能制造学院
supervisor: 陈宇龙
---

# 本选题的意义及国内外发展状况

## 1. 选题背景与意义

本课题面向48V直流输入、24V/4A输出的电源设计需求，研究基于TI C2000的LLC谐振变换器，额定输出功率为96W。设计需兼顾转换效率、输出稳定性、负载变化响应及过流保护。课题拟通过理论分析、参数计算、电路仿真、硬件制作和软件联调，完成既定电源设计任务。

LLC变换器由谐振电感、励磁电感和谐振电容构成谐振网络，其增益与开关频率和负载有关。合理设计工作区域和死区，有助于实现原边开关管零电压开通，但软开关成立仍取决于换流电流、器件寄生参数及实际工况^\[1-3\]^。因此，本课题需要结合工作波形检验参数设计，不能仅依据谐振频率判断系统性能。

采用数字控制能够将采样、稳压调节、启动和故障管理纳入统一程序。本课题拟利用C2000的ePWM、ADC及相关控制资源，实现输出电压闭环调节和过流保护。通过软硬件联合调试，完成采样、驱动与闭环控制功能的配合，实现LLC电源的稳定运行。

## 2. 国内外相关研究与发展状况

在国外及国际公开研究中，LLC变换器的分析与设计方法已形成较丰富的资料。Yang对分布式供电系统前端DC/DC变换进行了拓扑研究，为理解LLC结构及其设计问题提供了基础^\[1\]^。Huang给出了基于基波近似的半桥LLC设计过程^\[2\]^；ST和Infineon的应用资料进一步介绍了工作模态、增益特性及参数设计实例^\[3-4\]^。ON Semiconductor通过电路仿真说明典型波形和动态特性^\[5\]^，Yu等则从谐振拓扑比较出发讨论分析方法、控制难点和软开关条件^\[6\]^。这些资料适合用于初步选型和计算，但具体结果仍需结合器件及工作范围验证。

国内研究也在参数优化和实验平台方面持续展开。Yin与Luo建立调频控制下的时域分析模型，提出分步骤、多目标参数优化方法，在增益与零电压开关约束下考虑电容电压、工作频率范围和电流应力^\[7\]^。张艺明等介绍了LLC变换器的结构、增益、工作模态与参数设计，并通过实验平台验证稳态和动态性能^\[8\]^。相关研究表明，参数设计应同时考虑多个性能约束，仿真结论也需要与样机测量相互印证。

在数字控制实现方面，TI的C2000两相交错LLC参考设计提供了硬件结构、采样与控制程序组织及分阶段调试实例^\[9\]^。本课题借鉴其控制实现方法，结合单相半桥LLC及96W输出目标重新开展设计。控制器资料和DigitalPower SDK可为外设配置、控制运算及软件开发提供依据^\[10-12\]^，但参考工程的电路参数和控制参数不能直接替代本课题的计算与验证。

## 3. 本课题的研究切入点

本课题以工程设计与实现为重点，将LLC谐振参数设计、功率电路设计与C2000控制程序开发相结合。通过电路仿真、硬件制作和软件联调，实现48V输入、24V/4A输出、额定工况效率不低于90%的设计目标，具备良好的稳态与动态性能及过流保护功能。

# 研究内容

## 1. 设计目标与总体方案

设计额定直流输入48V、输出24V/4A的LLC电源，额定输出功率96W，在额定输入和额定输出条件下转换效率不低于90%，具有良好的稳态与动态性能及过流保护功能。主电路拟采用半桥LLC、中心抽头全波整流结构，以TMS320F280039C为控制核心，通过调节开关频率实现输出电压闭环控制。根据器件特性和仿真结果确定工作频率范围、死区及保护阈值。

## 2. LLC原理分析与参数设计

分析LLC变换器的工作模态、增益特性和软开关条件，采用基波近似完成谐振电感、励磁电感、谐振电容及变压器变比的初步计算，结合仿真结果确定主要电路参数，并据此完成器件选型。

## 3. 电路仿真与硬件实现

建立LLC主电路及控制系统仿真模型，分析典型负载下的输出、谐振波形和启动过程，考察负载变化响应。完成主电路、驱动、采样、辅助供电和保护接口设计，绘制原理图及PCB，开展器件采购、磁件参数核对、样机焊接与初步检查。

## 4. C2000控制程序与软件联调

在CCS环境中开发控制程序，完成PWM输出、死区设置、ADC采样及中断配置，实现输出电压闭环调节、软启动和过流保护。检查驱动信号与采样数据的正确性，完成闭环控制参数整定和软硬件联合调试，记录调试过程及结果。

## 5. 调试结果与成果整理

结合已确定的设计指标检查样机运行情况，整理仿真结果、调试数据与记录，针对调试中发现的问题完善设计。最终提交硬件样机、原理图与PCB文件、控制程序、仿真模型及相关设计资料，完成毕业论文撰写。

# 研究方法、手段及步骤

## 一、研究方法

采用理论分析、仿真设计、硬件实现与软件联调相结合的研究方法。首先通过理论分析明确LLC谐振变换器的工作原理、增益特性及软开关条件，完成主要参数计算；其次利用仿真分析确定电路参数，完成硬件电路设计与样机制作；最后基于TI C2000开发控制程序，通过软硬件联调实现输出电压闭环调节、软启动及过流保护功能。

## 二、研究手段

硬件：TI C2000控制器、LLC功率电路、驱动电路、电压电流采样电路及过流保护电路。

软件：PLECS仿真软件、CCS开发环境及嘉立创EDA。

## 三、实施步骤

1. 收集并整理LLC谐振变换器及C2000数字电源控制相关文献，明确设计要求，确定总体方案。
2. 分析LLC变换器的工作原理和增益特性，计算谐振电感、励磁电感、谐振电容及变压器变比等主要参数。
3. 建立LLC电源仿真模型，开展稳态与动态仿真分析，根据仿真结果确定主要电路参数。
4. 完成功率主电路、驱动、采样、辅助供电及保护电路设计，绘制原理图和PCB，完成器件采购、样机焊接与初步调试。
5. 开发C2000控制程序，完成PWM输出、死区设置、ADC采样及中断配置，实现输出电压闭环调节、软启动和过流保护功能。
6. 完成软硬件联合调试，检查驱动信号与采样数据，整定闭环控制参数，结合既定设计指标验证运行情况，记录调试结果并完善设计。
7. 整理原理图、PCB文件、控制程序、仿真结果及联调记录，完成毕业论文撰写。

# 参考文献

\[1\] YANG B. Topology Investigation for Front End DC/DC Power Conversion for Distributed Power System\[D\]. Blacksburg: Virginia Polytechnic Institute and State University, 2003.

\[2\] HUANG H. Designing an LLC Resonant Half-Bridge Power Converter\[R\]. Texas Instruments, 2010. SLUP263.

\[3\] STMICROELECTRONICS. An Introduction to LLC Resonant Half-Bridge Converter\[R\]. 2008. AN2644.

\[4\] ABDEL-RAHMAN S. Resonant LLC Converter: Operation and Design\[R\]. Infineon Technologies, 2012. AN 2012-09.

\[5\] ON SEMICONDUCTOR. Basic Principles of LLC Resonant Half Bridge Converter and DC/Dynamic Circuit Simulation Examples\[R\]. 2016. AND9408/D.

\[6\] YU S Y, CHEN R, VISWANATHAN A. Survey of Resonant Converter Topologies\[R\]. Texas Instruments, 2018. SLUP376.

\[7\] YIN M, LUO Q. Stepwise Multi-Objective Parameter Optimization Design of LLC Resonant DC-DC Converter\[J\]. Energies, 2024, 17(8): 1919.

\[8\] 张艺明, 郑凯文, 谢荣焕, 等. LLC谐振变换器实验平台设计\[J\]. 实验技术与管理, 2026, 43(3): 43-51.

\[9\] TEXAS INSTRUMENTS. Two-Phase Interleaved LLC Resonant Converter Design With C2000 Microcontrollers\[R\]. 2020. TIDUCT9A.

\[10\] TEXAS INSTRUMENTS. TMS320F28003x Real-Time Microcontrollers: Data Sheet\[EB/OL\]. \[2026-11-21\]. [https://www.ti.com/lit/gpn/TMS320F280039C](https://www.ti.com/lit/gpn/TMS320F280039C).

\[11\] TEXAS INSTRUMENTS. TMS320F28003x Real-Time Microcontrollers Technical Reference Manual\[EB/OL\]. \[2026-11-21\]. [https://www.ti.com/lit/pdf/SPRUIW9](https://www.ti.com/lit/pdf/SPRUIW9).

\[12\] TEXAS INSTRUMENTS. DigitalPower Software Development Kit for C2000 MCUs\[CP/OL\]. \[2026-11-21\]. [https://www.ti.com/tool/C2000WARE-DIGITALPOWER-SDK](https://www.ti.com/tool/C2000WARE-DIGITALPOWER-SDK).
