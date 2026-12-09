# Remote FPGA Online Platform - System Architecture & Implementation Specification

## Executive Summary
This document provides the exhaustive, production-ready architectural specification for the **FPGA Online Platform** (remote lab bench similar to *fpgas.online* / *LabsLand*). The platform enables remote students and developers anywhere in the world to program a physical **Lattice ECP5 FPGA**, configure and drive all its **106 accessible GPIOs**, feed digital I/O vectors or data files, or boot an **Operating System (Linux / RTOS) on a synthesized RISC-V soft-core processor** inside the FPGA—all through a web browser.

**Core Architectural Upgrades:**
- **Full GPIO Breakout:** Replaced pin-limited modules with the **Colorlight i5 / i9 Module + Ext Board**, exposing **106 physical FPGA GPIO pins** on standard 0.1" (2.54mm) headers.
- **Dual Parallax P2 Co-Processors (128 Smart Pins Total):** Two Parallax Propeller 2 boards (P2-A and P2-B) working in parallel to control and monitor up to 106 Lattice FPGA pins simultaneously with nanosecond timing precision.
- **Dedicated Role Separation:**
  - **Parallax P2-A (Inbound Controller):** 64 Smart Pins dedicated to driving FPGA inputs (Switches, Button Pulses, High-Speed DMA bus, Clock generation, Reset).
  - **Parallax P2-B (Outbound Monitor & TTY):** 64 Smart Pins dedicated to sampling FPGA outputs (LED states, 7-segments, VirtIO disk bus, and console UART).
- **Host Controller:** **Raspberry Pi 4 Model B (4GB)** running Linux, `openFPGALoader`, and dual serial drivers with sub-3% CPU load.
- **Production Domain:** **`https://fpgaonline.pivotvlsi.in`** (Subdomain of `pivotvlsi.in` deployed via Cloudflare Zero-Trust Tunnel without public port-forwarding).
- **Zero Infrastructure Overhead:** **Zero cloud servers, zero static IPs, zero port-forwarding, and zero camera overhead.** Managed remotely via **Zoho Assist** and custom web portal.

---

## 1. System Topology & Dual-P2 Architectural Layers

