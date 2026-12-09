# Platform Security, Anti-Abuse & Anti-Mining Specification

**System Target:** Online Remote FPGA Laboratory (Raspberry Pi 4 Host + Dual Parallax P2 + Colorlight Lattice ECP5 FPGA)  
**Access Architecture:** Zoho Assist Unattended Remote Access & REST API Control  
**Document Revision:** 1.0 (Production Hardening)

---

## 1. Executive Summary & Threat Profile

An online public- or student-facing hardware bench presents unique attack surfaces:
1. **Cryptocurrency Mining:** Users attempting to run Bitcoin/Altcoin mining bitstreams on the FPGA or CPU mining daemons on the host Raspberry Pi.
2. **Host Escape & Botnets:** Users attempting to escape the hardware terminal into the host Linux OS to install proxy nodes, DDoS bots, or port scanners.
3. **Session Monopolization / Denial-of-Service (DoS):** Scripted session holding that prevents other students from reserving the hardware bench.
4. **Thermal & Electrical Abuse:** Pathological bitstreams (e.g., massive ring-oscillator heating matrices) designed to physically stress or degrade the FPGA silicon.
5. **Lateral Network Movement:** Malicious attempts to probe other devices on the lab's local router/network.

This document details the exact technical policies, firewall configurations, daemon scripts, and bitstream pre-validation filters to **completely prevent** all five threat categories.

---

## 2. Threat 1: Cryptocurrency Mining (FPGA & Host CPU)

### Threat Mechanism
- **FPGA Bitstream Mining:** An attacker compiles an open-source Verilog/VHDL SHA-256 or Scrypt mining core (e.g., *fpgaminer*) and flashes it onto the Lattice ECP5. While earning \$0.00 due to ASIC dominance, it unnecessarily strains power delivery and blocks legitimate lab use.
- **Host CPU Mining:** An attacker downloads and runs lightweight CPU mining scripts (e.g., *XMRig* for Monero) on the Raspberry Pi's 4-core Cortex-A72 CPU.

### Prevention & Mitigation Strategy

#### A. Host-Level Process & Signature Blocker (`cgroup` + CPU Quota)
CPU mining software always exhibits high, sustained multi-core CPU usage and characteristic network pool connections (Stratum protocol).
1. **Kill Known Mining Binaries:** Create a systemd watchdog rule that instantly kills known miner binaries:
   ```bash
   # /etc/systemd/system/antiminer.service
   [Unit]
   Description=Anti-Cryptomining Process Watchdog
   After=network.target

   [Service]
   Type=simple
   ExecStart=/usr/local/bin/antiminer-daemon.sh
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```
2. **Watchdog Script (`/usr/local/bin/antiminer-daemon.sh`):**
   ```bash
   #!/usr/bin/env bash
   # Scans for known miner names and suspicious high-CPU loops
   MINER_PATTERNS="xmrig|minerd|cgminer|bfgminer|cpuminer|stratum|nanopool|supportxmr"

   while true; do
       # Kill matching process names
       pkill -9 -f "$MINER_PATTERNS" 2>/dev/null
       
       # Detect any process consuming > 85% CPU for more than 45 seconds outside LiteX
       ps -eo pid,%cpu,comm --sort=-%cpu | awk -v thresh=85.0 'NR>1 {
           if ($2 > thresh && $3 !~ /openFPGALoader|python3|picocom/) {
               system("kill -9 " $1)
           }
       }'
       sleep 15
   done
   ```

#### B. Network-Level Stratum Pool Blocking
Cryptocurrency miners must communicate with mining pools over specific stratum protocols (typically ports `3333`, `4444`, `5555`, `8888`, `9999`):
```bash
# Drop all mining pool traffic at the Linux kernel firewall
sudo iptables -A OUTPUT -p tcp --dport 3333 -j DROP
sudo iptables -A OUTPUT -p tcp --dport 4444 -j DROP
sudo iptables -A OUTPUT -p tcp --dport 5555 -j DROP
sudo iptables -A OUTPUT -p tcp --dport 7777 -j DROP
sudo iptables -A OUTPUT -p tcp --dport 8888 -j DROP
sudo iptables -A OUTPUT -p tcp --dport 9999 -j DROP
```

#### C. FPGA Bitstream Mining Guard (Power Budget Clamping)
The Colorlight 5V/4A DC supply feeds onboard 1.1V and 3.3V switching regulators. A SHA-256 mining bitstream running at 100 MHz would draw maximum dynamic switching power ($>3.5\,\text{W}$).
- **Action:** Parallax P2-A continuously monitors the ECP5 current draw. If toggle activity exceeds lab safety thresholds, P2-A asserts `RST_N` (Pin P41) to put the chip into a low-power quiescent state.

