/* ==========================================================================
   shai.services — Interactive Tabs, Lightbox Gallery, SRE CLI & GitHub Stats
   ========================================================================== */

(() => {
  // 1. Project Card Tabs
  document.querySelectorAll(".project-card").forEach((card) => {
    const buttons = card.querySelectorAll(".tab-btn");
    const panels = card.querySelectorAll(".tab-panel");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => p.classList.toggle("active", p.dataset.panel === target));
      });
    });
  });

  // 1b. Repo Dropdown Menus (DogOps 4-repo selector)
  document.querySelectorAll(".repo-dropdown").forEach((dd) => {
    const toggle = dd.querySelector(".repo-dropdown-toggle");
    toggle?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !dd.classList.contains("open");
      document.querySelectorAll(".repo-dropdown.open").forEach((other) => other.classList.remove("open"));
      dd.classList.toggle("open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
    });
  });
  document.addEventListener("click", () => {
    document.querySelectorAll(".repo-dropdown.open").forEach((dd) => {
      dd.classList.remove("open");
      dd.querySelector(".repo-dropdown-toggle")?.setAttribute("aria-expanded", "false");
    });
  });

  // 2. Lightbox Gallery (grouped per project, keyboard navigable)
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbCaption = document.getElementById("lb-caption");
  const lbCounter = document.getElementById("lb-counter");
  let activeItems = [];
  let activeIndex = 0;

  function renderLightbox() {
    if (!activeItems.length) return;
    const item = activeItems[activeIndex];
    lbImg.src = item.src;
    lbImg.alt = item.caption;
    lbImg.style.background = item.light ? "#f8fafc" : "#0b1120";
    lbCaption.textContent = item.caption;
    lbCounter.textContent = `${activeIndex + 1} / ${activeItems.length}`;
  }

  function openLightbox(items, idx) {
    activeItems = items;
    activeIndex = idx;
    renderLightbox();
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    if (!activeItems.length) return;
    activeIndex = (activeIndex + delta + activeItems.length) % activeItems.length;
    renderLightbox();
  }

  document.querySelectorAll(".project-card").forEach((card) => {
    const triggers = Array.from(card.querySelectorAll("[data-lightbox-src]"));
    const items = triggers.map((el) => ({
      src: el.dataset.lightboxSrc,
      caption: el.dataset.lightboxCaption || "",
      light: el.classList.contains("light-diagram"),
    }));
    triggers.forEach((el, idx) => {
      el.addEventListener("click", () => openLightbox(items, idx));
    });
  });

  document.getElementById("lb-close")?.addEventListener("click", closeLightbox);
  document.getElementById("lb-prev")?.addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lb-next")?.addEventListener("click", () => stepLightbox(1));
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox?.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // 3. Interactive SRE Terminal (`shai@smpi:~$`)
  const termOut = document.getElementById("term-output");
  const termInput = document.getElementById("term-input");

  let livePiTelemetry = null;

  function formatDurationShort(sec) {
    if (!sec || sec < 60) return "<1m";
    const weeks = sec / 604800;
    if (weeks >= 2) return `${weeks.toFixed(1)}w`;
    const days = Math.floor(sec / 86400);
    const hrs = Math.floor((sec % 86400) / 3600);
    if (days >= 1) return `${days}d ${hrs}h`;
    const mins = Math.floor((sec % 3600) / 60);
    return `${hrs}h ${mins}m`;
  }

  const COMMANDS = {
    help: () =>
      `Available commands:\n` +
      `  <span class="term-cyan">whoami</span>            Engineer profile & location\n` +
      `  <span class="term-cyan">certs --verify</span>    Active credentials (ORT Honors, AWS SAA, CKA, RHCSA)\n` +
      `  <span class="term-cyan">projects --status</span> Health summary of all 4 flagship systems\n` +
      `  <span class="term-cyan">stack</span>             Core DevOps / SRE / Cloud toolchain\n` +
      `  <span class="term-cyan">api --health</span>      Live probe of AWS API Gateway -> Lambda\n` +
      `  <span class="term-cyan">uptime</span>            Live Pi-Edge & NAS reliability telemetry\n` +
      `  <span class="term-cyan">contact</span>           Email, LinkedIn, GitHub & Credly\n` +
      `  <span class="term-cyan">clear</span>             Clear terminal buffer`,
    whoami: () =>
      `<span class="term-cyan">Shai Tsvi Titelbaum</span> — DevOps & Cloud Infrastructure Engineer\n` +
      `Location:   Yavne, Israel (il-central-1)\n` +
      `Background: ORT Singalovsky DevOps (90 avg, 96 final project)\n` +
      `            Former Technical Field Ops (RT Aerostat Systems) & IDF Combat Squad Leader\n` +
      `Focus:      Linux Internals, Kubernetes/GitOps, Modular Terraform, Observability & FinOps`,
    "certs --verify": () =>
      `[HONORS  ] <span class="term-cyan">ORT Singalovsky DevOps Engineer Diploma (90 Avg / 96 Final)</span>\n` +
      `[VERIFIED] <span class="term-amber">AWS Certified Solutions Architect – Associate (SAA-C03)</span>\n` +
      `[VERIFIED] <span class="term-cyan">Certified Kubernetes Administrator (CKA)</span>\n` +
      `[VERIFIED] <span class="term-cyan">Red Hat Certified System Administrator (RHCSA)</span>\n` +
      `[IN_PROG ] Certified Kubernetes Security Specialist (CKS)\n` +
      `<span class="term-muted">Credly: https://www.credly.com/users/shai-tsvi-titelbaum</span>`,
    certs: () => COMMANDS["certs --verify"](),
    "projects --status": () => {
      const nasStr = livePiTelemetry ? `${formatDurationShort(livePiTelemetry.nas_uptime_sec)} NAS (Live)` : "14.5w NAS";
      return (
        `PROJECT                         LAYER                 STATUS     KEY METRIC\n` +
        `shai-services-portfolio         AWS + Cloudflare WAF  <span class="term-cyan">LIVE</span>       $0/mo · WAF 403 · Keyless OIDC\n` +
        `dogops-{infra,gitops,app}       AWS EKS + ArgoCD      <span class="term-cyan">HEALTHY</span>    6/6 Apps Synced · Grade 96\n` +
        `pi-edge-homelab-iac             Bare-Metal + Ansible  <span class="term-cyan">LIVE</span>       891 us IOPS · ${nasStr}\n` +
        `smarthome-iot-aws-pipeline      ESP32-S3 -> AWS       <span class="term-cyan">HEALTHY</span>    4 Nodes · 128 Entities · $0 LocalStack`
      );
    },
    projects: () => COMMANDS["projects --status"](),
    stack: () =>
      `Cloud & IaC:      AWS (EKS, VPC, RDS, Lambda, API GW, Kinesis, DynamoDB, S3, IAM/OIDC), Terraform, Terragrunt, Ansible\n` +
      `K8s & GitOps:     Kubernetes, ArgoCD, Helm, Karpenter, KEDA, External Secrets Operator, Docker\n` +
      `Observability:    Prometheus, Grafana, Tempo (OTel), Fluent Bit, Node Exporter, cAdvisor, CloudWatch, Slack\n` +
      `Security & Net:   Gitleaks, Checkov, Tailscale, WireGuard, iptables NAT, systemd, Cloudflare WAF\n` +
      `Automation:       Python (boto3, asyncio), Bash, GitHub Actions CI/CD, ESPHome (ESP-IDF)`,
    uptime: () => {
      if (livePiTelemetry) {
        const piStr = formatDurationShort(livePiTelemetry.pi_uptime_sec);
        const nasStr = formatDurationShort(livePiTelemetry.nas_uptime_sec);
        const updated = livePiTelemetry.updated_at
          ? new Date(livePiTelemetry.updated_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
          : "live";
        return (
          `smpi (Raspberry Pi 5 8GB)  | uptime: <span class="term-cyan">${piStr}</span> | containers: <span class="term-cyan">${livePiTelemetry.containers_running} running</span> | mmcblk0: 891 us\n` +
          `TNAS-41C0 (3.7TB RAID+SSD) | uptime: <span class="term-cyan">${nasStr}</span> | Frigate NVR write: ~350 io/s @ 9-14ms\n` +
          `<span class="term-muted">Source: Live outbound Pi cron heartbeat -> AWS Lambda/DynamoDB (synced ${updated})</span>`
        );
      }
      return (
        `smpi (Raspberry Pi 5 8GB)  | local mmcblk0 read wait: <span class="term-cyan">891 us (&lt;1ms)</span> | UPS: 1000VA/600W\n` +
        `TNAS-41C0 (3.7TB RAID+SSD) | uptime: <span class="term-cyan">14.5 weeks</span> | Frigate NVR write: ~350 io/s @ 9-14ms\n` +
        `Backup Tier 3              | 1TB SanDisk Extreme Cold USB SSD + mountpoint -q guard`
      );
    },
    contact: () =>
      `Email:    <span class="term-cyan">shaittitelbaum@gmail.com</span>\n` +
      `GitHub:   https://github.com/shaititelbaum\n` +
      `LinkedIn: https://linkedin.com/in/shaititelbaum\n` +
      `Credly:   https://www.credly.com/users/shai-tsvi-titelbaum`,
    "api --health": () => {
      const apiBase = ((window.SHAI_API_CONFIG && window.SHAI_API_CONFIG.apiBaseUrl) || "").replace(/\/$/, "");
      const dogopsBase = ((window.SHAI_API_CONFIG && window.SHAI_API_CONFIG.dogopsApiBaseUrl) || "").replace(/\/$/, "");
      if (!apiBase) {
        return `<span class="term-amber">[LOCALSTACK / PRE-PROD]</span> Set SHAI_API_CONFIG.apiBaseUrl after Terraform AWS apply.`;
      }
      const endpoints = [
        { label: "shai.services", url: `${apiBase}/health` },
        ...(dogopsBase ? [{ label: "dogops.co    ", url: `${dogopsBase}/health` }] : []),
      ];
      setTimeout(async () => {
        for (const ep of endpoints) {
          const line = document.createElement("div");
          line.style.marginBottom = "10px";
          try {
            const t0 = performance.now();
            const res = await fetch(ep.url);
            const data = await res.json();
            const ms = Math.round(performance.now() - t0);
            line.innerHTML = `<span class="term-cyan">[${ep.label} · HTTP ${res.status} · ${ms}ms]</span> ${JSON.stringify(data)}`;
          } catch {
            line.innerHTML = `<span class="term-amber">[${ep.label} · WARN]</span> Could not reach live API endpoint.`;
          }
          termOut.appendChild(line);
          termOut.scrollTop = termOut.scrollHeight;
        }
      }, 50);
      return `<span class="term-muted">Probing live AWS il-central-1 Lambda /health endpoints (shai.services + dogops.co) ...</span>`;
    },
  };

  function runCommand(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    if (cmd.toLowerCase() === "clear") {
      termOut.innerHTML = "";
      return;
    }
    const handler = COMMANDS[cmd.toLowerCase()];
    const resp = handler
      ? handler()
      : `<span class="term-amber">zsh: command not found: ${cmd.replace(/[<>&]/g, "")}</span> — try <span class="term-cyan">help</span>`;
    const block = document.createElement("div");
    block.style.marginBottom = "12px";
    block.innerHTML =
      `<span class="term-prompt">shai@smpi</span>:<span class="term-cyan">~</span>$ <span class="term-cmd">${cmd.replace(/[<>&]/g, "")}</span>\n${resp}`;
    termOut.appendChild(block);
    termOut.scrollTop = termOut.scrollHeight;
  }

  document.querySelectorAll(".cmd-chip").forEach((chip) => {
    chip.addEventListener("click", () => runCommand(chip.dataset.cmd));
  });

  termInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      runCommand(termInput.value);
      termInput.value = "";
    }
  });

  // Boot initial output in terminal
  if (termOut) {
    runCommand("projects --status");
  }

  // 4. Copy Email with Toast Notification
  const toast = document.getElementById("toast");
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("shaittitelbaum@gmail.com");
        showToast("Copied shaittitelbaum@gmail.com to clipboard");
      } catch {
        window.location.href = "mailto:shaittitelbaum@gmail.com";
      }
    });
  });

  // 5. Live GitHub Repo Last-Updated Telemetry (Zero-cost public API with silent fallback)
  document.querySelectorAll("[data-gh-repo]").forEach(async (el) => {
    const repo = el.dataset.ghRepo;
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}`);
      if (!res.ok) return;
      const data = await res.json();
      const updated = new Date(data.pushed_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      el.textContent = `Updated ${updated} · ${data.language || "IaC"}`;
    } catch {
      // Graceful fallback — keep static text
    }
  });

  // 6. Live AWS Serverless Visitor Telemetry & Contact Form (API Gateway -> Lambda -> DynamoDB)
  const apiBase = ((window.SHAI_API_CONFIG && window.SHAI_API_CONFIG.apiBaseUrl) || "").replace(/\/$/, "");
  const dogopsApiBase = ((window.SHAI_API_CONFIG && window.SHAI_API_CONFIG.dogopsApiBaseUrl) || "").replace(/\/$/, "");
  const visitsVal = document.getElementById("live-visits-val");
  const visitsLabel = document.getElementById("live-visits-label");

  let shaiVisits = null;
  let dogopsVisits = null;
  function renderCombinedVisits() {
    if (!visitsVal || shaiVisits === null) return;
    if (dogopsVisits !== null) {
      visitsVal.textContent = `${shaiVisits.toLocaleString()} · ${dogopsVisits.toLocaleString()} Visits`;
      if (visitsLabel) {
        visitsLabel.textContent = `Live AWS DynamoDB: shai.services (${shaiVisits}) · dogops.co (${dogopsVisits})`;
      }
    } else {
      visitsVal.textContent = `${shaiVisits.toLocaleString()} Visits`;
      if (visitsLabel) {
        visitsLabel.textContent = `Live AWS Lambda + DynamoDB (il-central-1) · $0/mo`;
      }
    }
  }

  // 6a. Real-Time AWS Lambda /health Probes for Navbar OPERATIONAL Badges
  async function probeServiceHealth(baseUrl, dotId, tagId, linkId, domain) {
    if (!baseUrl) return;
    const dot = document.getElementById(dotId);
    const tag = document.getElementById(tagId);
    const link = document.getElementById(linkId);
    if (!dot || !tag) return;
    try {
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/health`, { cache: "no-store" });
      const ms = Math.round(performance.now() - t0);
      if (res.ok) {
        dot.classList.remove("degraded");
        tag.classList.remove("degraded");
        tag.textContent = "OPERATIONAL";
        if (link) link.title = `${domain} — Verified live via AWS il-central-1 Lambda (${ms}ms)`;
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch {
      dot.classList.add("degraded");
      tag.classList.add("degraded");
      tag.textContent = "DEGRADED";
      if (link) link.title = `${domain} — Health probe unreachable`;
    }
  }
  probeServiceHealth(apiBase, "status-shai-dot", "status-shai-tag", "status-shai-link", "shai.services");
  probeServiceHealth(dogopsApiBase, "status-dogops-dot", "status-dogops-tag", "status-dogops-link", "dogops.co");

  if (apiBase && visitsVal) {
    const alreadyCounted = sessionStorage.getItem("shai_visit_counted");
    const method = alreadyCounted ? "GET" : "POST";
    const fetchOpts =
      method === "POST"
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ referrer: document.referrer || "Direct" }),
          }
        : { method: "GET" };
    fetch(`${apiBase}/visits`, fetchOpts)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.visits === "number") {
          sessionStorage.setItem("shai_visit_counted", "1");
          shaiVisits = data.visits;
          renderCombinedVisits();
        }
      })
      .catch(() => {});

    if (dogopsApiBase) {
      fetch(`${dogopsApiBase}/visits`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && typeof d.visits === "number") {
            dogopsVisits = d.visits;
            renderCombinedVisits();
          }
        })
        .catch(() => {});
    }

    // Live Pi-Edge + TerraMaster NAS Uptime Heartbeat (pushed every 15m from smpi -> AWS Lambda)
    fetch(`${apiBase}/telemetry`)
      .then((r) => (r.ok ? r.json() : null))
      .then((t) => {
        if (!t || t.status !== "ok") return;
        livePiTelemetry = t;
        const nasShort = formatDurationShort(t.nas_uptime_sec);
        const piShort = formatDurationShort(t.pi_uptime_sec);
        const topoBadge = document.getElementById("live-pi-uptime-badge");
        if (topoBadge) {
          topoBadge.textContent = `LIVE · Pi ${piShort} · NAS ${nasShort}`;
        }
        const cardUptime = document.getElementById("live-pi-card-uptime");
        if (cardUptime) {
          const nasWeeks = (t.nas_uptime_sec / 604800).toFixed(1);
          cardUptime.innerHTML = `<strong>${nasWeeks} Weeks</strong> Live NAS Uptime`;
        }
        const cardContainers = document.getElementById("live-pi-card-containers");
        if (cardContainers && t.containers_running > 0) {
          cardContainers.innerHTML = `<strong>${t.containers_running} Containers</strong> Running Live`;
        }
      })
      .catch(() => {});
  }

  const contactForm = document.getElementById("contact-form");
  const contactStatus = document.getElementById("contact-status");
  const contactSubmit = document.getElementById("contact-submit");
  contactForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const payload = {
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      message: String(fd.get("message") || "").trim(),
      website: String(fd.get("website") || "").trim(),
    };
    if (!apiBase) {
      window.location.href = `mailto:shaittitelbaum@gmail.com?subject=${encodeURIComponent("Portfolio Inquiry from " + payload.name)}&body=${encodeURIComponent(payload.message)}`;
      return;
    }
    contactSubmit.disabled = true;
    contactStatus.style.color = "var(--accent-cyan)";
    contactStatus.textContent = "Dispatching to AWS Lambda...";
    try {
      const res = await fetch(`${apiBase}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        contactStatus.style.color = "var(--accent-teal)";
        contactStatus.textContent = "Saved to DynamoDB & pinged Slack — thanks!";
        contactForm.reset();
        showToast("Inquiry saved to DynamoDB & sent to Slack!");
      } else {
        contactStatus.style.color = "var(--accent-amber)";
        contactStatus.textContent = data.error || "Please check your inputs.";
      }
    } catch {
      contactStatus.style.color = "var(--accent-amber)";
      contactStatus.textContent = "Network error — please use Copy Email.";
    } finally {
      contactSubmit.disabled = false;
    }
  });
})();