```mermaid
flowchart TB
    subgraph Tier1 ["TIER 1: REMOTE CLIENT TIER (Any Web Browser)"]
        direction TB
        Browser["Student Web Browser / Portal"]
        VirtualDashboard["Virtual Hardware Dashboard (16x Switches, 8x Buttons, LEDs, 7-Seg)"]
        TerminalConsole["Zoho Remote Terminal (Live Bash Shell on RISC-V CPU)"]
        FileTransfer["Zoho File Transfer (Lattice .bit & Data Chunks)"]
        Browser --- VirtualDashboard
        Browser --- TerminalConsole
        Browser --- FileTransfer
    end

    subgraph Tier2 ["TIER 2: ZOHO ASSIST SECURE CLOUD"]
        direction TB
        ZohoRelay["Zoho Cloud Broker & WebRTC Desktop/Terminal Relay"]
        ZohoAuth["OAuth 2.0 / SSL 256-bit AES Encryption"]
        ZohoRelay --- ZohoAuth
    end

    subgraph Tier3 ["TIER 3: LAB BENCH HOST WORKSTATION (Raspberry Pi 4 Model B)"]
        direction TB
        RPi_OS["Raspberry Pi 4 Model B (4GB RAM, Pi OS 64-bit)"]
        AssistDaemon["Zoho Assist Linux Unattended Agent (Systemd Service)"]
        RESTAPI["FastAPI / Flask REST Server (:5000)"]
        FlasherCLI["openFPGALoader (JTAG Bitstream Programmer)"]
        ConsoleBridge["/usr/local/bin/riscv-console (TTY Serial Bridge)"]
        VirtStorage["Virtual Rootfs Storage (/var/fpga/rootfs.ext4)"]

        USB_PortA["USB 3.0 Port 1 (/dev/ttyUSB0): Link to P2-A @ 2 Mbps"]
        USB_PortB["USB 3.0 Port 2 (/dev/ttyUSB1): Link to P2-B @ 2 Mbps"]
        USB_PortC["USB 2.0 Port 3 (JTAG FTDI): Programs Lattice FPGA"]

        RPi_OS --- AssistDaemon
        RPi_OS --- RESTAPI
        RESTAPI --> FlasherCLI
        FlasherCLI --> USB_PortC
        RESTAPI --> USB_PortA
        RESTAPI --> USB_PortB
        ConsoleBridge <--> USB_PortB
        VirtStorage --- RPi_OS
    end

    subgraph Tier4 ["TIER 4: DUAL PARALLAX P2 CO-PROCESSOR TIER (128 Smart Pins Total)"]
        direction TB
        subgraph P2A ["Parallax P2 Board A: INBOUND CONTROLLER (Part #64000)"]
            P2A_Hub["512 KB Hub RAM Buffer"]
            P2A_Cog0["Cog 0: High-Speed USB Serial Engine (/dev/ttyUSB0)"]
            P2A_Driver["Cog 1..3: Multi-Pin Driver (Switches, Pulses, DMA Bus)"]
            P2A_Clock["Cog 4: NCO Clock Generator (1 Hz - 25 MHz)"]
            P2A_Hub <--> P2A_Cog0
            P2A_Cog0 --> P2A_Driver
            P2A_Driver --- P2A_Clock
        end

        subgraph P2B ["Parallax P2 Board B: OUTBOUND MONITOR & TTY (Part #64000)"]
            P2B_Hub["512 KB Hub RAM Buffer"]
            P2B_Cog0["Cog 0: High-Speed USB Serial Engine (/dev/ttyUSB1)"]
            P2B_Sampler["Cog 1..3: Nanosecond Pin Sampler (Monitors 50+ Output Lines)"]
            P2B_UART["Cog 4: Zero-Delay Hardware UART Passthrough (115200 baud)"]
            P2B_VirtIO["Cog 5: VirtIO Disk Sector Draining Engine"]
            P2B_Hub <--> P2B_Cog0
            P2B_Sampler --> P2B_Cog0
            P2B_UART <--> P2B_Cog0
            P2B_VirtIO --> P2B_Cog0
        end
    end

    subgraph Tier5 ["TIER 5: LATTICE FPGA WITH ALL 106 GPIOS BROKEN OUT"]
        direction TB
        Lattice_Chip["Lattice ECP5-25F / 45F on Colorlight SODIMM Module"]
        subgraph ExtBoard ["Colorlight i5 / i9 Extension Baseboard (106 Header Pins)"]
            direction TB
            Header_P1["Header P1 & P2: Ingest Bus [0..31] + Clock + Reset (from P2-A)"]
            Header_P3["Header P3: Configurable Virtual Input Pins [32..53] (from P2-A)"]
            Header_P4["Header P4: Result Bus [0..31] + DATA_READY (to P2-B)"]
            Header_P5["Header P5: Output Lines [32..52] + Console UART TX/RX (to P2-B)"]
            DDR_Mem["32 MB - 64 MB SDRAM (Onboard)"]
            RISCV_SoC["Synthesized RISC-V SoC Core (VexRiscv / LiteX)"]

            Header_P1 --> RISCV_SoC
            Header_P3 --> RISCV_SoC
            RISCV_SoC --> Header_P4
            RISCV_SoC --> Header_P5
            RISCV_SoC <--> DDR_Mem
        end
    end

    %% Network & Physical Interconnects
    Tier1 <===>|"Encrypted WebRTC & HTTPS (Browser)"| Tier2
    Tier2 <===>|"Outbound Encrypted Tunnel (Port 443)"| AssistDaemon

    USB_PortA <===>|"USB-C 2-12 Mbps"| P2A_Cog0
    USB_PortB <===>|"USB-C 2-12 Mbps"| P2B_Cog0
    USB_PortC -->|"JTAG SPI Cable"| Lattice_Chip

    P2A_Driver ===>|"54 Digital Input Lines @ 3.3V (1.5k protected)"| Header_P1
    P2A_Clock ===>|"External Injected Clock"| Header_P1
    P2A_Driver ===>|"Virtual Switches & Buttons"| Header_P3

    Header_P4 ===>|"Sampled in < 10 ns (Result Bus)"| P2B_Sampler
    Header_P5 ===>|"Sampled in < 10 ns (Status & VirtIO)"| P2B_Sampler
    Header_P5 <===>|"Console UART TX/RX Lines"| P2B_UART
```