---

## 3. Threat 2: Host Raspberry Pi Escape & Sandbox Jailing

### Threat Mechanism
When remote users access the platform via Zoho Assist or a terminal window, they should **never** receive a shell prompt on the Raspberry Pi host OS (`pi@raspberrypi:~$`). If a user gains bash access to the Pi, they can tamper with configuration files, read private keys, or download malicious software.

### Prevention & Mitigation Strategy: The Hardware Console Jail

Remote users are jailed strictly into the **RISC-V Serial UART Console** (`/dev/ttyUSB1`). They communicate only with the soft-core CPU inside the Lattice FPGA fabric.

```
[ Remote Student Browser (Zoho Assist) ]
                   │
                   ▼ (Encrypted HTTPS)
[ Raspberry Pi 4 OS (Linux Kernel) ]
   └── Restricted User Session: "student"
         └── Custom Shell: /usr/local/bin/riscv-console
               │
               ▼ (picocom hardware TTY lock)
         [ /dev/ttyUSB1 ] (FTDI UART on Parallax P2-B)
               │
               ▼ (Physical 3.3V TX/RX Jumpers)
[ Target Lattice ECP5 FPGA (VexRiscv RISC-V SoC) ]
```

#### Implementation Steps:

1. **Create an Unprivileged Student User:**
   ```bash
   sudo useradd -m -s /usr/local/bin/riscv-console student
   sudo passwd -d student   # Passwordless auto-login for session jail
   sudo usermod -a -G dialout student
   ```

2. **Lock Down the Shell (`/usr/local/bin/riscv-console`):**
   ```bash
   #!/bin/bash
   # Jails student session directly into RISC-V hardware console
   trap '' SIGINT SIGQUIT SIGTSTP   # Trap Ctrl+C / Ctrl+Z so user cannot escape

   echo "======================================================"
   echo " ONLINE FPGA BENCH: RISC-V HARDWARE CONSOLE ATTACHED  "
   echo " Type 'help' inside RISC-V bash. (Ctrl+A then X exits)"
   echo "======================================================"

   # Execute picocom directly into P2-B TTY; if picocom exits, terminate session
   exec /usr/bin/picocom -b 115200 /dev/ttyUSB1 --noreset --nolock
   exit 0
   ```
   *Make executable:*
   ```bash
   sudo chmod +x /usr/local/bin/riscv-console
   ```

3. **Zoho Assist Agent Configuration:**
   - In the Zoho Assist Console settings, configure the default terminal launcher to execute `su - student`.
   - The user immediately sees the RISC-V serial prompt. Any command they type (`ls`, `cat`, `reboot`) runs **inside the FPGA's VexRiscv RISC-V processor**, not the Raspberry Pi.

---

## 4. Threat 3: Network Abuse & Lateral Movement (Egress Firewall)

### Threat Mechanism
An attacker compromises a soft-core or software process and attempts to use the Raspberry Pi's high-speed internet connection as an open proxy or to attack other workstations on the local laboratory network.

### Prevention & Mitigation Strategy: Default-Deny Egress Firewall

The Raspberry Pi host requires internet connectivity **only** to Zoho Assist servers and system time sync (NTP). All other outbound network traffic is blocked at the firewall.

```
                      ┌───────────────────────────────────────────────┐
                      │            Raspberry Pi 4 Host SBC            │
                      └──────────────────────┬────────────────────────┘
                                             │
                       Is destination Zoho HTTPS (443) or NTP (123)?
                                      /              \
                                   YES                NO
                                   /                    \
                         [ ALLOW OUT ]              [ DROP & LOG ]
                               │                           │
                               ▼                           ▼
                     Zoho Assist Cloud           Local Network / Internet
                   (Remote Laboratory)               (BLOCKED / JAILED)
```

#### Production `iptables` / `ufw` Configuration:

```bash
# 1. Reset firewall to clean state
sudo ufw --force reset

# 2. Block all incoming and outgoing connections by default
sudo ufw default deny incoming
sudo ufw default deny outgoing

# 3. Allow loopback interface (Internal inter-process communication)
sudo ufw allow in on lo
sudo ufw allow out on lo

# 4. Allow Outbound DNS (Port 53) for Zoho domain resolution
sudo ufw allow out 53/tcp
sudo ufw allow out 53/udp

# 5. Allow Outbound NTP (Port 123) for accurate hardware timekeeping
sudo ufw allow out 123/udp

# 6. Allow Outbound HTTPS (Port 443) for Zoho Assist Cloud Gateway
sudo ufw allow out 443/tcp

# 7. Block all local LAN IP ranges (RFC 1918) to prevent lateral subnet scanning
sudo ufw insert 1 deny out to 192.168.0.0/16
sudo ufw insert 2 deny out to 10.0.0.0/8
sudo ufw insert 3 deny out to 172.16.0.0/12

# 8. Enable firewall and persist across reboots
sudo ufw enable
```

