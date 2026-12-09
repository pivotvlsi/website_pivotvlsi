# Custom Subdomain Deployment Specification: `fpgaonline.pivotvlsi.in`

**Domain:** `pivotvlsi.in`  
**Target Subdomain:** `fpgaonline.pivotvlsi.in`  
**Host Hardware:** Raspberry Pi 4 Model B (4GB RAM) on local laboratory network  
**Security Model:** Zero Port Forwarding, Zero Static IP, Cloudflare Zero-Trust Tunnel + Zoho Assist Integration  
**Document Revision:** 1.0 (Production Setup Guide)

---

## 1. Architecture Overview

Students and users will access the FPGA laboratory through your custom domain: **`https://fpgaonline.pivotvlsi.in`**.

Because the physical FPGA bench runs inside your private lab network (without a static public IP or port forwarding), we use **Cloudflare Zero-Trust Tunnel (`cloudflared`)**:
- Outbound encrypted tunnel from the Raspberry Pi directly to Cloudflare edge.
- Free SSL/TLS certificate automatically managed for `fpgaonline.pivotvlsi.in`.
- Complete DDoS mitigation and Web Application Firewall (WAF).
- Students can interact with the lab portal, reserve benches, flash bitstreams, and trigger the remote terminal session.

```
[ Remote Student Browser ]
           │
           ▼ HTTPS (Port 443)
[ Cloudflare Global Edge Network ]
   └── DNS: CNAME fpgaonline.pivotvlsi.in ──► <TUNNEL-UUID>.cfargotunnel.com
           │
           ▼ Encrypted Outbound Tunnel (No Open Inbound Ports on Router!)
[ Raspberry Pi 4 Model B ]
   ├── cloudflared daemon (systemd service)
   ├── Nginx / FastAPI Reverse Proxy (:8000)
   ├── /usr/local/bin/riscv-console (Zoho Terminal Jail)
   └── USB Buses (/dev/ttyUSB0, /dev/ttyUSB1, FT232H)
           │
           ▼
[ Dual Parallax P2 + Colorlight Lattice ECP5 FPGA Bench ]
```

---

## 2. Step 1: DNS & Cloudflare Configuration for `pivotvlsi.in`

### Where is your DNS managed?
- If your domain `pivotvlsi.in` is registered at GoDaddy, Namecheap, Hostinger, etc., point its nameservers to Cloudflare (Free Tier).
- If your domain is already on Cloudflare, you can configure the tunnel immediately.

### Adding the DNS Record
Once the tunnel is created in Step 3, Cloudflare automatically provisions the CNAME record:
- **Type:** `CNAME`
- **Name:** `fpgaonline`
- **Target:** `<Tunnel-UUID>.cfargotunnel.com`
- **Proxy Status:** `Proxied` (Orange Cloud enabled for free SSL/TLS)

---

## 3. Step 2: Web Server & Lab Portal on Raspberry Pi 4

The Raspberry Pi 4 runs a lightweight web application that serves the interactive frontend:
- **Web App Directory:** `/opt/fpga_online/web/`
- **Backend API:** FastAPI / Uvicorn running on `127.0.0.1:8000`
- **Features Hosted at `fpgaonline.pivotvlsi.in`:**
  1. **User Authentication:** Student login / registration.
  2. **Bench Reservation Engine:** Active 45-minute lease timer.
  3. **Bitstream Uploader:** Accepts `.bit` / `.svf` files and calls `openFPGALoader`.
  4. **Interactive Virtual I/O Panel:** Real-time switches (`SW0..15`), buttons (`BTN0..7`), and LED displays (`LEDR0..15`, 7-Segment).
  5. **Terminal Gateway:** Embedded Zoho Assist web terminal connecting to `/dev/ttyUSB1`.

---

## 4. Step 3: Installing & Configuring Cloudflare Tunnel on Pi 4

Run these commands directly in the Raspberry Pi terminal:

### 1. Install `cloudflared` (ARM64 package)
```bash
# Add Cloudflare GPG key and repository
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null

echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared bullseye main" | sudo tee /etc/apt/sources.list.d/cloudflared.list

sudo apt update
sudo apt install -y cloudflared
```