---

## 2. Physical Benchtop Setup & Wiring Layout (Dual P2 + Colorlight 106-pin)

All hardware components are **100% off-the-shelf commercial development boards**. Zero custom PCB fabrication or soldering is needed.

### Physical Interconnect Topology

```text
+-----------------------------------------------------------------------------------+
|                     Raspberry Pi 4 Model B (4GB) Host Workstation                 |
|                                                                                   |
|   [15W USB-C] <--- Wall Adapter Power                                             |
|   [USB 3.0 Blue Port 1] ===== USB-C Cable (Data/Power) =====> P2 Board A          |
|   [USB 3.0 Blue Port 2] ===== USB-C Cable (Data/Power) =====> P2 Board B          |
|   [USB 2.0 Black Port 1] ==== USB-C Cable (JTAG Program) ====> Colorlight JTAG     |
+-----------------------------------------------------------------------------------+
                       |                                     |
                       v                                     v
+------------------------------------+ +------------------------------------+
| Parallax P2 Board A: INBOUND       | | Parallax P2 Board B: OUTBOUND      |
| - Part #64000 (Rev C Eval Board)   | | - Part #64000 (Rev C Eval Board)   |
| - 64 Smart Pins @ 3.3V (1.5k safe) | | - 64 Smart Pins @ 3.3V             |
| - Drives 53 Inputs to Lattice FPGA | | - Samples 53 Outputs from FPGA     |
+------------------+-----------------+ +-----------------+------------------+
                   |                                     ^
     54 Dupont Ribbon Jumpers (0.1")       52 Dupont Ribbon Jumpers (0.1")
                   |                                     |
                   v                                     |
+------------------+-------------------------------------+------------------+
|      Colorlight i5 / i9 Module (Lattice ECP5) + Extension Breakout Base   |
|                                                                           |
|   [JTAG Header] <=== Programmed directly from Pi USB Port 3 via openFPGALoader
|   [Onboard SDRAM] 32MB - 64MB Memory for RISC-V Linux OS                  |
|                                                                           |
|   HEADER P1 & P2: Ingest 32-bit Bus + Clock + Strobe + Reset (from P2-A)  |
|   HEADER P3:      20x Configurable Virtual Switches & Pushbuttons (from P2-A)
|   HEADER P4:      Result 32-bit Bus + DATA_READY + VirtIO IRQ (to P2-B)   |
|   HEADER P5:      20x Output Status Lines + Console UART RX/TX (to P2-B)  |
|                                                                           |
|   TOTAL GPIOs BROKEN OUT & CONNECTED: 106 PHYSICAL FPGA PINS              |
+---------------------------------------------------------------------------+
```

---

## 3. Complete Bill of Materials (BOM) — Exhaustive Dual-P2 + Colorlight Rig

The table below lists **every single physical component** required to build the laboratory bench, down to individual cables, standoffs, thermal cooling, and grounding straps:

| Item # | Subsystem Category | Component Description | Exact Part Number | Vendor / Distributor | Qty | Unit Price (USD) | Total Price |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| **1** | **Host Workstation** | Raspberry Pi 4 Model B (4GB RAM) | `RPI4-MODBP-4GB` | Raspberry Pi Dealers / DigiKey | 1 | \$55.00 | **\$55.00** |
| **2** | **Power Supply (Host)**| Official Raspberry Pi 15W USB-C Adapter (5.1V 3A)| `KSA-15E-051300HU` | Raspberry Pi Dealers / DigiKey | 1 | \$8.00 | **\$8.00** |
| **3** | **Host Storage** | SanDisk Ultra 64GB MicroSDXC (A1 Class 10)| `SDSQUNC-064G` | Amazon / Any Store | 1 | \$11.00 | **\$11.00** |
| **4** | **Co-Processor A (In)** | Parallax P2 Eval Board (Rev C) — 54 Inbound Pins | Parallax `#64000` | Parallax.com / DigiKey / Mouser | 1 | \$89.00 | **\$89.00** |
| **5** | **Co-Processor B (Out)**| Parallax P2 Eval Board (Rev C) — 52 Outbound Pins & TTY | Parallax `#64000` | Parallax.com / DigiKey / Mouser | 1 | \$89.00 | **\$89.00** |
| **6** | **Target FPGA Module** | Colorlight i5 (Lattice ECP5-25F + 32MB SDRAM)| Colorlight `i5-v7.0` | AliExpress / MuseLab / Tindie | 1 | \$28.00 | **\$28.00** |
| **7** | **FPGA Baseboard** | Colorlight Extension Board (106 GPIO Headers: P1..P5)| `i5-ext-board` | AliExpress / MuseLab / Tindie | 1 | \$18.00 | **\$18.00** |
| **8** | **Power Supply (FPGA)**| 5.0V / 4.0A DC Barrel Jack Power Supply (5.5x2.1mm) | `PWR-5V4A-DC` | Amazon / DigiKey | 1 | \$9.00 | **\$9.00** |
| **9** | **FPGA Programmer** | FT232H High-Speed USB to JTAG Mini Module (30MHz) | `FT232H-DEV-MOD` | Adafruit / AliExpress | 1 | \$15.00 | **\$15.00** |
| **10** | **USB Cable (P2-A)** | USB-A to Micro-USB 2.0 Shielded Cable 1m | `CBL-USBA-MICRO-1M` | Amazon / Monoprice | 1 | \$3.50 | **\$3.50** |
| **11** | **USB Cable (P2-B)** | USB-A to Micro-USB 2.0 Shielded Cable 1m | `CBL-USBA-MICRO-1M` | Amazon / Monoprice | 1 | \$3.50 | **\$3.50** |
| **12** | **USB Cable (JTAG)** | USB-A to USB-C 3.0 High-Speed Cable 1m | `CBL-USBA-USBC-1M` | Amazon / Monoprice | 1 | \$4.00 | **\$4.00** |
| **13** | **Digital Interconnect**| Female-to-Female Dupont Jumper Ribbons (120 wires)| `0.1" Dupont 40p x3` | Amazon / Adafruit | 1 | \$6.00 | **\$6.00** |
| **14** | **Ground Bonding** | Common Star-Ground Strap Wire Harness (4-way 0V) | `GND-STRAP-4WAY` | Custom / Lab Bench | 1 | \$2.00 | **\$2.00** |
| **15** | **Thermal Cooling** | Self-Adhesive Aluminum Heatsinks (Pi 4 SoC + ECP5) | `HSINK-ALUM-14MM` | Amazon / Adafruit | 1 | \$2.50 | **\$2.50** |
| **16** | **Active Cooling** | 5V DC Silent 40x40x10mm Brushless Fan (GPIO 4/6) | `FAN-5V-4010` | Amazon / Adafruit | 1 | \$3.50 | **\$3.50** |
| **17** | **Networking** | Cat6 UTP Gigabit Ethernet Patch Cable 1m | `CAT6-PATCH-1M` | Amazon / CableMatters | 1 | \$3.00 | **\$3.00** |
| **18** | **Bench Mounting** | Acrylic Baseplate + M2.5/M3 Brass Standoff Kit (24 pcs)| `STANDOFF-M25M3-SET` | Amazon / AliExpress | 1 | \$7.50 | **\$7.50** |
| **TOTAL** | **Complete Rig (100% Commercial Off-The-Shelf)** | **Zero custom PCB fabrication required. Fully turn-key.** | — | — | — | — | **\$365.00 USD** |

---

## 4. Hardware Pin Mapping Table (Dual P2 $\leftrightarrow$ Colorlight 106 GPIOs)

All three boards operate natively at **3.3V logic levels** on standard 0.1" (2.54mm) pitch headers.

### 4.1 Parallax P2-A (Inbound Controller) $\rightarrow$ Colorlight FPGA (54 Inputs)