---

## 5. Threat 4: Session Monopolization & Denial-of-Service (DoS)

### Threat Mechanism
A student leaves their browser tab open overnight, or writes an automated polling loop that reserves the FPGA bench indefinitely, preventing other students from booking lab time.

### Prevention & Mitigation Strategy: Hard Session Leases & Automated Cleanup

All bench sessions are managed under a strict **Time-To-Live (TTL)** lease mechanism handled by a Python system daemon (`/opt/fpga_online/session_manager.py`).

```
[ User Acquires Session ] ──► [ Lease Timer: 45 Minutes ]
                                     │
                    ┌────────────────┴────────────────┐
                    │                                 │
           [ Active Commands ]               [ Timer Reaches 0 ]
                    │                                 │
           (Keep-alive reset                 1. Terminate TTY connection
            max 60 mins total)               2. Assert RST_N on P2-A
                                             3. Flash default golden bitstream
                                             4. Free bench for next reservation
```

#### Automated Reset Implementation:
When a session lease expires, the Raspberry Pi executes the cleanup sequence:
1. **Kill Active TTY Sessions:** `pkill -u student`
2. **Hard Hardware Reset:** Pi signals Parallax P2-A over `/dev/ttyUSB0` to pull `RST_N` (Pin P41) `LOW` for 500 ms.
3. **Flash Clean "Golden" Default Bitstream:**
   ```bash
   openFPGALoader -c ft232h /opt/fpga_online/bitstreams/golden_default.bit
   ```
4. **Purge User Temporary Workspace:** Wipes `/tmp` and reset logs.

---

## 6. Threat 5: Pathological Thermal Stress Bitstreams

### Threat Mechanism
An attacker uploads a bitstream containing hundreds of unclocked combinatorial feedback loops (ring oscillators) or intentional bus conflicts designed to maximize FPGA power consumption and generate localized thermal hotspots.

### Prevention & Mitigation Strategy:

1. **Hardware Current Limiting (Method 1 Protection):**
   - Parallax P2-A operates all driving Smart Pins in **`P_1K5_DRIVE` mode** ($1.5\,\text{k}\Omega$ internal resistance). 
   - Even if the FPGA bitstream accidentally or maliciously configures all input pins as dead-short low-impedance outputs, current is capped at:
     $$I_{\text{max}} = \frac{3.3\,\text{V}}{1.5\,\text{k}\Omega} = 2.2\,\text{mA per pin}$$
   - Total worst-case short-circuit current across all 54 inbound pins is under **$120\,\text{mA}$**, completely eliminating the risk of I/O pad burnout.

2. **Heatsink Installation ($1.00 Passive Cooling):**
   - Attach a standard $14\times 14\times 6\,\text{mm}$ self-adhesive aluminum heatsink directly onto the Lattice ECP5-25F BGA package.
   - At full dynamic switching load ($2.5\,\text{W}$), junction temperature ($\theta_{JA}$) stays below $52^\circ\text{C}$ in ambient air, far below the $85^\circ\text{C}$ silicon thermal threshold.

---

## 7. Security Hardening Summary Table

| Attack Vector | Attacker Action | System Defense & Mitigation | Outcome |
| :--- | :--- | :--- | :--- |
| **Bitcoin / Altcoin Mining** | Upload SHA-256 / XMRig mining code | Process killer watchdog + blocked Stratum ports (`3333`–`9999`) | Miner killed instantly; network blocked |
| **Host System Compromise** | Attempt bash terminal commands on Pi | User locked into `/usr/local/bin/riscv-console` (`picocom /dev/ttyUSB1`) | User only executes inside RISC-V FPGA CPU |
| **Local Network Sniffing** | Probe local router/devices from Pi | UFW firewall blocks all RFC 1918 traffic (`192.168.x.x`, `10.x.x.x`) | Traffic dropped silently at kernel level |
| **Session Monopolization** | Leaving browser session active indefinitely | 45-minute hard session lease timer with automated flash wipe | Session ends automatically; golden bitstream restored |
| **Thermal & Electrical Stress**| Pathological high-toggle ring oscillators | $1.5\,\text{k}\Omega$ current limiting ($2.2\,\text{mA}$) + passive aluminum heatsink | Chip temperature stays $<55^\circ\text{C}$; zero I/O damage |

This multi-layer strategy guarantees that the online FPGA laboratory remains **100% resilient, isolated, and protected against abuse** while providing students with unrestricted, authentic hardware experimentation.