### 2. Authenticate with Your Domain
```bash
cloudflared tunnel login
```
*This prints an authorization link. Open the link in a browser, log into your Cloudflare account, and select `pivotvlsi.in`.*

### 3. Create the Named Tunnel
```bash
cloudflared tunnel create fpga-bench-tunnel
```
*This outputs your unique **Tunnel UUID** (e.g. `9f8e7d6c-5b4a-3f2e-1d0c-9a8b7c6d5e4f`) and saves credentials to `~/.cloudflared/<UUID>.json`.*

### 4. Create Configuration File (`/etc/cloudflared/config.yml`)
```bash
sudo mkdir -p /etc/cloudflared
sudo nano /etc/cloudflared/config.yml
```

Paste the following ingress rules:
```yaml
tunnel: 9f8e7d6c-5b4a-3f2e-1d0c-9a8b7c6d5e4f  # Replace with your actual Tunnel UUID
credentials-file: /etc/cloudflared/9f8e7d6c-5b4a-3f2e-1d0c-9a8b7c6d5e4f.json

ingress:
  # Route the custom subdomain to the local FPGA lab portal
  - hostname: fpgaonline.pivotvlsi.in
    service: http://localhost:8000
    originRequest:
      connectTimeout: 30s
      noTLSVerify: false

  # Optional: WebSocket support for real-time telemetry feed
  - hostname: ws-fpgaonline.pivotvlsi.in
    service: http://localhost:8001

  # Mandatory fallback rule
  - service: http_status:404
```

### 5. Route the Subdomain in Cloudflare DNS
```bash
cloudflared tunnel route dns fpga-bench-tunnel fpgaonline.pivotvlsi.in
```

### 6. Install and Start as a Continuous Daemon
```bash
# Install as a systemd background service
sudo cloudflared service install

# Enable and start immediately
sudo systemctl enable --now cloudflared

# Verify service is running
sudo systemctl status cloudflared
```

---

## 5. Step 4: Zoho Assist Integration Under `fpgaonline.pivotvlsi.in`

To provide the browser-based RISC-V serial console inside your custom domain:

1. **Unattended Access Agent:** Installed on the Raspberry Pi 4.
2. **Branded CNAME / Embed:** 
   - In your Zoho Assist Admin Panel $\rightarrow$ **Settings** $\rightarrow$ **Portal** $\rightarrow$ **Custom Domain**, you can configure Zoho's client portal or embed the session window into `https://fpgaonline.pivotvlsi.in/console`.
3. **Hardware Session Lockdown:**
   - The Zoho agent connects with the unprivileged user `student`, which immediately triggers `/usr/local/bin/riscv-console` (`picocom /dev/ttyUSB1`).
   - The student has full shell access to the **RISC-V Linux OS running inside the Lattice ECP5 FPGA**, while being 100% prevented from escaping into the Raspberry Pi host.

---

## 6. Pre-Launch Verification Checklist

| Step | Action Item | Verification Command | Expected Output |
| :---: | :--- | :--- | :--- |
| **1** | Verify `cloudflared` daemon is active | `sudo systemctl status cloudflared` | `Active: active (running)` |
| **2** | Verify FastAPI / Web Portal is listening | `curl -I http://localhost:8000` | `HTTP/1.1 200 OK` |
| **3** | Verify DNS propagation | `nslookup fpgaonline.pivotvlsi.in` | Points to Cloudflare anycast IPs |
| **4** | Verify SSL/TLS Certificate | Open `https://fpgaonline.pivotvlsi.in` in browser | Valid HTTPS lock icon (Cloudflare edge) |
| **5** | Verify Hardware USB Devices | `ls -l /dev/ttyUSB*` | Shows `/dev/ttyUSB0` (P2-A) & `/dev/ttyUSB1` (P2-B) |
| **6** | Verify JTAG Bitstream Flashing | `openFPGALoader -c ft232h --detect` | Reports Lattice ECP5 IDCODE (`0x41111043`) |
