const { h, render } = window.preact;
const { useState, useEffect, useRef } = window.preactHooks;
const html = window.htm.bind(h);

// ── Money and dates ──────────────────────────────────────────────────────────
const num = (v) => parseFloat(v) || 0;
const amt = (v) =>
  Number(v || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const GHS = (v) => "GH₵ " + amt(v);
const sum = (list) => list.reduce((s, x) => s + num(x.amount), 0);

const todayKey = () => new Date().toISOString().slice(0, 10);
const todayLabel = () =>
  new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

// Difference between what is there and the working capital
function verdict(diff, capital) {
  if (!capital) return null;
  if (Math.abs(diff) < 0.01) return { cls: "ok", word: "Balanced", text: "Balanced" };
  if (diff > 0) return { cls: "over", word: "Over", text: "Over by " + GHS(diff) };
  return { cls: "short", word: "Short", text: "Short by " + GHS(-diff) };
}

// ── Fixed data ───────────────────────────────────────────────────────────────
const NETS = ["MTN", "Telecel", "AirtelTigo"];
const NET_COLOUR = { MTN: "#ffcb05", Telecel: "#e30613", AirtelTigo: "#1b4f9c" };

const DENOMS = [
  ...[200, 100, 50, 20, 10, 5, 2, 1].map((v) => ({ label: "GH₵ " + v, value: v, type: "note" })),
  ...[2, 1].map((v) => ({ label: "GH₵ " + v, value: v, type: "coin" })),
  ...[50, 20, 10, 5, 1].map((p) => ({ label: p + "p", value: p / 100, type: "coin" })),
];

const TIPS = [
  ["Never share your PIN", "No network, bank or supervisor will ever ask for it. If a caller does, hang up."],
  ["Fake USSD screens", "A scammer can copy the pop-up. Check the official SMS before you act."],
  ["Wait for the SMS", "Don't hand over cash because of a screenshot. Screenshots can be edited."],
  ["“Send it back, it was a mistake”", "Call the network helpline before you reverse anything."],
  ["Crowded counter", "When several people rush you at once, slow down. Serve one at a time."],
  ["SIM swap", "If your agent SIM suddenly loses service, report it at once."],
  ["Fake network officers", "Real officers show ID and never ask for cash, gifts or your phone."],
  ["The over-payment trick", "A customer says they sent too much. Check your balance before refunding."],
];

const HELPLINES = [
  { name: "MTN MoMo", num: "100", colour: NET_COLOUR.MTN },
  { name: "Telecel Cash", num: "100", colour: NET_COLOUR.Telecel },
  { name: "AirtelTigo Money", num: "100", colour: NET_COLOUR.AirtelTigo },
  { name: "Ghana Police", num: "191", colour: "#0d2330" },
];

// ── Storage (same keys as before, so old records stay) ───────────────────────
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
      return true;
    } catch (e) {
      return false;
    }
  },
};

const emptyDraft = () => ({
  wc: "",
  qty: DENOMS.map(() => ""),
  floats: NETS.map(() => ""),
  debs: [],
  creds: [],
  dNotes: "",
  closedOn: null,
});

