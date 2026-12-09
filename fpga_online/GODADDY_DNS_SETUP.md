# GoDaddy DNS Configuration for `fpgaonline.pivotvlsi.in`

This document details how your GitHub repository `truth_table` is wired to your GoDaddy domain `pivotvlsi.in`.

---

## 1. Directory Junction (Two-Way Real-Time Sync)

An **NTFS Directory Junction** has been created between the two workspaces:

```
Source Work Directory:
c:\Users\rnish\vscode\Pasupathi\pivotvlsi\fpga_online
         ▲
         │ (Instant bidirectional hard link)
         ▼
GitHub Repository Directory:
C:\Users\rnish\vscode\Pasupathi\pivotvlsi\truth_table\fpga_online
```

**How it works:**
- You do **not** need to copy or paste files.
- Any edit made in `fpga_online` (or in `truth_table\fpga_online`) is **immediately reflected on both sides**.
- When you run `git push` in `truth_table`, the changes are pushed straight to GitHub (`https://github.com/pivotvlsi/website_pivotvlsi.git`).

---

## 2. GitHub Pages Path & Subdomain Routing

Your main website is hosted on GitHub Pages:
- **Repository:** `pivotvlsi/website_pivotvlsi`
- **Main URL:** `https://pivotvlsi.in`
- **Folder URL:** `https://pivotvlsi.in/fpga_online/` (Serves `index.html` / `hardware_schematic.html`)

To have **`https://fpgaonline.pivotvlsi.in`** point to this exact folder, configure your **GoDaddy DNS** using either of the two standard options below.

---

## 3. GoDaddy DNS Configuration Options

Log in to your [GoDaddy Domain Control Center](https://dcc.godaddy.com/manage/pivotvlsi.in/dns):

### Option A: GoDaddy Subdomain Forwarding with Masking (Recommended & Instant)
This keeps the clean URL `https://fpgaonline.pivotvlsi.in` in the user's browser while loading the contents of `pivotvlsi.in/fpga_online/`.

1. In GoDaddy DNS Management for `pivotvlsi.in`, scroll down to **Forwarding**.
2. Under **Subdomains**, click **Add Forwarding**:
   - **Subdomain:** `fpgaonline`
   - **Forward to:** `https://pivotvlsi.in/fpga_online/`
   - **Forward type:** `Permanent (301)` or `Forward with Masking` (if you want the browser URL to remain strictly `fpgaonline.pivotvlsi.in`).
3. Click **Save**.

---

### Option B: Direct CNAME to GitHub Pages
If you prefer a direct DNS CNAME:

1. In GoDaddy DNS Management for `pivotvlsi.in`, under **DNS Records**, click **Add New Record**:
   - **Type:** `CNAME`
   - **Name:** `fpgaonline`
   - **Value:** `pivotvlsi.github.io`
   - **TTL:** `1/2 Hour` (or Default)
2. Click **Save**.
3. In GitHub Repository Settings (`website_pivotvlsi` or a dedicated `fpgaonline` repo) under **Pages** $\rightarrow$ **Custom domain**, add `fpgaonline.pivotvlsi.in`.
