const { h, render, Component } = window.preact;
const { useState, useEffect, useRef, useCallback } = window.preactHooks;
const html = window.htm.bind(h);

// ── Helpers ───────────────────────────────────────────────────────────────────
const GHS = (v) =>
  "GH\u20b5\u00a0" +
  Number(v || 0).toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const todayKey = () => new Date().toISOString().slice(0, 10); // "2025-01-15"

const todayLabel = () =>
  new Date().toLocaleDateString("en-GH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const shortDate = (iso) => {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const NETS = ["MTN", "Telecel", "AirtelTigo"];

const NM = {
  MTN: { color: "#f59e0b", bg: "#fffbeb", text: "#78350f", light: "#fef3c7" },
  Telecel: {
    color: "#ef4444",
    bg: "#fef2f2",
    text: "#7f1d1d",
    light: "#fee2e2",
  },
  AirtelTigo: {
    color: "#0ea5e9",
    bg: "#f0f9ff",
    text: "#0c4a6e",
    light: "#e0f2fe",
  },
};

const DENOMS = [
  { label: "GH\u20b5 200", value: 200, type: "note" },
  { label: "GH\u20b5 100", value: 100, type: "note" },
  { label: "GH\u20b5 50", value: 50, type: "note" },
  { label: "GH\u20b5 20", value: 20, type: "note" },
  { label: "GH\u20b5 10", value: 10, type: "note" },
  { label: "GH\u20b5 5", value: 5, type: "note" },
  { label: "GH\u20b5 2", value: 2, type: "note" },
  { label: "GH\u20b5 1", value: 1, type: "note" },
  { label: "GH\u20b5 2", value: 2, type: "coin" },
  { label: "GH\u20b5 1", value: 1, type: "coin" },
  { label: "50p", value: 0.5, type: "coin" },
  { label: "20p", value: 0.2, type: "coin" },
  { label: "10p", value: 0.1, type: "coin" },
  { label: "5p", value: 0.05, type: "coin" },
  { label: "1p", value: 0.01, type: "coin" },
];

const TIPS = [
  {
    icon: "\ud83d\udea8",
    title: "Never share your PIN",
    body: "No MoMo network, bank, or supervisor will ever ask for your PIN. Hang up immediately.",
  },
  {
    icon: "\ud83d\udcf5",
    title: "Fake USSD screens",
    body: "Fraudsters mimic USSD dialogs. Always verify via official SMS confirmations.",
  },
  {
    icon: "\ud83d\udcb8",
    title: "Confirm before giving cash",
    body: "Wait for a legitimate SMS before handing cash. Screenshots can be faked.",
  },
  {
    icon: "\ud83d\udd01",
    title: "Reversal scams",
    body: "If someone asks to reverse a transaction 'because it went wrong', call the helpline first.",
  },
  {
    icon: "\ud83d\udc65",
    title: "Distraction attacks",
    body: "Stay alert when multiple customers approach at once — it is a known tactic.",
  },
  {
    icon: "\ud83d\udcf1",
    title: "SIM swap fraud",
    body: "Report suspicious agent SIM activity immediately. Fraudsters clone SIMs to intercept OTPs.",
  },
  {
    icon: "\ud83c\udfe6",
    title: "Fake network officers",
    body: "Real officers carry IDs and never ask for cash, gifts, or access to your phone.",
  },
  {
    icon: "\u26a0\ufe0f",
    title: "Over-payment trick",
    body: "Customer 'accidentally' overpays then asks for a refund. Verify via SMS first.",
  },
];

// ── Storage helpers ────────────────────────────────────────────────────────────
const LS = {
  get: (k, def = null) => {
    try {
      const v = localStorage.getItem(k);
      return v !== null ? JSON.parse(v) : def;
    } catch (e) {
      return def;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

// ── Input ─────────────────────────────────────────────────────────────────────
function Inp({ style: st = {}, ...p }) {
  return html`<input
    style=${{
      width: "100%",
      border: "1.5px solid #e5e7eb",
      borderRadius: 12,
      padding: "13px 14px",
      fontSize: 15,
      color: "#111",
      outline: "none",
      fontFamily: "'Outfit',sans-serif",
      background: "#fff",
      ...st,
    }}
    onFocus=${(e) => (e.target.style.border = "1.5px solid #111")}
    onBlur=${(e) => (e.target.style.border = "1.5px solid #e5e7eb")}
    ...${p}
  />`;
}

// ── PDF Generator ─────────────────────────────────────────────────────────────
function generateClosingPDF(d) {
  const {
    agentName,
    agentBranch,
    cashT,
    floatT,
    debT,
    credT,
    grand,
    wcVal,
    shortage,
    dens,
    floats,
    debs,
    creds,
    dNotes,
    dateLabel,
  } = d;
  const surplusLabel = shortage >= 0 ? "SURPLUS" : "SHORTAGE";
  const surplusColor = shortage >= 0 ? "#10b981" : "#ef4444";
  const win = window.open("", "_blank", "width=820,height=950");
  if (!win) {
    alert("Please allow popups for PDF export.");
    return;
  }
  win.document.write(`<!DOCTYPE html><html><head>
    <title>Closing Report</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{font-family:Arial,sans-serif;background:#fff;color:#111;padding:28px 32px;font-size:13px;line-height:1.5;}
      h1{font-size:20px;font-weight:900;margin-bottom:2px;}
      .sub{color:#6b7280;font-size:12px;margin-bottom:20px;border-bottom:2px solid #f0f0f0;padding-bottom:12px;}
      h2{font-size:11px;font-weight:800;color:#374151;letter-spacing:.8px;margin:18px 0 7px;text-transform:uppercase;}
      table{width:100%;border-collapse:collapse;margin-bottom:6px;font-size:12px;}
      th{text-align:left;padding:6px 8px;font-size:10px;font-weight:800;color:#9ca3af;border-bottom:2px solid #f0f0f0;text-transform:uppercase;}
      td{padding:7px 8px;border-bottom:1px solid #f3f4f6;}
      .tr td{font-weight:800;background:#f8f9fa;}
      .box{background:#0f1923;color:#fff;border-radius:10px;padding:16px;margin:14px 0;}
      .row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #1e2d3d;font-size:13px;}
      .row:last-child{border:none;}
      .big{font-size:17px;font-weight:900;}
      .disc{margin-top:20px;padding:12px 16px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:11px;color:#78350f;}
      .footer{margin-top:20px;text-align:center;color:#9ca3af;font-size:10px;border-top:1px solid #f0f0f0;padding-top:10px;}
      @media print{body{padding:12px 16px;}}
    </style>
  </head><body>
    <h1>Fidel App — Day Closing Report</h1>
    <div class="sub">${agentName || "Agent"} · ${
    agentBranch || ""
  } · ${dateLabel}</div>

    <h2>Cash Count</h2>
    <table>
      <thead><tr><th>Denomination</th><th style="text-align:center">Qty</th><th style="text-align:right">Total</th></tr></thead>
      <tbody>${
        dens
          .filter((x) => x.qty > 0)
          .map(
            (x) =>
              `<tr><td>${x.label}</td><td style="text-align:center">${
                x.qty
              }</td><td style="text-align:right">${GHS(
                x.qty * x.value
              )}</td></tr>`
          )
          .join("") ||
        '<tr><td colspan="3" style="color:#9ca3af">None entered</td></tr>'
      }</tbody>
      <tfoot><tr class="tr"><td colspan="2">Cash on Hand</td><td style="text-align:right">${GHS(
        cashT
      )}</td></tr></tfoot>
    </table>

    <h2>Float Balances</h2>
    <table>
      <thead><tr><th>Network</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${floats
        .map(
          (f) =>
            `<tr><td>${f.network}</td><td style="text-align:right">${GHS(
              f.amount
            )}</td></tr>`
        )
        .join("")}</tbody>
      <tfoot><tr class="tr"><td>Total Float</td><td style="text-align:right">${GHS(
        floatT
      )}</td></tr></tfoot>
    </table>

    ${
      debs.length > 0
        ? `<h2>Debtors</h2><table>
      <thead><tr><th>Name</th><th>Note</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${debs
        .map(
          (x) =>
            `<tr><td>${x.name}</td><td style="color:#9ca3af">${
              x.note || "—"
            }</td><td style="text-align:right">${GHS(x.amount)}</td></tr>`
        )
        .join("")}</tbody>
      <tfoot><tr class="tr"><td colspan="2">Total</td><td style="text-align:right">${GHS(
        debT
      )}</td></tr></tfoot>
    </table>`
        : ""
    }

    ${
      creds.length > 0
        ? `<h2>Creditors</h2><table>
      <thead><tr><th>Name</th><th>Note</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${creds
        .map(
          (x) =>
            `<tr><td>${x.name}</td><td style="color:#9ca3af">${
              x.note || "—"
            }</td><td style="text-align:right">${GHS(x.amount)}</td></tr>`
        )
        .join("")}</tbody>
      <tfoot><tr class="tr"><td colspan="2">Total</td><td style="text-align:right">${GHS(
        credT
      )}</td></tr></tfoot>
    </table>`
        : ""
    }

    <h2>Closing Summary</h2>
    <div class="box">
      <div class="row"><span>Cash on Hand</span><span>${GHS(cashT)}</span></div>
      <div class="row"><span>+ Float</span><span>${GHS(floatT)}</span></div>
      <div class="row"><span>+ Debtors</span><span>${GHS(debT)}</span></div>
      <div class="row"><span>− Creditors</span><span>(${GHS(
        credT
      )})</span></div>
      <div class="row" style="border-top:1.5px solid #2d3d52;margin-top:4px;padding-top:10px">
        <span class="big" style="color:#fff">NET TOTAL</span>
        <span class="big" style="color:#4ade80">${GHS(grand)}</span>
      </div>
      <div class="row"><span style="color:#9ca3af">CAPITAL</span><span style="color:#fff;font-weight:800">${
        wcVal > 0 ? GHS(wcVal) : "—"
      }</span></div>
      ${
        wcVal > 0
          ? `<div class="row" style="border-top:1.5px solid #2d3d52;margin-top:4px;padding-top:10px">
        <span class="big" style="color:${surplusColor}">${surplusLabel}</span>
        <span class="big" style="color:${surplusColor}">${
              shortage >= 0 ? "+" : ""
            }${GHS(shortage)}</span>
      </div>`
          : ""
      }
    </div>

    ${
      dNotes
        ? `<h2>Notes</h2><p style="color:#374151;line-height:1.7;font-size:13px">${dNotes}</p>`
        : ""
    }
    <div class="disc">⚠️ This app is for record-keeping purposes only and does not interact with mobile money services.</div>
    <div class="footer">Generated by Fidel App · ${dateLabel}</div>
  </body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 700);
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ shortage, wcVal }) {
  if (!wcVal) return null;
  const balanced = Math.abs(shortage) < 0.01;
  const surplus = shortage > 0.01;
  const cfg = balanced
    ? {
        icon: "✅",
        label: "Balanced",
        color: "#10b981",
        bg: "#ecfdf5",
        border: "#6ee7b7",
      }
    : surplus
    ? {
        icon: "⚠️",
        label: `Excess ${GHS(shortage)}`,
        color: "#f59e0b",
        bg: "#fffbeb",
        border: "#fde68a",
      }
    : {
        icon: "❌",
        label: `Short ${GHS(Math.abs(shortage))}`,
        color: "#ef4444",
        bg: "#fef2f2",
        border: "#fca5a5",
      };

  return html`<div
    style=${{
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "13px 16px",
      background: cfg.bg,
      border: `1.5px solid ${cfg.border}`,
      borderRadius: 14,
      marginBottom: 14,
    }}
  >
    <span style=${{ fontSize: 22 }}>${cfg.icon}</span>
    <div>
      <div style=${{ fontSize: 13, fontWeight: 800, color: cfg.color }}>
        ${cfg.label}
      </div>
      <div style=${{ fontSize: 11, color: "#9ca3af" }}>
        ${balanced
          ? "All figures match"
          : surplus
          ? "You have more than expected"
          : "Cash is short"}
      </div>
    </div>
  </div>`;
}

// ── History Screen ─────────────────────────────────────────────────────────────
function HistoryScreen({ records, onViewRecord }) {
  const [search, setSearch] = useState("");

  const filtered = records
    .filter(
      (r) =>
        !search ||
        r.dateKey.includes(search) ||
        (r.agentName || "").toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const thisWeekTotal = (() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - now.getDay() + 1);
    monday.setHours(0, 0, 0, 0);
    return filtered
      .filter((r) => new Date(r.dateKey + "T00:00:00") >= monday)
      .reduce((s, r) => s + (r.grand || 0), 0);
  })();

  return html`<div style=${{ paddingTop: 18 }}>
    ${records.length > 0 &&
    html`<div
      style=${{
        background: "#0f1923",
        borderRadius: 18,
        padding: 18,
        marginBottom: 14,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div>
        <div
          style=${{
            fontSize: 10,
            color: "#4b5563",
            fontWeight: 800,
            letterSpacing: 1,
          }}
        >
          THIS WEEK'S NET
        </div>
        <div
          style=${{
            fontSize: 24,
            fontWeight: 900,
            color: "#4ade80",
            marginTop: 2,
          }}
        >
          ${GHS(thisWeekTotal)}
        </div>
      </div>
      <div style=${{ textAlign: "right" }}>
        <div
          style=${{
            fontSize: 10,
            color: "#4b5563",
            fontWeight: 800,
            letterSpacing: 1,
          }}
        >
          RECORDS
        </div>
        <div
          style=${{
            fontSize: 24,
            fontWeight: 900,
            color: "#f59e0b",
            marginTop: 2,
          }}
        >
          ${records.length}
        </div>
      </div>
    </div>`}

    <div
      style=${{
        background: "#fff",
        borderRadius: 14,
        padding: "10px 14px",
        marginBottom: 14,
        border: "1.5px solid #e5e7eb",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <span style=${{ fontSize: 16, color: "#9ca3af" }}>🔍</span>
      <input
        placeholder="Search by date (YYYY-MM-DD) or name…"
        value=${search}
        onInput=${(e) => setSearch(e.target.value)}
        style=${{
          border: "none",
          outline: "none",
          flex: 1,
          fontFamily: "Outfit",
          fontSize: 13,
          color: "#111",
          background: "transparent",
        }}
      />
      ${search &&
      html`<button
        onClick=${() => setSearch("")}
        style=${{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#9ca3af",
          fontSize: 16,
        }}
      >
        ✕
      </button>`}
    </div>

    ${filtered.length === 0
      ? html`<div
          style=${{
            textAlign: "center",
            padding: "48px 24px",
            color: "#9ca3af",
          }}
        >
          <div style=${{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style=${{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
            ${records.length === 0 ? "No records yet" : "No results found"}
          </div>
          <div style=${{ fontSize: 12 }}>
            ${records.length === 0
              ? "Close your first day to start your log"
              : "Try a different search"}
          </div>
        </div>`
      : filtered.map(
          (r) => html` <div
            key=${r.dateKey}
            onClick=${() => onViewRecord(r)}
            style=${{
              background: "#fff",
              borderRadius: 18,
              padding: "16px 18px",
              marginBottom: 10,
              boxShadow: "0 1px 6px rgba(0,0,0,.06)",
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
            class="rhov"
          >
            <div>
              <div style=${{ fontSize: 13, fontWeight: 800, color: "#111" }}>
                ${shortDate(r.dateKey)}
              </div>
              ${r.agentName &&
              html`<div
                style=${{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}
              >
                ${r.agentName}${r.agentBranch ? " · " + r.agentBranch : ""}
              </div>`}
              ${r.dNotes &&
              html`<div
                style=${{
                  fontSize: 11,
                  color: "#6b7280",
                  marginTop: 3,
                  fontStyle: "italic",
                }}
              >
                "${r.dNotes.slice(0, 50)}${r.dNotes.length > 50 ? "…" : ""}"
              </div>`}
            </div>
            <div style=${{ textAlign: "right" }}>
              <div style=${{ fontSize: 16, fontWeight: 900, color: "#111" }}>
                ${GHS(r.grand)}
              </div>
              ${r.wcVal > 0 &&
              html`<div
                style=${{
                  fontSize: 11,
                  fontWeight: 800,
                  marginTop: 3,
                  color: r.shortage >= 0 ? "#10b981" : "#ef4444",
                }}
              >
                ${r.shortage >= 0 ? "+" : ""}${GHS(r.shortage)}
              </div>`}
              <div style=${{ fontSize: 10, color: "#9ca3af", marginTop: 2 }}>
                tap to view →
              </div>
            </div>
          </div>`
        )}
  </div>`;
}

// ── Record Detail Modal ────────────────────────────────────────────────────────
function RecordModal({ record: r, onClose, onExport }) {
  if (!r) return null;
  const surplus = r.shortage >= 0;
  return html`<div
    style=${{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.6)",
      zIndex: 500,
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "center",
    }}
    onClick=${onClose}
  >
    <div
      style=${{
        background: "#f0f2f5",
        borderRadius: "24px 24px 0 0",
        width: "100%",
        maxWidth: 430,
        maxHeight: "88vh",
        overflowY: "auto",
        padding: "0 0 32px",
      }}
      onClick=${(e) => e.stopPropagation()}
    >
      <div
        style=${{
          padding: "20px 20px 16px",
          background: "#0f1923",
          borderRadius: "24px 24px 0 0",
        }}
      >
        <div
          style=${{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div
              style=${{
                fontSize: 10,
                color: "#4b5563",
                fontWeight: 800,
                letterSpacing: 1,
              }}
            >
              RECORD
            </div>
            <div style=${{ fontSize: 17, fontWeight: 900, color: "#fff" }}>
              ${shortDate(r.dateKey)}
            </div>
            ${r.agentName &&
            html`<div style=${{ fontSize: 12, color: "#4b5563" }}>
              ${r.agentName}
            </div>`}
          </div>
          <button
            onClick=${onClose}
            style=${{
              background: "#1a2535",
              border: "none",
              borderRadius: 10,
              padding: "8px 12px",
              color: "#9ca3af",
              fontFamily: "Outfit",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ✕ Close
          </button>
        </div>
      </div>
      <div style=${{ padding: "16px 16px 0" }}>
        <div
          style=${{
            background: "#0f1923",
            borderRadius: 18,
            padding: 18,
            marginBottom: 14,
          }}
        >
          ${[
            { l: "Cash on Hand", v: GHS(r.cashT), c: "#4ade80" },
            { l: "+ Float", v: GHS(r.floatT), c: "#60a5fa" },
            { l: "+ Debtors", v: GHS(r.debT), c: "#fbbf24" },
            { l: "− Creditors", v: "(" + GHS(r.credT) + ")", c: "#f87171" },
            {
              l: "NET TOTAL",
              v: GHS(r.grand),
              c: "#4ade80",
              big: true,
              bold: true,
            },
            ...(r.wcVal > 0
              ? [
                  { l: "CAPITAL", v: GHS(r.wcVal), c: "#fff", bold: true },
                  {
                    l: surplus ? "SURPLUS" : "SHORTAGE",
                    v: (surplus ? "+" : "") + GHS(r.shortage),
                    c: surplus ? "#4ade80" : "#f87171",
                    big: true,
                    bold: true,
                  },
                ]
              : []),
          ].map(
            (row) => html` <div
              key=${row.l}
              style=${{
                display: "flex",
                justifyContent: "space-between",
                padding: "8px 0",
                borderBottom: "1px solid #1a2535",
              }}
            >
              <span
                style=${{
                  fontSize: row.big ? 14 : 12,
                  color: row.bold ? "#9ca3af" : "#6b7280",
                  fontWeight: row.bold ? 800 : 400,
                }}
                >${row.l}</span
              >
              <span
                style=${{
                  fontSize: row.big ? 17 : 13,
                  fontWeight: 800,
                  color: row.c,
                }}
                >${row.v}</span
              >
            </div>`
          )}
        </div>

        ${r.dens &&
        r.dens.filter((d) => d.qty > 0).length > 0 &&
        html` <div
          style=${{
            background: "#fff",
            borderRadius: 16,
            padding: 16,
            marginBottom: 14,
          }}
        >
          <div
            style=${{
              fontSize: 12,
              fontWeight: 800,
              color: "#111",
              marginBottom: 10,
            }}
          >
            💵 Cash Count
          </div>
          ${r.dens
            .filter((d) => d.qty > 0)
            .map(
              (d) => html` <div
                key=${d.label}
                style=${{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "5px 0",
                  borderBottom: "1px solid #f3f4f6",
                  fontSize: 13,
                }}
              >
                <span style=${{ color: "#374151" }}>${d.label} × ${d.qty}</span>
                <span style=${{ fontWeight: 700 }}
                  >${GHS(d.qty * d.value)}</span
                >
              </div>`
            )}
        </div>`}
        ${r.floats &&
        html` <div
          style=${{
            background: "#fff",
            borderRadius: 16,
            padding: 16,
            marginBottom: 14,
          }}
        >
          <div
            style=${{
              fontSize: 12,
              fontWeight: 800,
              color: "#111",
              marginBottom: 10,
            }}
          >
            📱 Float
          </div>
          ${r.floats.map(
            (f) => html` <div
              key=${f.network}
              style=${{
                display: "flex",
                justifyContent: "space-between",
                padding: "5px 0",
                borderBottom: "1px solid #f3f4f6",
                fontSize: 13,
              }}
            >
              <span style=${{ color: "#374151" }}>${f.network}</span>
              <span style=${{ fontWeight: 700 }}>${GHS(f.amount)}</span>
            </div>`
          )}
        </div>`}
        ${r.dNotes &&
        html` <div
          style=${{
            background: "#fffbeb",
            border: "1.5px solid #fde68a",
            borderRadius: 14,
            padding: "12px 14px",
            marginBottom: 14,
          }}
        >
          <div
            style=${{
              fontSize: 11,
              fontWeight: 800,
              color: "#78350f",
              marginBottom: 4,
            }}
          >
            📝 NOTES
          </div>
          <div style=${{ fontSize: 13, color: "#78350f", lineHeight: "1.6" }}>
            ${r.dNotes}
          </div>
        </div>`}

        <button
          onClick=${() => onExport(r)}
          style=${{
            width: "100%",
            background: "#0f1923",
            color: "#f59e0b",
            border: "1.5px solid #f59e0b33",
            borderRadius: 14,
            padding: "14px",
            fontFamily: "Outfit",
            fontWeight: 800,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          📄 Export PDF
        </button>
      </div>
    </div>
  </div>`;
}

// ── Coming Soon Tab ────────────────────────────────────────────────────────────
function ComingSoonScreen() {
  const features = [
    {
      icon: "📊",
      title: "Transaction Log",
      desc: "Log every Cash In, Cash Out, Airtime & Pay To with auto commission.",
      eta: "Soon",
    },
    {
      icon: "📈",
      title: "Weekly Analytics",
      desc: "Charts showing your busiest days, top transaction types, and commission trends.",
      eta: "Soon",
    },
    {
      icon: "👥",
      title: "Multi-Agent Mode",
      desc: "Kiosk owners can manage multiple agents, compare performance, and view combined reports.",
      eta: "Coming",
    },
    {
      icon: "🔄",
      title: "Cloud Backup & Sync",
      desc: "Securely back up your records and access them on any device.",
      eta: "Coming",
    },
    {
      icon: "💬",
      title: "WhatsApp Share",
      desc: "Send your daily closing summary directly to your supervisor or yourself via WhatsApp.",
      eta: "Coming",
    },
    {
      icon: "🔔",
      title: "Closing Reminders",
      desc: "Get a daily notification reminding you to close your books before end of day.",
      eta: "Soon",
    },
    {
      icon: "💰",
      title: "Commission Tracker",
      desc: "Track your accumulated commission over weeks and months. Set targets.",
      eta: "Coming",
    },
    {
      icon: "🏦",
      title: "Float Management",
      desc: "Get alerts when your float for any network drops below your set minimum.",
      eta: "Coming",
    },
  ];

  return html`<div style=${{ paddingTop: 18 }}>
    <div
      style=${{
        background: "linear-gradient(135deg,#1a2535,#0f1923)",
        borderRadius: 20,
        padding: "20px 18px",
        marginBottom: 18,
        textAlign: "center",
      }}
    >
      <div style=${{ fontSize: 32, marginBottom: 8 }}>🚀</div>
      <div
        style=${{
          fontSize: 17,
          fontWeight: 900,
          color: "#fff",
          marginBottom: 6,
        }}
      >
        More Features Loading…
      </div>
      <div style=${{ fontSize: 12, color: "#6b7280", lineHeight: "1.6" }}>
        Fidel is being built with MoMo agents in mind. These features are on the
        way — designed for Ghana's real agents.
      </div>
    </div>

    ${features.map(
      (f) => html` <div
        key=${f.title}
        style=${{
          background: "#fff",
          borderRadius: 16,
          padding: "15px 16px",
          marginBottom: 10,
          display: "flex",
          gap: 14,
          alignItems: "flex-start",
          boxShadow: "0 1px 6px rgba(0,0,0,.06)",
          opacity: 0.85,
        }}
      >
        <div style=${{ fontSize: 26, flexShrink: 0, marginTop: 2 }}>
          ${f.icon}
        </div>
        <div style=${{ flex: 1 }}>
          <div
            style=${{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 4,
            }}
          >
            <div style=${{ fontSize: 14, fontWeight: 800, color: "#111" }}>
              ${f.title}
            </div>
            <span
              style=${{
                fontSize: 9,
                fontWeight: 800,
                padding: "3px 8px",
                borderRadius: 100,
                background: f.eta === "Soon" ? "#ecfdf5" : "#f0f9ff",
                color: f.eta === "Soon" ? "#059669" : "#0284c7",
                letterSpacing: 0.5,
              }}
              >${f.eta.toUpperCase()}</span
            >
          </div>
          <div style=${{ fontSize: 12, color: "#6b7280", lineHeight: "1.5" }}>
            ${f.desc}
          </div>
        </div>
      </div>`
    )}

    <div
      style=${{
        background: "#fffbeb",
        border: "1.5px solid #fde68a",
        borderRadius: 14,
        padding: "12px 14px",
        marginTop: 6,
        marginBottom: 14,
      }}
    >
      <div
        style=${{
          fontSize: 12,
          fontWeight: 800,
          color: "#78350f",
          marginBottom: 4,
        }}
      >
        💡 Got a feature idea?
      </div>
      <div style=${{ fontSize: 12, color: "#92400e" }}>
        Let your Fidel agent know. We build what agents actually need.
      </div>
    </div>
  </div>`;
}

// ── Auth helpers ──────────────────────────────────────────────────────────────
const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

const getUsers = () => LS.get("fidel_users", []);
const getOrgs = () => LS.get("fidel_orgs", []);
const saveUsers = (u) => LS.set("fidel_users", u);
const saveOrgs = (o) => LS.set("fidel_orgs", o);

// ── WhatsApp share helper ─────────────────────────────────────────────────────
function shareWhatsApp(record) {
  const surplus = record.shortage >= 0;
  const lines = [
    "*FIDEL — Day Closing Report*",
    record.agentName
      ? `Agent: ${record.agentName}${
          record.agentBranch ? " · " + record.agentBranch : ""
        }`
      : "",
    `Date: ${record.dateLabel || record.dateKey}`,
    "",
    `💵 Cash on Hand: ${GHS(record.cashT)}`,
    `📱 Float: ${GHS(record.floatT)}`,
    record.debT > 0 ? `👤 Debtors: ${GHS(record.debT)}` : "",
    record.credT > 0 ? `🏦 Creditors: ${GHS(record.credT)}` : "",
    "",
    `*NET TOTAL: ${GHS(record.grand)}*`,
    record.wcVal > 0 ? `Capital: ${GHS(record.wcVal)}` : "",
    record.wcVal > 0
      ? `*${surplus ? "SURPLUS" : "SHORTAGE"}: ${surplus ? "+" : ""}${GHS(
          record.shortage
        )}*`
      : "",
    record.dNotes ? `\nNotes: ${record.dNotes}` : "",
    "",
    "_This app is for record-keeping only and does not interact with mobile money services._",
  ]
    .filter(Boolean)
    .join("\n");
  const url = "https://wa.me/?text=" + encodeURIComponent(lines);
  window.open(url, "_blank");
}

// ── Auth form sub-components (defined outside to prevent remount on re-render) ──
function AuthField({ label, value, onInput, placeholder, type = "text" }) {
  return html`<div style=${{ marginBottom: 12 }}>
    <div
      style=${{
        fontSize: 11,
        fontWeight: 800,
        color: "#374151",
        marginBottom: 5,
        letterSpacing: 0.5,
      }}
    >
      ${label}
    </div>
    <input
      type=${type}
      value=${value}
      onInput=${onInput}
      placeholder=${placeholder}
      style=${{
        width: "100%",
        border: "1.5px solid #e5e7eb",
        borderRadius: 12,
        padding: "13px 14px",
        fontSize: 15,
        color: "#111",
        outline: "none",
        fontFamily: "Outfit",
        background: "#f8f9fa",
        boxSizing: "border-box",
      }}
      onFocus=${(e) => (e.target.style.border = "1.5px solid #0f1923")}
      onBlur=${(e) => (e.target.style.border = "1.5px solid #e5e7eb")}
    />
  </div>`;
}

function AuthCard({ children, title, sub, err }) {
  return html`<div style=${{ padding: "0 24px 32px" }}>
    <div style=${{ marginBottom: 24 }}>
      <div style=${{ fontSize: 22, fontWeight: 900, color: "#111" }}>
        ${title}
      </div>
      ${sub &&
      html`<div style=${{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
        ${sub}
      </div>`}
    </div>
    ${children}
    ${err &&
    html`<div
      style=${{
        background: "#fef2f2",
        border: "1.5px solid #fca5a5",
        borderRadius: 12,
        padding: "10px 14px",
        fontSize: 13,
        color: "#dc2626",
        fontWeight: 600,
        marginTop: 12,
      }}
    >
      ${err}
    </div>`}
  </div>`;
}

function AuthBtn({ onClick, children, secondary }) {
  return html`<button
    onClick=${onClick}
    style=${{
      width: "100%",
      background: secondary ? "#f3f4f6" : "#0f1923",
      color: secondary ? "#111" : "#fff",
      border: "none",
      borderRadius: 14,
      padding: "15px",
      fontFamily: "Outfit",
      fontWeight: 900,
      fontSize: 15,
      cursor: "pointer",
      marginTop: 8,
    }}
  >
    ${children}
  </button>`;
}

function AuthBack({ onClick }) {
  return html`<button
    onClick=${onClick}
    style=${{
      background: "none",
      border: "none",
      color: "#9ca3af",
      fontFamily: "Outfit",
      fontSize: 13,
      cursor: "pointer",
      marginBottom: 20,
      display: "flex",
      alignItems: "center",
      gap: 4,
    }}
  >
    ← Back
  </button>`;
}

// ── Login / Register Screen ───────────────────────────────────────────────────
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("welcome"); // welcome | login | reg-type | reg-ind | reg-org | join-org
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgCode, setOrgCode] = useState("");
  const [err, setErr] = useState("");

  const E = (msg) => {
    setErr(msg);
    setTimeout(() => setErr(""), 3000);
  };

  const doLogin = () => {
    const key = email.trim().toLowerCase();
    if (!key) return E("Enter your email address.");
    if (!key.includes("@")) return E("Please enter a valid email address.");
    const users = getUsers();
    let user = users.find((u) => u.email === key);
    if (!user) {
      // Auto-create on first login
      user = {
        id: "u_" + Date.now(),
        email: key,
        username: key,
        name: key.split("@")[0],
        type: "individual",
        branch: "",
        createdAt: new Date().toISOString(),
      };
      saveUsers([...users, user]);
    }
    onLogin(user);
  };

  const doRegisterIndividual = () => {
    if (!name) return E("Enter your full name.");
    if (!email) return E("Enter your email or username.");
    const users = getUsers();
    const key = email.trim().toLowerCase();
    if (users.find((u) => u.email === key || u.username === key))
      return E("Email/username already registered.");
    const user = {
      id: "u_" + Date.now(),
      name: name.trim(),
      email: key,
      username: key,
      type: "individual",
      branch: branch.trim(),
      createdAt: new Date().toISOString(),
    };
    saveUsers([...users, user]);
    onLogin(user);
  };

  const doRegisterOrg = () => {
    if (!orgName) return E("Enter your organisation name.");
    if (!name) return E("Enter your name (supervisor).");
    if (!email) return E("Enter your email or username.");
    const users = getUsers();
    const orgs = getOrgs();
    const key = email.trim().toLowerCase();
    if (users.find((u) => u.email === key || u.username === key))
      return E("Email/username already registered.");
    const code = genCode();
    const org = {
      id: "org_" + Date.now(),
      name: orgName.trim(),
      code,
      createdAt: new Date().toISOString(),
    };
    const user = {
      id: "u_" + Date.now(),
      name: name.trim(),
      email: key,
      username: key,
      type: "supervisor",
      orgId: org.id,
      orgName: org.name,
      orgCode: code,
      branch: branch.trim(),
      createdAt: new Date().toISOString(),
    };
    saveOrgs([...orgs, org]);
    saveUsers([...users, user]);
    onLogin(user);
  };

  const doJoinOrg = () => {
    if (!orgCode) return E("Enter your organisation code.");
    if (!name) return E("Enter your full name.");
    if (!email) return E("Enter your email or username.");
    const users = getUsers();
    const orgs = getOrgs();
    const key = email.trim().toLowerCase();
    const org = orgs.find((o) => o.code === orgCode.trim().toUpperCase());
    if (!org)
      return E("Organisation code not found. Check with your supervisor.");
    if (users.find((u) => u.email === key || u.username === key))
      return E("Email/username already registered.");
    const user = {
      id: "u_" + Date.now(),
      name: name.trim(),
      email: key,
      username: key,
      type: "agent",
      orgId: org.id,
      orgName: org.name,
      orgCode: orgCode.trim().toUpperCase(),
      branch: branch.trim(),
      createdAt: new Date().toISOString(),
    };
    saveUsers([...users, user]);
    onLogin(user);
  };

  // ── Welcome / Login (email only) ──
  return html` <div
    style=${{
      fontFamily: "Outfit,sans-serif",
      minHeight: "100vh",
      maxWidth: 430,
      margin: "0 auto",
      background: "#0f1923",
      display: "flex",
      flexDirection: "column",
    }}
  >
    <div
      style=${{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 32px 32px",
      }}
    >
      <div
        style=${{
          fontSize: 36,
          marginBottom: 8,
          fontWeight: 900,
          color: "#fff",
          marginBottom: 8,
          letterSpacing: -1,
        }}
      >
        Fidel
      </div>
      <div
        style=${{
          fontSize: 36,
          fontWeight: 900,
          color: "#fff",
          marginBottom: 8,
          letterSpacing: -1,
        }}
      >
        Pro
      </div>
      <div
        style=${{
          fontSize: 14,
          color: "#4b5563",
          textAlign: "center",
          lineHeight: 1.7,
          maxWidth: 260,
        }}
      >
        Your daily MoMo agent closing assistant.
      </div>
    </div>
    <div style=${{ padding: "0 24px 52px" }}>
      <div
        style=${{
          fontSize: 11,
          fontWeight: 800,
          color: "#374151",
          marginBottom: 8,
          letterSpacing: 0.5,
        }}
      >
        YOUR EMAIL ADDRESS
      </div>
      <input
        type="email"
        inputmode="email"
        autocomplete="email"
        placeholder="you@example.com"
        value=${email}
        onInput=${(e) => {
          setEmail(e.target.value);
          setErr("");
        }}
        style=${{
          width: "100%",
          background: "#1a2535",
          border: "1.5px solid #2d3d52",
          borderRadius: 14,
          padding: "16px",
          fontSize: 16,
          color: "#fff",
          fontFamily: "Outfit",
          outline: "none",
          boxSizing: "border-box",
          marginBottom: 12,
        }}
        onFocus=${(e) => (e.target.style.border = "1.5px solid #f59e0b")}
        onBlur=${(e) => (e.target.style.border = "1.5px solid #2d3d52")}
        onKeyDown=${(e) => e.key === "Enter" && doLogin()}
      />
      ${err &&
      html`<div
        style=${{
          background: "#fee2e2",
          borderRadius: 10,
          padding: "10px 14px",
          fontSize: 13,
          color: "#dc2626",
          fontWeight: 600,
          marginBottom: 10,
        }}
      >
        ${err}
      </div>`}
      <button
        onClick=${doLogin}
        style=${{
          width: "100%",
          background: "#f59e0b",
          color: "#0f1923",
          border: "none",
          borderRadius: 14,
          padding: "16px",
          fontFamily: "Outfit",
          fontWeight: 900,
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        Continue →
      </button>
      <div
        style=${{
          fontSize: 11,
          color: "#374151",
          textAlign: "center",
          marginTop: 16,
          lineHeight: 1.6,
        }}
      >
        Enter your email to sign in or get started.<br />No password needed.
      </div>
    </div>
  </div>`;
}

// ── App ───────────────────────────────────────────────────────────────────────
function App() {
  // ── Auth ──
  const [user, setUser] = useState(() => LS.get("fidel_session", null));

  const handleLogin = (u) => {
    LS.set("fidel_session", u);
    setUser(u);
  };
  const handleLogout = () => {
    LS.set("fidel_session", null);
    setUser(null);
  };

  if (!user) return html`<${AuthScreen} onLogin=${handleLogin} />`;

  const agentName = user.name || "";
  const agentBranch = user.branch || "";

  const [tab, setTab] = useState("Close");
  const [toast, setToast] = useState(null);
  const [closed, setClosed] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);

  // Records (daily log)
  const [records, setRecords] = useState(() => LS.get("fidel_records_v2", []));

  // Close day state
  const [wc, setWc] = useState("");
  const [dens, setDens] = useState(DENOMS.map((d) => ({ ...d, qty: 0 })));
  const [dNotes, setDNotes] = useState("");
  const [floats, setFloats] = useState(
    NETS.map((n, i) => ({ id: "f" + i, network: n, amount: 0 }))
  );
  const [debs, setDebs] = useState([]);
  const [creds, setCreds] = useState([]);
  const [nd, setNd] = useState({ name: "", amount: "", note: "" });
  const [nc, setNc] = useState({ name: "", amount: "", note: "" });

  const pop = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Derived totals
  const cashT = dens.reduce((s, d) => s + d.qty * d.value, 0);
  const floatT = floats.reduce((s, f) => s + parseFloat(f.amount || 0), 0);
  const debT = debs.reduce((s, d) => s + parseFloat(d.amount || 0), 0);
  const credT = creds.reduce((s, c) => s + parseFloat(c.amount || 0), 0);
  const grand = cashT + floatT + debT - credT;
  const wcVal = parseFloat(wc) || 0;
  const shortage = grand - wcVal;

  const today_tip = TIPS[new Date().getDay() % TIPS.length];

  const doCloseDay = () => {
    const key = todayKey();
    const record = {
      dateKey: key,
      dateLabel: todayLabel(),
      agentName,
      agentBranch,
      cashT,
      floatT,
      debT,
      credT,
      grand,
      wcVal,
      shortage,
      dens: dens.map((d) => ({ ...d })),
      floats: floats.map((f) => ({ ...f })),
      debs: debs.map((d) => ({ ...d })),
      creds: creds.map((c) => ({ ...c })),
      dNotes,
      closedAt: new Date().toISOString(),
    };
    const updated = [record, ...records.filter((r) => r.dateKey !== key)];
    setRecords(updated);
    LS.set("fidel_records_v2", updated);
    setClosed(true);
    pop("Day closed & saved! ✓");
  };

  const NAV = [
    { id: "Close", ic: "📋", label: "Close" },
    { id: "History", ic: "📅", label: "History" },
    { id: "Alerts", ic: "🚨", label: "Alerts" },
    { id: "More", ic: "⭐", label: "More" },
  ];

  const s = (o) => o;

  return html`<div
    style=${s({
      fontFamily: "'Outfit',sans-serif",
      background: "#f0f2f5",
      minHeight: "100vh",
      maxWidth: 430,
      margin: "0 auto",
      paddingBottom: 88,
    })}
  >
    ${toast &&
    html`<div
      class="toast-anim"
      style=${s({
        position: "fixed",
        top: 20,
        left: "50%",
        transform: "translateX(-50%)",
        background: toast.type === "err" ? "#dc2626" : "#111",
        color: "#fff",
        padding: "11px 22px",
        borderRadius: 100,
        fontSize: 13,
        fontWeight: 700,
        zIndex: 9999,
        whiteSpace: "nowrap",
        boxShadow: "0 6px 24px rgba(0,0,0,.25)",
        pointerEvents: "none",
      })}
    >
      ${toast.type === "err" ? "\u26a0 " : "\u2713 "}${toast.msg}
    </div>`}
    ${viewRecord &&
    html`<${RecordModal}
      record=${viewRecord}
      onClose=${() => setViewRecord(null)}
      onExport=${(r) => {
        generateClosingPDF({ ...r });
        setViewRecord(null);
      }}
    />`}

    <!-- Page title bar -->
    <div style=${s({ background: "#0f1923", padding: "52px 20px 16px" })}>
      <div
        style=${s({
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 4,
        })}
      >
        <div>
          <div
            style=${s({
              fontSize: 10,
              color: "#4b5563",
              fontWeight: 800,
              letterSpacing: 1,
            })}
          >
            FIDEL
          </div>
          <div
            style=${s({
              fontSize: 22,
              fontWeight: 900,
              color: "#fff",
              marginTop: 2,
            })}
          >
            ${tab === "Close"
              ? "Day Closing"
              : tab === "History"
              ? "Daily Log"
              : tab === "Alerts"
              ? "Fraud Alerts"
              : "Coming Soon"}
          </div>
        </div>
        <div style=${s({ textAlign: "right" })}>
          <div style=${s({ fontSize: 13, fontWeight: 800, color: "#fff" })}>
            ${agentName}
          </div>
          <div style=${s({ fontSize: 11, color: "#4b5563" })}>
            ${user.orgName || (user.type === "individual" ? "Individual" : "")}
          </div>
          <button
            onClick=${handleLogout}
            style=${s({
              marginTop: 4,
              background: "none",
              border: "1px solid #2d3d52",
              borderRadius: 8,
              padding: "3px 10px",
              color: "#4b5563",
              fontFamily: "Outfit",
              fontSize: 10,
              fontWeight: 700,
              cursor: "pointer",
            })}
          >
            Sign out
          </button>
        </div>
      </div>
      ${user.type === "supervisor" &&
      html` <div
        style=${s({
          background: "#1a2535",
          borderRadius: 10,
          padding: "8px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 8,
        })}
      >
        <div>
          <div
            style=${s({
              fontSize: 9,
              color: "#4b5563",
              fontWeight: 800,
              letterSpacing: 1,
            })}
          >
            ORG CODE — SHARE WITH AGENTS
          </div>
          <div
            style=${s({
              fontSize: 18,
              fontWeight: 900,
              color: "#f59e0b",
              letterSpacing: 3,
            })}
          >
            ${user.orgCode}
          </div>
        </div>
        <button
          onClick=${() => {
            navigator.clipboard?.writeText(user.orgCode);
            pop("Code copied!");
          }}
          style=${s({
            background: "#f59e0b22",
            border: "1px solid #f59e0b44",
            borderRadius: 8,
            padding: "6px 12px",
            color: "#f59e0b",
            fontFamily: "Outfit",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
          })}
        >
          Copy
        </button>
      </div>`}
    </div>

    <div class="fade" key=${tab} style=${s({ padding: "0 14px" })}>
      <!-- ── CLOSE DAY ── -->
      ${tab === "Close" &&
      html`<div style=${s({ paddingTop: 18 })}>
        ${closed
          ? html`<div>
              <div
                style=${s({
                  background: "#fff",
                  borderRadius: 20,
                  padding: "32px 24px",
                  textAlign: "center",
                  boxShadow: "0 1px 6px rgba(0,0,0,.06)",
                  marginBottom: 14,
                })}
              >
                <div style=${s({ fontSize: 52, marginBottom: 12 })}>
                  &#9989;
                </div>
                <div
                  style=${s({
                    fontSize: 22,
                    fontWeight: 800,
                    color: "#111",
                    marginBottom: 6,
                  })}
                >
                  Day Closed & Saved
                </div>
                <div
                  style=${s({
                    fontSize: 13,
                    color: "#6b7280",
                    marginBottom: 20,
                  })}
                >
                  Record saved to your Daily Log.
                </div>
                <div
                  style=${s({
                    background: "#0f1923",
                    borderRadius: 14,
                    padding: 18,
                    textAlign: "left",
                    marginBottom: 16,
                  })}
                >
                  ${[
                    { l: "Cash on Hand", v: GHS(cashT), c: "#4ade80" },
                    { l: "+ Float", v: GHS(floatT), c: "#60a5fa" },
                    { l: "+ Debtors", v: GHS(debT), c: "#fbbf24" },
                    {
                      l: "\u2212 Creditors",
                      v: "(" + GHS(credT) + ")",
                      c: "#f87171",
                    },
                    {
                      l: "NET TOTAL",
                      v: GHS(grand),
                      c: "#4ade80",
                      b: true,
                      big: true,
                    },
                    {
                      l: "CAPITAL",
                      v: wcVal > 0 ? GHS(wcVal) : "—",
                      c: "#fff",
                      b: true,
                    },
                    ...(wcVal > 0
                      ? [
                          {
                            l: shortage >= 0 ? "SURPLUS" : "SHORTAGE",
                            v: (shortage >= 0 ? "+" : "") + GHS(shortage),
                            c: shortage >= 0 ? "#4ade80" : "#f87171",
                            b: true,
                            big: true,
                          },
                        ]
                      : []),
                  ].map(
                    (r) => html` <div
                      key=${r.l}
                      style=${s({
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "8px 0",
                        borderBottom: "1px solid #1a2535",
                      })}
                    >
                      <span
                        style=${s({
                          fontSize: r.big ? 15 : 13,
                          color: r.b ? "#fff" : "#6b7280",
                          fontWeight: r.b ? 800 : 400,
                        })}
                        >${r.l}</span
                      >
                      <span
                        style=${s({
                          fontSize: r.big ? 18 : 13,
                          fontWeight: 800,
                          color: r.c,
                        })}
                        >${r.v}</span
                      >
                    </div>`
                  )}
                </div>
                <div style=${s({ display: "flex", gap: 8, marginBottom: 8 })}>
                  <button
                    onClick=${() => {
                      setClosed(false);
                      setDens(DENOMS.map((d) => ({ ...d, qty: 0 })));
                      setFloats(
                        NETS.map((n, i) => ({
                          id: "f" + i,
                          network: n,
                          amount: 0,
                        }))
                      );
                      setDebs([]);
                      setCreds([]);
                      setWc("");
                      setDNotes("");
                    }}
                    style=${s({
                      flex: 1,
                      background: "#f3f4f6",
                      color: "#111",
                      border: "none",
                      borderRadius: 14,
                      padding: "13px",
                      fontFamily: "Outfit",
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: "pointer",
                    })}
                  >
                    New Day
                  </button>
                  <button
                    onClick=${() =>
                      generateClosingPDF({
                        agentName,
                        agentBranch,
                        cashT,
                        floatT,
                        debT,
                        credT,
                        grand,
                        wcVal,
                        shortage,
                        dens,
                        floats,
                        debs,
                        creds,
                        dNotes,
                        dateLabel: todayLabel(),
                      })}
                    style=${s({
                      flex: 1,
                      background: "#0f1923",
                      color: "#f59e0b",
                      border: "1.5px solid #f59e0b33",
                      borderRadius: 14,
                      padding: "13px",
                      fontFamily: "Outfit",
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: "pointer",
                    })}
                  >
                    📤 PDF
                  </button>
                </div>
                <button
                  onClick=${() =>
                    shareWhatsApp({
                      agentName,
                      agentBranch,
                      cashT,
                      floatT,
                      debT,
                      credT,
                      grand,
                      wcVal,
                      shortage,
                      dNotes,
                      dateLabel: todayLabel(),
                    })}
                  style=${s({
                    width: "100%",
                    background: "#25D366",
                    color: "#fff",
                    border: "none",
                    borderRadius: 14,
                    padding: "13px",
                    fontFamily: "Outfit",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                  })}
                >
                  💬 Share via WhatsApp
                </button>
              </div>
            </div>`
          : html`<div>
              <!-- Working capital -->
              <div
                style=${s({
                  background: "#fff",
                  borderRadius: 20,
                  padding: 20,
                  boxShadow: "0 1px 6px rgba(0,0,0,.06)",
                  marginBottom: 14,
                })}
              >
                <div
                  style=${s({
                    fontSize: 15,
                    fontWeight: 800,
                    color: "#111",
                    marginBottom: 4,
                  })}
                >
                  💼 Working Capital
                </div>
                <div
                  style=${s({
                    fontSize: 11,
                    color: "#9ca3af",
                    marginBottom: 12,
                  })}
                >
                  Enter today's starting capital to calculate surplus or
                  shortage.
                </div>
                <${Inp}
                  type="number"
                  min="0"
                  inputMode="decimal"
                  placeholder="e.g. 5000.00"
                  value=${wc}
                  onInput=${(e) => setWc(e.target.value)}
                  style=${{ fontSize: 22, fontWeight: 900 }}
                />
              </div>

              <!-- Cash count -->
              <div
                style=${s({
                  background: "#fff",
                  borderRadius: 20,
                  padding: 20,
                  boxShadow: "0 1px 6px rgba(0,0,0,.06)",
                  marginBottom: 14,
                })}
              >
                <div
                  style=${s({
                    fontSize: 15,
                    fontWeight: 800,
                    color: "#111",
                    marginBottom: 14,
                  })}
                >
                  💵 Cash Count
                </div>
                <table
                  style=${s({
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: 13,
                  })}
                >
                  <thead>
                    <tr style=${s({ borderBottom: "2px solid #f0f0f0" })}>
                      ${["Denom", "Qty", "Total"].map(
                        (hd) =>
                          html`<th
                            key=${hd}
                            style=${s({
                              textAlign: hd === "Denom" ? "left" : "center",
                              padding: "7px 6px",
                              fontSize: 10,
                              fontWeight: 800,
                              color: "#9ca3af",
                            })}
                          >
                            ${hd}
                          </th>`
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    ${dens.map(
                      (d, i) => html` <tr
                        key=${d.label + d.type + i}
                        style=${s({
                          borderBottom: "1px solid #f3f4f6",
                          background: i % 2 ? "#fafafa" : "#fff",
                        })}
                      >
                        <td style=${s({ padding: "9px 6px" })}>
                          <span
                            style=${s({
                              background:
                                d.type === "note" ? "#ecfdf5" : "#f5f3ff",
                              color: d.type === "note" ? "#059669" : "#7c3aed",
                              borderRadius: 5,
                              padding: "2px 6px",
                              fontSize: 9,
                              fontWeight: 800,
                            })}
                          >
                            ${d.type === "note" ? "NOTE" : "COIN"}
                          </span>
                          <span
                            style=${s({
                              marginLeft: 8,
                              fontWeight: 600,
                              color: "#374151",
                            })}
                            >${d.label}</span
                          >
                        </td>
                        <td style=${s({ padding: "6px", textAlign: "center" })}>
                          <input
                            type="number"
                            inputmode="numeric"
                            min="0"
                            value=${d.qty || ""}
                            placeholder="0"
                            onInput=${(e) =>
                              setDens((p) =>
                                p.map((x, j) =>
                                  j === i
                                    ? {
                                        ...x,
                                        qty: parseInt(e.target.value) || 0,
                                      }
                                    : x
                                )
                              )}
                            style=${s({
                              width: 54,
                              textAlign: "center",
                              border: "1.5px solid #e5e7eb",
                              borderRadius: 8,
                              padding: "6px 4px",
                              fontFamily: "Outfit",
                              fontSize: 14,
                              outline: "none",
                            })}
                          />
                        </td>
                        <td
                          style=${s({
                            padding: "9px 6px",
                            textAlign: "center",
                            fontFamily: "Outfit",
                            fontWeight: 700,
                            color: "#111",
                          })}
                        >
                          ${d.qty > 0 ? GHS(d.qty * d.value) : "\u2014"}
                        </td>
                      </tr>`
                    )}
                  </tbody>
                </table>
                <div
                  style=${s({
                    marginTop: 12,
                    padding: "11px 14px",
                    background: "#ecfdf5",
                    borderRadius: 12,
                    display: "flex",
                    justifyContent: "space-between",
                  })}
                >
                  <span
                    style=${s({
                      fontSize: 14,
                      fontWeight: 700,
                      color: "#059669",
                    })}
                    >Cash on Hand</span
                  >
                  <span
                    style=${s({
                      fontWeight: 900,
                      fontSize: 16,
                      color: "#059669",
                    })}
                    >${GHS(cashT)}</span
                  >
                </div>
                <textarea
                  value=${dNotes}
                  onInput=${(e) => setDNotes(e.target.value)}
                  placeholder="Notes / discrepancies..."
                  style=${s({
                    marginTop: 10,
                    width: "100%",
                    border: "1.5px solid #e5e7eb",
                    borderRadius: 12,
                    padding: "10px 12px",
                    fontSize: 13,
                    resize: "none",
                    minHeight: 60,
                    outline: "none",
                    fontFamily: "Outfit",
                  })}
                />
              </div>

              <!-- Float -->
              <div
                style=${s({
                  background: "#fff",
                  borderRadius: 20,
                  padding: 20,
                  boxShadow: "0 1px 6px rgba(0,0,0,.06)",
                  marginBottom: 14,
                })}
              >
                <div
                  style=${s({
                    fontSize: 15,
                    fontWeight: 800,
                    color: "#111",
                    marginBottom: 14,
                  })}
                >
                  📱 Float
                </div>
                ${floats.map((f) => {
                  const m = NM[f.network] || {};
                  return html`<div
                    key=${f.id}
                    style=${s({ display: "flex", gap: 8, marginBottom: 8 })}
                  >
                    <div
                      style=${s({
                        flex: 1,
                        background: m.bg || "#f8f9fa",
                        borderRadius: 12,
                        padding: "10px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      })}
                    >
                      <span
                        style=${s({
                          fontSize: 13,
                          fontWeight: 800,
                          color: m.text || "#111",
                        })}
                        >${f.network}</span
                      >
                      <input
                        type="number"
                        inputmode="decimal"
                        value=${f.amount || ""}
                        placeholder="0.00"
                        onInput=${(e) =>
                          setFloats((p) =>
                            p.map((x) =>
                              x.id === f.id
                                ? {
                                    ...x,
                                    amount: parseFloat(e.target.value) || 0,
                                  }
                                : x
                            )
                          )}
                        style=${s({
                          fontFamily: "Outfit",
                          fontSize: 15,
                          fontWeight: 800,
                          border: "none",
                          background: "transparent",
                          textAlign: "right",
                          width: 110,
                          outline: "none",
                          color: "#0284c7",
                        })}
                      />
                    </div>
                  </div>`;
                })}
                <div
                  style=${s({
                    marginTop: 8,
                    padding: "10px 14px",
                    background: "#f0f9ff",
                    borderRadius: 12,
                    display: "flex",
                    justifyContent: "space-between",
                  })}
                >
                  <span
                    style=${s({
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#0284c7",
                    })}
                    >Total Float</span
                  >
                  <span style=${s({ fontWeight: 900, color: "#0284c7" })}
                    >${GHS(floatT)}</span
                  >
                </div>
              </div>

              <!-- Debtors & Creditors -->
              ${[
                {
                  title: "\ud83d\udc64 Debtors",
                  items: debs,
                  setItems: setDebs,
                  nw: nd,
                  setNw: setNd,
                  color: "#ef4444",
                  bg: "#fef2f2",
                  prefix: "d",
                },
                {
                  title: "\ud83c\udfe6 Creditors",
                  items: creds,
                  setItems: setCreds,
                  nw: nc,
                  setNw: setNc,
                  color: "#8b5cf6",
                  bg: "#f5f3ff",
                  prefix: "cr",
                },
              ].map(
                (sec) => html` <div
                  key=${sec.title}
                  style=${s({
                    background: "#fff",
                    borderRadius: 20,
                    padding: 20,
                    boxShadow: "0 1px 6px rgba(0,0,0,.06)",
                    marginBottom: 14,
                  })}
                >
                  <div
                    style=${s({
                      fontSize: 15,
                      fontWeight: 800,
                      color: "#111",
                      marginBottom: 14,
                    })}
                  >
                    ${sec.title}
                  </div>
                  ${sec.items.map(
                    (d) => html` <div
                      key=${d.id}
                      style=${s({ display: "flex", gap: 8, marginBottom: 8 })}
                    >
                      <div
                        style=${s({
                          flex: 1,
                          background: "#f8f9fa",
                          borderRadius: 12,
                          padding: "10px 12px",
                        })}
                      >
                        <div
                          style=${s({
                            display: "flex",
                            justifyContent: "space-between",
                          })}
                        >
                          <span
                            style=${s({
                              fontSize: 13,
                              fontWeight: 700,
                              color: "#111",
                            })}
                            >${d.name}</span
                          >
                          <span
                            style=${s({
                              fontSize: 13,
                              fontWeight: 800,
                              color: sec.color,
                            })}
                            >${GHS(d.amount)}</span
                          >
                        </div>
                        ${d.note &&
                        html`<div
                          style=${s({
                            fontSize: 11,
                            color: "#9ca3af",
                            marginTop: 2,
                          })}
                        >
                          ${d.note}
                        </div>`}
                      </div>
                      <button
                        onClick=${() =>
                          sec.setItems((p) => p.filter((x) => x.id !== d.id))}
                        style=${s({
                          background: "#fef2f2",
                          border: "none",
                          borderRadius: 10,
                          padding: "9px 11px",
                          cursor: "pointer",
                          color: "#ef4444",
                          fontWeight: 800,
                        })}
                      >
                        ✕
                      </button>
                    </div>`
                  )}
                  <div style=${s({ display: "flex", gap: 6, marginTop: 8 })}>
                    <${Inp}
                      placeholder="Name"
                      value=${sec.nw.name}
                      onInput=${(e) =>
                        sec.setNw((d) => ({ ...d, name: e.target.value }))}
                      style=${{ flex: 1, fontSize: 13 }}
                    />
                    <${Inp}
                      type="number"
                      inputMode="decimal"
                      placeholder="Amount"
                      value=${sec.nw.amount}
                      onInput=${(e) =>
                        sec.setNw((d) => ({ ...d, amount: e.target.value }))}
                      style=${{ flex: 1, fontSize: 13 }}
                    />
                  </div>
                  <div style=${s({ display: "flex", gap: 6, marginTop: 6 })}>
                    <${Inp}
                      placeholder="Note (optional)"
                      value=${sec.nw.note}
                      onInput=${(e) =>
                        sec.setNw((d) => ({ ...d, note: e.target.value }))}
                      style=${{ flex: 1, fontSize: 13 }}
                    />
                    <button
                      onClick=${() => {
                        if (!sec.nw.name || !sec.nw.amount) return;
                        sec.setItems((p) => [
                          ...p,
                          {
                            ...sec.nw,
                            id: sec.prefix + Date.now(),
                            amount: parseFloat(sec.nw.amount),
                          },
                        ]);
                        sec.setNw({ name: "", amount: "", note: "" });
                      }}
                      style=${s({
                        background: "#f3f4f6",
                        color: "#111",
                        border: "1.5px solid #e5e7eb",
                        borderRadius: 12,
                        padding: "10px 14px",
                        fontFamily: "Outfit",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: 13,
                      })}
                    >
                      + Add
                    </button>
                  </div>
                  <div
                    style=${s({
                      marginTop: 10,
                      padding: "9px 14px",
                      background: sec.bg,
                      borderRadius: 12,
                      display: "flex",
                      justifyContent: "space-between",
                    })}
                  >
                    <span
                      style=${s({
                        fontSize: 13,
                        fontWeight: 700,
                        color: sec.color,
                      })}
                      >Total</span
                    >
                    <span style=${s({ fontWeight: 900, color: sec.color })}
                      >${GHS(
                        sec.items.reduce(
                          (sm, d) => sm + parseFloat(d.amount || 0),
                          0
                        )
                      )}</span
                    >
                  </div>
                </div>`
              )}

              <!-- Closing summary preview -->
              <div
                style=${s({
                  background: "#0f1923",
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 14,
                })}
              >
                <div
                  style=${s({
                    fontSize: 9,
                    color: "#4b5563",
                    fontWeight: 800,
                    letterSpacing: 1,
                    marginBottom: 12,
                  })}
                >
                  CLOSING TOTALS
                </div>
                ${[
                  { l: "Cash on Hand", v: GHS(cashT), c: "#4ade80" },
                  { l: "+ Float", v: GHS(floatT), c: "#60a5fa" },
                  { l: "+ Debtors", v: GHS(debT), c: "#fbbf24" },
                  {
                    l: "\u2212 Creditors",
                    v: "(" + GHS(credT) + ")",
                    c: "#f87171",
                  },
                ].map(
                  (r) => html` <div
                    key=${r.l}
                    style=${s({
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid #1a2535",
                    })}
                  >
                    <span style=${s({ fontSize: 12, color: "#6b7280" })}
                      >${r.l}</span
                    >
                    <span
                      style=${s({ fontSize: 12, fontWeight: 800, color: r.c })}
                      >${r.v}</span
                    >
                  </div>`
                )}
                <div
                  style=${s({
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 12,
                    paddingTop: 12,
                    borderTop: "1.5px solid #2d3d52",
                  })}
                >
                  <span
                    style=${s({ fontSize: 15, fontWeight: 900, color: "#fff" })}
                    >NET TOTAL</span
                  >
                  <span
                    style=${s({
                      fontSize: 20,
                      fontWeight: 900,
                      color: "#4ade80",
                    })}
                    >${GHS(grand)}</span
                  >
                </div>
                <div
                  style=${s({
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: "1px solid #1a2535",
                  })}
                >
                  <span style=${s({ fontSize: 13, color: "#9ca3af" })}
                    >CAPITAL</span
                  >
                  <span
                    style=${s({ fontSize: 14, fontWeight: 800, color: "#fff" })}
                    >${wcVal > 0 ? GHS(wcVal) : "\u2014"}</span
                  >
                </div>
                ${wcVal > 0 &&
                html` <div
                  style=${s({
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1.5px solid #2d3d52",
                  })}
                >
                  <span
                    style=${s({
                      fontSize: 15,
                      fontWeight: 900,
                      color: shortage >= 0 ? "#4ade80" : "#f87171",
                    })}
                  >
                    ${shortage >= 0 ? "SURPLUS" : "SHORTAGE"}
                  </span>
                  <span
                    style=${s({
                      fontSize: 20,
                      fontWeight: 900,
                      color: shortage >= 0 ? "#4ade80" : "#f87171",
                    })}
                  >
                    ${shortage >= 0 ? "+" : ""}${GHS(shortage)}
                  </span>
                </div>`}
              </div>

              <div
                style=${s({
                  background: "#fffbeb",
                  border: "1.5px solid #fde68a",
                  borderRadius: 14,
                  padding: "11px 14px",
                  marginBottom: 14,
                  fontSize: 12,
                  color: "#78350f",
                })}
              >
                ❗ Verify cash count before confirming.
              </div>
              <button
                onClick=${doCloseDay}
                style=${s({
                  width: "100%",
                  background: "#111",
                  color: "#fff",
                  border: "none",
                  borderRadius: 16,
                  padding: "16px",
                  fontFamily: "Outfit",
                  fontWeight: 900,
                  fontSize: 16,
                  cursor: "pointer",
                  marginBottom: 4,
                })}
              >
                📁 Close Shop — Save Record
              </button>
              <div
                style=${{
                  fontSize: 11,
                  color: "#9ca3af",
                  textAlign: "center",
                  padding: "6px 0 2px",
                }}
              >
                This app is for record-keeping only and does not interact with
                mobile money services.
              </div>
            </div>`}
      </div>`}

      <!-- ── HISTORY ── -->
      ${tab === "History" &&
      html`<${HistoryScreen}
        records=${records}
        onViewRecord=${(r) => setViewRecord(r)}
      />`}

      <!-- ── FRAUD ALERTS ── -->
      ${tab === "Alerts" &&
      html`<div style=${s({ paddingTop: 18 })}>
        <!-- Alert of the day -->
        <div
          style=${s({
            background: "linear-gradient(135deg,#1a2535,#0f1923)",
            borderRadius: 20,
            padding: 18,
            marginBottom: 14,
          })}
        >
          <div
            style=${s({
              fontSize: 10,
              color: "#f59e0b",
              fontWeight: 700,
              letterSpacing: 1,
              marginBottom: 8,
            })}
          >
            ⚡ FRAUD ALERT OF THE DAY
          </div>
          <div
            style=${s({
              fontSize: 16,
              fontWeight: 700,
              color: "#fff",
              marginBottom: 6,
            })}
          >
            ${today_tip.icon} ${today_tip.title}
          </div>
          <div
            style=${s({ fontSize: 12, color: "#6b7280", lineHeight: "1.6" })}
          >
            ${today_tip.body}
          </div>
        </div>

        <!-- All tips -->
        <div
          style=${s({
            background: "linear-gradient(135deg,#1a2535,#0f1923)",
            borderRadius: 20,
            padding: 18,
            marginBottom: 14,
          })}
        >
          <div
            style=${s({
              fontSize: 10,
              fontWeight: 800,
              color: "#ef4444",
              letterSpacing: 1,
              marginBottom: 10,
            })}
          >
            🛡 FRAUD AWARENESS TIPS
          </div>
          <div
            style=${s({
              display: "flex",
              gap: 12,
              overflowX: "auto",
              paddingBottom: 4,
            })}
          >
            ${TIPS.map(
              (t, i) => html` <div
                key=${i}
                style=${s({
                  flexShrink: 0,
                  width: 190,
                  background: "rgba(255,255,255,.05)",
                  borderRadius: 14,
                  padding: "14px",
                  border: "1px solid rgba(255,255,255,.08)",
                })}
              >
                <div style=${s({ fontSize: 22, marginBottom: 8 })}>
                  ${t.icon}
                </div>
                <div
                  style=${s({
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#fff",
                    marginBottom: 6,
                  })}
                >
                  ${t.title}
                </div>
                <div
                  style=${s({
                    fontSize: 11,
                    color: "#6b7280",
                    lineHeight: "1.6",
                  })}
                >
                  ${t.body}
                </div>
              </div>`
            )}
          </div>
        </div>

        <!-- Quick helplines -->
        <div
          style=${s({
            background: "#fff",
            borderRadius: 20,
            padding: 18,
            boxShadow: "0 1px 6px rgba(0,0,0,.06)",
            marginBottom: 14,
          })}
        >
          <div
            style=${s({
              fontSize: 15,
              fontWeight: 800,
              color: "#111",
              marginBottom: 14,
            })}
          >
            📞 Network Helplines
          </div>
          ${[
            {
              net: "MTN",
              color: "#f59e0b",
              bg: "#fffbeb",
              text: "#78350f",
              num: "141",
              label: "MTN MoMo Support",
            },
            {
              net: "Telecel",
              color: "#ef4444",
              bg: "#fef2f2",
              text: "#7f1d1d",
              num: "100",
              label: "Telecel Cash Support",
            },
            {
              net: "AirtelTigo",
              color: "#0ea5e9",
              bg: "#f0f9ff",
              text: "#0c4a6e",
              num: "100",
              label: "AirtelTigo Money",
            },
            {
              net: "Police",
              color: "#6b7280",
              bg: "#f8f9fa",
              text: "#374151",
              num: "191",
              label: "Ghana Police Service",
            },
          ].map(
            (h) => html` <div
              key=${h.net}
              style=${s({
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 10,
                padding: "12px 14px",
                background: h.bg,
                borderRadius: 12,
                border: "1px solid " + h.color + "22",
              })}
            >
              <div
                style=${s({
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: h.color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  color: "#fff",
                  fontWeight: 900,
                  flexShrink: 0,
                })}
              >
                ${h.net.slice(0, 3)}
              </div>
              <div style=${s({ flex: 1 })}>
                <div
                  style=${s({ fontSize: 13, fontWeight: 800, color: "#111" })}
                >
                  ${h.label}
                </div>
                <div style=${s({ fontSize: 11, color: h.text, marginTop: 1 })}>
                  Dial ${h.num}
                </div>
              </div>
              <a
                href=${"tel:" + h.num}
                style=${s({
                  background: "#0f1923",
                  color: "#f59e0b",
                  borderRadius: 10,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: "none",
                  flexShrink: 0,
                })}
                >Call</a
              >
            </div>`
          )}
        </div>
      </div>`}

      <!-- ── MORE / COMING SOON ── -->
      ${tab === "More" && html`<${ComingSoonScreen} />`}
    </div>

    <!-- Bottom nav -->
    <div
      style=${s({
        position: "fixed",
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: 430,
        background: "#fff",
        borderTop: "1px solid #f0f0f0",
        display: "flex",
        padding: "10px 4px",
        paddingBottom: "max(10px,env(safe-area-inset-bottom))",
        zIndex: 100,
      })}
    >
      ${NAV.map(
        (n) => html` <button
          key=${n.id}
          class="navb"
          onClick=${() => setTab(n.id)}
          style=${s({
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 3,
            background: "none",
            border: "none",
            cursor: "pointer",
            paddingBottom: 2,
          })}
        >
          <div
            style=${s({
              width: 40,
              height: 32,
              borderRadius: 10,
              background: tab === n.id ? "#0f1923" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
            })}
          >
            ${n.ic}
          </div>
          <span
            style=${s({
              fontSize: 9,
              fontWeight: tab === n.id ? 800 : 500,
              color: tab === n.id ? "#0f1923" : "#9ca3af",
              letterSpacing: 0.3,
            })}
            >${n.label}</span
          >
        </button>`
      )}
    </div>
  </div>`;
}

render(html`<${App} />`, document.getElementById("root"));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {})
  );
}
let dp;
const ib = document.getElementById("ibanner");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  dp = e;
  ib.classList.add("show");
});
window.addEventListener("appinstalled", () => ib.classList.remove("show"));
function doInstall() {
  if (!dp) return;
  dp.prompt();
  dp.userChoice.then(() => {
    dp = null;
    ib.classList.remove("show");
  });
}