// ── Icons ────────────────────────────────────────────────────────────────────
const ICONS = {
  close: "M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3",
  history: "M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5",
  safety: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4 4-6 8-6s7 2 8 6",
  x: "M6 6l12 12 M18 6L6 18",
  phone: "M5 4h4l2 5-3 2c1 2.500 2.500 4 5 5l2-3 5 2v4c0 1-1 2-2 2C10 20 4 14 3 6c0-1 1-2 2-2z",
};
const Icon = ({ name }) =>
  html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${ICONS[name]} /></svg>`;

// ── Report: PDF and WhatsApp ─────────────────────────────────────────────────
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function exportPDF(r) {
  const win = window.open("", "_blank", "width=820,height=950");
  if (!win) return alert("Please allow pop-ups to save the PDF.");
  const table = (title, rows, total) =>
    rows.length
      ? `<h2>${title}</h2><table>${rows
          .map(([a, b]) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`)
          .join("")}<tr class="t"><td>Total</td><td>${GHS(total)}</td></tr></table>`
      : "";
  const v = verdict(r.shortage, r.wcVal);
  const people = (list) => (list || []).map((x) => [x.name + (x.note ? " (" + x.note + ")" : ""), GHS(x.amount)]);
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Fidel closing report</title><style>
    body{font:13px/1.5 system-ui,sans-serif;color:#0d2330;margin:32px}
    h1{font-size:20px;margin:0}h2{font-size:14px;margin:22px 0 4px}
    table{width:100%;border-collapse:collapse}td{padding:5px 0;border-bottom:1px solid #d8ded9}
    td:last-child{text-align:right;font-variant-numeric:tabular-nums}.t td{font-weight:700;border-bottom:2px solid #0d2330}
    p.small{color:#5d6b65;font-size:11px;margin-top:28px}</style></head><body>
    <h1>Day closing report</h1>
    <div>${esc([r.agentName, r.agentBranch, r.dateLabel || r.dateKey].filter(Boolean).join(", "))}</div>
    ${table("Cash count", (r.dens || []).filter((d) => d.qty > 0).map((d) => [`${d.label} ${d.type} × ${d.qty}`, GHS(d.qty * d.value)]), r.cashT)}
    ${table("Float", (r.floats || []).map((f) => [f.network, GHS(f.amount)]), r.floatT)}
    ${table("Debtors", people(r.debs), r.debT)}
    ${table("Creditors", people(r.creds), r.credT)}
    <h2>Summary</h2><table>
    <tr><td>Cash + float + debtors − creditors</td><td>${GHS(r.grand)}</td></tr>
    <tr><td>Working capital</td><td>${r.wcVal ? GHS(r.wcVal) : "Not entered"}</td></tr>
    ${v ? `<tr class="t"><td>Result</td><td>${v.text}</td></tr>` : ""}</table>
    ${r.dNotes ? `<h2>Notes</h2><div>${esc(r.dNotes)}</div>` : ""}
    <p class="small">Record-keeping only. Fidel does not connect to mobile money services.</p></body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 500);
}

function shareWhatsApp(r) {
  const v = verdict(r.shortage, r.wcVal);
  const text = [
    "*Day closing* " + (r.dateLabel || r.dateKey),
    [r.agentName, r.agentBranch].filter(Boolean).join(", "),
    "",
    "Cash: " + GHS(r.cashT),
    "Float: " + GHS(r.floatT),
    r.debT > 0 && "Debtors: " + GHS(r.debT),
    r.credT > 0 && "Creditors: " + GHS(r.credT),
    "*Total: " + GHS(r.grand) + "*",
    r.wcVal > 0 && "Capital: " + GHS(r.wcVal),
    v && "*" + v.text + "*",
    r.dNotes && "Notes: " + r.dNotes,
  ]
    .filter((x) => x !== false && x !== null && x !== undefined && x !== 0)
    .join("\n");
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
}

// ── Small pieces ─────────────────────────────────────────────────────────────
function Money({ value, onInput, label, big }) {
  return html`<span class=${"money" + (big ? " big" : "")}>
    <i>GH₵</i>
    <input type="number" inputmode="decimal" min="0" step="any" placeholder="0.00"
      aria-label=${label} value=${value} onInput=${(e) => onInput(e.target.value)} />
  </span>`;
}

const Line = ({ label, value, strong }) =>
  html`<div class=${"line" + (strong ? " strong" : "")}><span>${label}</span><span>${value}</span></div>`;

function Summary({ r }) {
  const v = verdict(r.shortage, r.wcVal);
  return html`<div class="sheet">
    <${Line} label="Cash" value=${GHS(r.cashT)} />
    <${Line} label="Float" value=${GHS(r.floatT)} />
    <${Line} label="Debtors" value=${GHS(r.debT)} />
    <${Line} label="Less creditors" value=${"− " + GHS(r.credT)} />
    <${Line} strong label="Total" value=${GHS(r.grand)} />
    <${Line} label="Working capital" value=${r.wcVal > 0 ? GHS(r.wcVal) : "Not entered"} />
    ${v && html`<div class=${"result " + v.cls}>${v.text}</div>`}
  </div>`;
}

function People({ title, help, list, onChange }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const add = (e) => {
    e.preventDefault();
    if (!name.trim() || !(num(amount) > 0)) return;
    onChange([...list, { id: title[0] + Date.now(), name: name.trim(), amount: num(amount), note: note.trim() }]);
    setName("");
    setAmount("");
    setNote("");
  };
  return html`<section>
    <header><h2>${title}</h2><b>${GHS(sum(list))}</b></header>
    <p class="help">${help}</p>
    <div class="sheet">
      ${list.map(
        (p) => html`<div class="line person" key=${p.id}>
          <span>${p.name}${p.note && html`<small>${p.note}</small>`}</span>
          <span>${GHS(p.amount)}</span>
          <button class="icon" aria-label=${"Remove " + p.name}
            onClick=${() => onChange(list.filter((x) => x.id !== p.id))}><${Icon} name="x" /></button>
        </div>`
      )}
      <form class="add" onSubmit=${add}>
        <input placeholder="Name" aria-label="Name" value=${name} onInput=${(e) => setName(e.target.value)} />
        <input type="number" inputmode="decimal" step="any" placeholder="Amount" aria-label="Amount"
          value=${amount} onInput=${(e) => setAmount(e.target.value)} />
        <input placeholder="Note (optional)" aria-label="Note" value=${note} onInput=${(e) => setNote(e.target.value)} />
        <button type="submit">Add</button>
      </form>
    </div>
  </section>`;
}

// ── Close screen ─────────────────────────────────────────────────────────────
function CloseScreen({ draft, set, record, closed, onSave, onNewDay }) {
  if (closed)
    return html`<div>
      <h2 class="lead">Today is saved.</h2>
      <p class="help">You can find it any time under History.</p>
      <${Summary} r=${record} />
      <button class="primary" onClick=${() => shareWhatsApp(record)}>Send on WhatsApp</button>
      <button class="secondary" onClick=${() => exportPDF(record)}>Save as PDF</button>
      <button class="link" onClick=${() => set({ closedOn: null })}>Edit today's figures</button>
      <button class="link" onClick=${onNewDay}>Clear and start a new day</button>
    </div>`;

  const cashRows = (type) =>
    DENOMS.map(
      (d, i) =>
        d.type === type &&
        html`<label class="count" key=${i}>
          <span>${d.label}</span>
          <em>×</em>
          <input type="number" inputmode="numeric" min="0" step="1" placeholder="0" value=${draft.qty[i]}
            aria-label=${"How many " + d.label + " " + d.type + "s"}
            onInput=${(e) => set({ qty: draft.qty.map((q, j) => (j === i ? e.target.value : q)) })} />
          <span class="sub">${record.dens[i].qty > 0 ? amt(record.dens[i].qty * d.value) : ""}</span>
        </label>`
    );

  const v = verdict(record.shortage, record.wcVal);

  return html`<div>
    <section>
      <header><h2>Working capital</h2></header>
      <p class="help">The money you started the day with.</p>
      <${Money} big label="Working capital" value=${draft.wc} onInput=${(wc) => set({ wc })} />
    </section>

    <section>
      <header><h2>Cash in the drawer</h2><b>${GHS(record.cashT)}</b></header>
      <p class="help">Type how many of each you counted.</p>
      <div class="sheet">
        <h3>Notes</h3>${cashRows("note")}
        <h3>Coins</h3>${cashRows("coin")}
      </div>
    </section>

    <section>
      <header><h2>Float</h2><b>${GHS(record.floatT)}</b></header>
      <p class="help">The balance on each agent line.</p>
      <div class="sheet">
        ${NETS.map(
          (n, i) => html`<div class="line net" key=${n}>
            <span><i style=${{ background: NET_COLOUR[n] }}></i>${n}</span>
            <${Money} label=${n + " float"} value=${draft.floats[i]}
              onInput=${(val) => set({ floats: draft.floats.map((f, j) => (j === i ? val : f)) })} />
          </div>`
        )}
      </div>
    </section>

    <${People} title="Debtors" help="People who owe you." list=${draft.debs} onChange=${(debs) => set({ debs })} />
    <${People} title="Creditors" help="People you owe." list=${draft.creds} onChange=${(creds) => set({ creds })} />

    <section>
      <header><h2>Note for today</h2></header>
      <textarea rows="3" aria-label="Note for today" placeholder="Anything you want to remember"
        value=${draft.dNotes} onInput=${(e) => set({ dNotes: e.target.value })}></textarea>
    </section>

    <section>
      <header><h2>Check before you save</h2></header>
      <${Summary} r=${record} />
      <button class="primary" onClick=${onSave}>Save today's closing</button>
    </section>

    <div class="tally" aria-live="polite">
      <span>Total <b>${GHS(record.grand)}</b></span>
      <span class=${"tag " + (v ? v.cls : "")}>${v ? v.text : "Add capital to compare"}</span>
    </div>
  </div>`;
}

// ── History ──────────────────────────────────────────────────────────────────
function History({ records, onOpen }) {
  const [q, setQ] = useState("");
  if (!records.length)
    return html`<div class="empty">
      <h2>No days saved yet</h2>
      <p>Close your first day and it will show here.</p>
    </div>`;

  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const week = records.filter((r) => r.wcVal > 0 && new Date(r.dateKey + "T00:00:00") >= monday);
  const weekDiff = week.reduce((s, r) => s + (r.shortage || 0), 0);
  const wv = week.length ? verdict(weekDiff, 1) : null;

  const found = records
    .filter((r) =>
      [r.dateKey, shortDate(r.dateKey), r.agentName, r.dNotes].join(" ").toLowerCase().includes(q.toLowerCase())
    )
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  return html`<div>
    ${wv && html`<p class="week">This week: <b class=${wv.cls}>${wv.text}</b></p>`}
    <input type="search" placeholder="Search by date or note" aria-label="Search records"
      value=${q} onInput=${(e) => setQ(e.target.value)} />
    <div class="sheet">
      ${found.map((r) => {
        const v = verdict(r.shortage, r.wcVal);
        return html`<button class="line record" key=${r.dateKey} onClick=${() => onOpen(r)}>
          <span>${shortDate(r.dateKey)}${r.dNotes && html`<small>${r.dNotes}</small>`}</span>
          <span>${GHS(r.grand)}${v && html`<small class=${v.cls}>${v.text}</small>`}</span>
        </button>`;
      })}
      ${!found.length && html`<p class="help">Nothing matches that search.</p>`}
    </div>
  </div>`;
}

function RecordSheet({ r, onClose }) {
  const people = (title, list) =>
    list &&
    list.length > 0 &&
    html`<h3>${title}</h3>
      <div class="sheet">${list.map((p) => html`<${Line} key=${p.id} label=${p.name} value=${GHS(p.amount)} />`)}</div>`;
  const cash = (r.dens || []).filter((d) => d.qty > 0);
  return html`<div class="overlay" onClick=${onClose}>
    <div class="drawer" role="dialog" aria-modal="true" onClick=${(e) => e.stopPropagation()}>
      <header>
        <h2>${shortDate(r.dateKey)}</h2>
        <button class="icon" aria-label="Close" onClick=${onClose}><${Icon} name="x" /></button>
      </header>
      <${Summary} r=${r} />
      ${cash.length > 0 &&
      html`<h3>Cash count</h3>
        <div class="sheet">
          ${cash.map((d) => html`<${Line} key=${d.label + d.type} label=${`${d.label} ${d.type} × ${d.qty}`} value=${GHS(d.qty * d.value)} />`)}
        </div>`}
      ${r.floats && html`<h3>Float</h3>
        <div class="sheet">${r.floats.map((f) => html`<${Line} key=${f.network} label=${f.network} value=${GHS(f.amount)} />`)}</div>`}
      ${people("Debtors", r.debs)}
      ${people("Creditors", r.creds)}
      ${r.dNotes && html`<h3>Note</h3><p>${r.dNotes}</p>`}
      <button class="primary" onClick=${() => shareWhatsApp(r)}>Send on WhatsApp</button>
      <button class="secondary" onClick=${() => exportPDF(r)}>Save as PDF</button>
    </div>
  </div>`;
}

// ── Safety ───────────────────────────────────────────────────────────────────
function Safety() {
  const day = Math.floor(Date.now() / 86400000) % TIPS.length;
  return html`<div>
    <div class="today">
      <h2>${TIPS[day][0]}</h2>
      <p>${TIPS[day][1]}</p>
    </div>
    <section>
      <header><h2>Call for help</h2></header>
      <div class="sheet">
        ${HELPLINES.map(
          (x) => html`<a class="line net" key=${x.name} href=${"tel:" + x.num}>
            <span><i style=${{ background: x.colour }}></i>${x.name}</span>
            <span class="dial">${x.num}<${Icon} name="phone" /></span>
          </a>`
        )}
      </div>
    </section>
    <section>
      <header><h2>Other tricks to know</h2></header>
      <div class="sheet">
        ${TIPS.map(
          (t, i) => i !== day && html`<details key=${i}><summary>${t[0]}</summary><p>${t[1]}</p></details>`
        )}
      </div>
    </section>
  </div>`;
}

// ── You ──────────────────────────────────────────────────────────────────────
function You({ user, onSignOut, onDelete }) {
  return html`<div>
    <div class="sheet">
      <${Line} label="Name" value=${user.name} />
      <${Line} label="Email" value=${user.email} />
      ${user.branch && html`<${Line} label="Branch" value=${user.branch} />`}
      ${user.orgName && html`<${Line} label="Business" value=${user.orgName} />`}
      ${user.type === "supervisor" && html`<${Line} label="Code for your agents" value=${user.orgCode} />`}
    </div>
    <p class="help">Your records are saved on this phone only. If you clear the app's data or lose the phone, they are gone.</p>
    <p class="help">Fidel is for record-keeping. It does not connect to mobile money services.</p>
    <button class="secondary" onClick=${onSignOut}>Sign out</button>
    <button class="link danger" onClick=${onDelete}>Delete my account and records</button>
  </div>`;
}

// ── Sign in ──────────────────────────────────────────────────────────────────
const CLIENT_ID = window.FIDEL_GOOGLE_CLIENT_ID;

// Reads name and email from the token Google returns. There is no server:
// this only labels the records on this phone, it does not protect them.
function readToken(token) {
  const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function findOrCreateUser(email, name) {
  const users = LS.get("fidel_users", []);
  let user = users.find((u) => u.email === email);
  if (!user) {
    user = {
      id: "u_" + Date.now(), email, username: email, name: name || email.split("@")[0],
      type: "individual", branch: "", createdAt: new Date().toISOString(),
    };
    LS.set("fidel_users", [...users, user]);
  }
  return user;
}

function GoogleButton({ onLogin, onError }) {
  const box = useRef(null);
  useEffect(() => {
    const start = () => {
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (res) => {
          try {
            const who = readToken(res.credential);
            onLogin(findOrCreateUser(who.email.toLowerCase(), who.name));
          } catch (e) {
            onError("Google sign-in did not work. Please try again.");
          }
        },
      });
      window.google.accounts.id.renderButton(box.current, {
        theme: "outline", size: "large", text: "continue_with",
        width: Math.min(box.current.offsetWidth, 400),
      });
    };
    if (window.google?.accounts) return start();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = start;
    script.onerror = () => {
      script.remove();
      onError("Connect to the internet to sign in the first time.");
    };
    document.head.appendChild(script);
  }, []);
  return html`<div class="google" ref=${box}></div>`;
}

function SignIn({ onLogin }) {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  // Email form stays only until the Google client ID is added in config.js
  const submit = (e) => {
    e.preventDefault();
    const key = email.trim().toLowerCase();
    if (!key.includes("@")) return setErr("Type your email address, like ama@gmail.com.");
    onLogin(findOrCreateUser(key));
  };
  return html`<form class="signin" onSubmit=${submit} novalidate>
    <img src="icons/icon-192.png" alt="" width="64" height="64" />
    <h1>Fidel</h1>
    <p>Count your cash and float, and know if you are short before you lock up.</p>
    ${CLIENT_ID
      ? html`<${GoogleButton} onLogin=${onLogin} onError=${setErr} />`
      : html`<label for="email">Email address</label>
          <input id="email" type="email" autocomplete="email" value=${email}
            onInput=${(e) => { setEmail(e.target.value); setErr(""); }} />
          <button class="primary" type="submit">Continue</button>`}
    ${err && html`<div class="error" role="alert">${err}</div>`}
    <small>Your records stay on this phone.</small>
  </form>`;
}

// ── App ──────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "close", label: "Close", title: "Close the day" },
  { id: "history", label: "History", title: "History" },
  { id: "safety", label: "Safety", title: "Stay safe" },
  { id: "you", label: "You", title: "Your account" },
];

function App() {
  const [user, setUser] = useState(() => LS.get("fidel_session", null));
  const [tab, setTab] = useState("close");
  const [toast, setToast] = useState("");
  const [open, setOpen] = useState(null);
  const [records, setRecords] = useState(() => LS.get("fidel_records_v2", []));
  // Unsaved figures survive closing the app
  const [draft, setDraft] = useState(() => ({ ...emptyDraft(), ...LS.get("fidel_draft_v1", {}) }));

  useEffect(() => { LS.set("fidel_draft_v1", draft); }, [draft]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, draft.closedOn, user]);
  // Android back button closes the open record
  useEffect(() => {
    const pop = () => setOpen(null);
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  if (!user)
    return html`<${SignIn} onLogin=${(u) => { LS.set("fidel_session", u); setUser(u); }} />`;

  const dens = DENOMS.map((d, i) => ({ ...d, qty: Math.max(0, parseInt(draft.qty[i], 10) || 0) }));
  const floats = NETS.map((n, i) => ({ id: "f" + i, network: n, amount: num(draft.floats[i]) }));
  const cashT = dens.reduce((s, d) => s + d.qty * d.value, 0);
  const floatT = sum(floats);
  const debT = sum(draft.debs);
  const credT = sum(draft.creds);
  const grand = cashT + floatT + debT - credT;
  const wcVal = num(draft.wc);
  const current = {
    dateKey: todayKey(), dateLabel: todayLabel(), agentName: user.name || "", agentBranch: user.branch || "",
    cashT, floatT, debT, credT, grand, wcVal, shortage: grand - wcVal,
    dens, floats, debs: draft.debs, creds: draft.creds, dNotes: draft.dNotes,
  };
  const saved = records.find((r) => r.dateKey === draft.closedOn);

  const say = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    if (!cashT && !floatT && !debT && !credT) return say("Enter your cash or float first.");
    const record = { ...current, closedAt: new Date().toISOString() };
    const updated = [record, ...records.filter((r) => r.dateKey !== record.dateKey)];
    if (!LS.set("fidel_records_v2", updated)) return say("Could not save. Your phone storage may be full.");
    setRecords(updated);
    set({ closedOn: record.dateKey });
  };

  const title = TABS.find((t) => t.id === tab).title;

  return html`<div class="app">
    <header class="top">
      <h1>${title}</h1>
      <p>${tab === "close" ? (saved ? shortDate(saved.dateKey) : todayLabel()) : ""}</p>
    </header>

    <main>
      ${tab === "close" &&
      html`<${CloseScreen} draft=${draft} set=${set} record=${saved || current} closed=${!!saved} onSave=${save}
        onNewDay=${() => confirm("Clear the figures on this screen? Saved days stay in History.") && setDraft(emptyDraft())} />`}
      ${tab === "history" &&
      html`<${History} records=${records} onOpen=${(r) => { history.pushState({ r: 1 }, ""); setOpen(r); }} />`}
      ${tab === "safety" && html`<${Safety} />`}
      ${tab === "you" &&
      html`<${You} user=${user} onSignOut=${() => { window.google?.accounts.id.disableAutoSelect(); LS.set("fidel_session", null); setUser(null); setTab("close"); }}
        onDelete=${() => {
          if (!confirm("Delete your account and every saved day on this phone? This cannot be undone.")) return;
          ["fidel_session", "fidel_users", "fidel_orgs", "fidel_records_v2", "fidel_draft_v1"].forEach((k) => localStorage.removeItem(k));
          location.reload();
        }} />`}
    </main>

    ${open && html`<${RecordSheet} r=${open} onClose=${() => history.back()} />`}
    ${toast && html`<div class="toast" role="status">${toast}</div>`}

    <nav>
      ${TABS.map(
        (t) => html`<button key=${t.id} class=${tab === t.id ? "on" : ""} aria-current=${tab === t.id ? "page" : null}
          onClick=${() => setTab(t.id)}><${Icon} name=${t.id} />${t.label}</button>`
      )}
    </nav>
  </div>`;
}

render(html`<${App} />`, document.getElementById("root"));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