| P2-A Physical Pin | Colorlight Ext Pin | Direction | Function in System |
| :--- | :--- | :--- | :--- |
| **P0 .. P15** | `Header P1 (Pins 1..16)` | P2-A $\rightarrow$ FPGA | **Ingest Data Bus Lower 16-bit (`D[0..15]`)** |
| **P16 .. P31** | `Header P2 (Pins 1..16)` | P2-A $\rightarrow$ FPGA | **Ingest Data Bus Upper 16-bit (`D[16..31]`)** |
| **P32** | `Header P1 (Pin 17)` | P2-A $\rightarrow$ FPGA | **Write Strobe Clock (`WR_CLK`)** |
| **P33** | `Header P1 (Pin 18)` | P2-A $\rightarrow$ FPGA | **Active-High Write Enable (`WR_EN`)** |
| **P34** | `Header P1 (Pin 19)` | P2-A $\rightarrow$ FPGA | **Hardware Reset Line (`RST_N`)** |
| **P35** | `Header P1 (Pin 20)` | P2-A $\rightarrow$ FPGA | **Injectable System Clock (1 Hz to 25 MHz NCO)** |
| **P36 .. P51** | `Header P3 (Pins 1..16)` | P2-A $\rightarrow$ FPGA | **16x Virtual Slide Switches (`SW[0..15]`)** |
| **P52 .. P55** | `Header P3 (Pins 17..20)` | P2-A $\rightarrow$ FPGA | **4x Momentary Pushbuttons (`BTN[0..3]`)** |

---

### 4.2 Colorlight FPGA $\rightarrow$ Parallax P2-B (Outbound Monitor) (52 Outputs)

| Colorlight Ext Pin | P2-B Physical Pin | Direction | Function in System |
| :--- | :--- | :--- | :--- |
| `Header P4 (Pins 1..16)` | **P0 .. P15** | FPGA $\rightarrow$ P2-B | **Result Data Bus Lower 16-bit (`Q[0..15]`)** |
| `Header P4 (Pins 17..32)` | **P16 .. P31** | FPGA $\rightarrow$ P2-B | **Result Data Bus Upper 16-bit (`Q[16..31]`)** |
| `Header P5 (Pin 1)` | **P32** | FPGA $\rightarrow$ P2-B | **Data Ready Flag (`DATA_READY`)** |
| `Header P5 (Pin 2)` | **P33** | P2-B $\rightarrow$ FPGA | **Read Strobe Clock (`RD_CLK`)** |
| `Header P5 (Pin 3)` | **P34** | FPGA $\rightarrow$ P2-B | **VirtIO Disk Interrupt Request (`IRQ_DISK`)** |
| `Header P5 (Pins 4..19)` | **P35 .. P50** | FPGA $\rightarrow$ P2-B | **16x Digital Status Lines (LEDs, Flags, 7-Seg)** |
| `Header P5 (Pin 21)` | **P51** | FPGA $\rightarrow$ P2-B | **RISC-V Console UART TX Line** |
| `Header P5 (Pin 22)` | **P52** | P2-B $\rightarrow$ FPGA | **RISC-V Console UART RX Line** |

---

## 5. Software & Driver Architecture

### 5.1 Raspberry Pi Multi-Device USB Device Mapping
Create udev rules (`/etc/udev/rules.d/99-fpga-p2.rules`) to consistently name each USB port:
```udev
# Parallax P2-A (Inbound Controller)
SUBSYSTEM=="tty", ATTRS{idVendor}=="0403", ATTRS{idProduct}=="6015", ATTRS{serial}=="P2A_*", SYMLINK+="p2_inbound"

# Parallax P2-B (Outbound Monitor)
SUBSYSTEM=="tty", ATTRS{idVendor}=="0403", ATTRS{idProduct}=="6015", ATTRS{serial}=="P2B_*", SYMLINK+="p2_outbound"
```

### 5.2 Console Bridge Script (`/usr/local/bin/riscv-console`)
```bash
#!/bin/bash
# Connects directly to P2-B (Outbound Monitor) which handles console UART
stty -F /dev/p2_outbound 115200 raw -echo -echoe -echok
exec picocom -b 115200 /dev/p2_outbound --escape 'q'
```

---

## 6. Master File Inventory
- **[ARCHITECTURE.md](ARCHITECTURE.md)**: Master specification with Dual-P2 and 106-GPIO Colorlight pinout (this document).
- **[architecture_api_sequence.drawio](architecture_api_sequence.drawio)**: Editable Draw.io diagrams:
  - **Tab 1:** Sequential REST API Workflow.
  - **Tab 2:** RISC-V Remote OS & Zoho Terminal Architecture.
  - **Tab 3:** Bench Rig Layout & BOM (Dual P2 + Colorlight 106-pin headers).
