---
title: "BLDC 无刷电机驱动"
description: "BLDC 无刷电机驱动项目详情页"
pubDate: "2024-11-23"
image: "/image/project/BLDC driver 24-11-23/cover.webp"
categories:
  - 项目
tags:
  - BLDC
  - 电机驱动
  - PCB
---


## 项目概览

为了解电机驱动原理设计的一款无刷电机驱动，带2*2路电流检测，适用相关foc算法。

## 原理图

![BLDC 驱动原理图](/image/project/BLDC%20driver%2024-11-23/sch.webp)

Q1：电流检测为什么用INA282？

A1：FOC算法需要使用每相电流来调控PWM进行电机的控制，而INA282专门的电流检测芯片相比于直接使用运放来检测的优势在于它能够接收比较大范围的共模电压。而常见的运放的+或者-输入只能容忍最大VCC的电压。但是INA282内部有一个开关电路（红框），原理有点类似ADC，电容采样电阻2端的电压，但是在那个差分运放输入端看起来就是低的电压。



Q2：

A2：

## PCB 设计

### PCB 顶层

![BLDC 驱动 PCB 顶层](/image/project/BLDC%20driver%2024-11-23/2D_PCB_top.webp)

### PCB 底层

![BLDC 驱动 PCB 底层](/image/project/BLDC%20driver%2024-11-23/2D_PCB_bottom.webp)

## 项目状态

当前页面已预置图片，后续可在这里继续补充电机参数、驱动效果和优化记录。
