"use strict";
/* ShiftFlow — staff rota & payroll planner (pure HTML/CSS/JS, localStorage only) */

const SEED = window.SHIFTFLOW_SEED;
const STORAGE_KEY = "shiftflow-v1";
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const COLORS = ["#0f766e", "#2563eb", "#db2777", "#ea580c", "#7c3aed", "#0891b2", "#65a30d", "#9333ea", "#c026d3", "#b45309"];

const $ = (id) => document.getElementById(id);
const money = (n) => SEED.currency + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hours1 = (n) => (Math.round(n * 10) / 10).toFixed(1) + "h";

/* ---------- date helpers (local time, ISO yyyy-mm-dd) ---------- */
function toISO(d) {
  const p = (x) => String(x).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function fromISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function addDays(iso, n) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
function mondayOf(iso) {
  const d = fromISO(iso);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return toISO(d);
}
function fmtDate(iso) {
  return fromISO(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
function toMins(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/* ---------- state ---------- */
let uid = 1000;
const nextId = (prefix) => prefix + (++uid) + Date.now().toString(36);

function seedState() {
  const monday = mondayOf(toISO(new Date()));
  return {
    employees: SEED.employees.map((e) => ({ ...e })),
    shifts: SEED.shifts.map((s, i) => ({
      id: "s" + (i + 1),
      emp: s.emp,
      date: addDays(monday, s.dayOffset),
      start: s.start, end: s.end, role: s.role, location: s.location,
      breakMins: s.breakMins, status: s.status, note: s.note
    })),
    weekStart: monday
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const iso = /^\d{4}-\d{2}-\d{2}$/, time = /^\d{2}:\d{2}$/;
      const okEmp = (e) => e && e.id && typeof e.name === "string" && e.name.trim()
        && Number.isFinite(e.rate) && e.rate > 0 && Number.isFinite(e.maxHours) && e.maxHours >= 1;
      const okShift = (s) => s && s.id && iso.test(s.date || "") && time.test(s.start || "")
        && time.test(s.end || "") && toMins(s.end) > toMins(s.start)
        && ["Confirmed", "Pending", "Open"].includes(s.status);
      if (p && Array.isArray(p.employees) && p.employees.length && p.employees.every(okEmp)
        && Array.isArray(p.shifts) && p.shifts.every(okShift) && iso.test(p.weekStart || "")) {
        p.employees.forEach((e, i) => { if (!e.color) e.color = COLORS[i % COLORS.length]; if (!e.role) e.role = SEED.roles[0]; });
        p.shifts.forEach((s) => { s.breakMins = Math.max(0, Number(s.breakMins) || 0); s.note = s.note || ""; });
        return p;
      }
    }
  } catch (err) { /* fall through to seed */ }
  return seedState();
}

let state = loadState();
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* storage full/blocked: keep working in memory */ }
}

/* ---------- domain logic ---------- */
const employeeById = (id) => state.employees.find((e) => e.id === id) || null;
const weekDates = () => DAY_NAMES.map((_, i) => addDays(state.weekStart, i));
const weekShifts = () => {
  const dates = new Set(weekDates());
  return state.shifts.filter((s) => dates.has(s.date));
};
function paidHours(shift) {
  return Math.max(0, (toMins(shift.end) - toMins(shift.start) - (shift.breakMins || 0)) / 60);
}
function overlaps(a, b) {
  return a.date === b.date && toMins(a.start) < toMins(b.end) && toMins(b.start) < toMins(a.end);
}
function employeeWeekHours(empId, shifts) {
  return shifts.filter((s) => s.emp === empId).reduce((sum, s) => sum + paidHours(s), 0);
}
/* Payroll: regular up to 40 paid hours, overtime at 1.5x beyond that. */
function payrollFor(emp, shifts) {
  const hrs = employeeWeekHours(emp.id, shifts);
  const overtime = Math.max(0, hrs - 40);
  const regular = hrs - overtime;
  return { hours: hrs, overtime, regular, gross: regular * emp.rate + overtime * emp.rate * 1.5 };
}
function coverageFor(date, shifts) {
  const day = shifts.filter((s) => s.date === date);
  const assigned = day.filter((s) => s.emp);
  const staffIds = new Set(assigned.map((s) => s.emp));
  const hasLead = assigned.some((s) => s.role === "Manager" || s.role === "Supervisor");
  const open = day.filter((s) => !s.emp || s.status === "Open").length;
  const flags = [];
  if (staffIds.size === 0) flags.push("No staff scheduled");
  else if (staffIds.size < 3) flags.push("Thin cover (" + staffIds.size + " staff)");
  if (staffIds.size > 0 && !hasLead) flags.push("No manager / supervisor");
  if (open > 0) flags.push(open + " open shift" + (open > 1 ? "s" : ""));
  return {
    date, shifts: day, staff: staffIds.size, hasLead, open, flags,
    hours: assigned.reduce((sum, s) => sum + paidHours(s), 0)
  };
}
function bestFitFor(shift, shifts) {
  const need = paidHours(shift);
  const candidates = state.employees
    .filter((emp) => !shifts.some((s) => s.emp === emp.id && overlaps(s, shift)))
    .map((emp) => ({
      emp,
      roleMatch: emp.role === shift.role,
      hours: employeeWeekHours(emp.id, shifts)
    }))
    .sort((a, b) => (Number(b.roleMatch) - Number(a.roleMatch)) || (a.hours - b.hours));
  // Prefer people who stay within their weekly limit; only stretch up to
  // 4h over the limit when nobody within the limit can cover the shift.
  const within = candidates.find((c) => c.hours + need <= c.emp.maxHours);
  if (within) return within.emp;
  const stretched = candidates.find((c) => c.hours + need <= c.emp.maxHours + 4);
  return stretched ? stretched.emp : null;
}

/* ---------- rendering ---------- */
function initials(name) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}
function esc(text) {
  return String(text == null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function render() {
  const shifts = weekShifts();
  const dates = weekDates();
  const coverage = dates.map((d) => coverageFor(d, shifts));
  const assigned = shifts.filter((s) => s.emp);
  const totalHours = assigned.reduce((sum, s) => sum + paidHours(s), 0);
  const payrollRows = state.employees.map((emp) => ({ emp, ...payrollFor(emp, shifts) }));
  const totalGross = payrollRows.reduce((sum, r) => sum + r.gross, 0);
  const openCount = shifts.filter((s) => !s.emp || s.status === "Open").length;
  const pendingCount = shifts.filter((s) => s.status === "Pending").length;
  const gapCount = coverage.reduce((sum, c) => sum + c.flags.length, 0);
  const overMax = payrollRows.filter((r) => r.hours > r.emp.maxHours);
  const health = Math.max(20, Math.min(100,
    100 - openCount * 7 - gapCount * 4 - pendingCount * 2 - overMax.length * 6));

  $("businessName").textContent = SEED.business;
  $("statHealth").textContent = health + "/100";
  $("healthNote").textContent = health >= 85 ? "Well covered week" :
    health >= 65 ? "Workable — a few gaps to fix" : "Needs attention before publishing";
  $("statHours").textContent = hours1(totalHours);
  $("statPayroll").textContent = money(totalGross);
  $("statShifts").textContent = shifts.length;
  $("statShiftsNote").textContent = assigned.length + " assigned · " + pendingCount + " pending";
  $("statOpen").textContent = openCount;
  $("statGaps").textContent = gapCount;
  $("statAvg").textContent = totalHours > 0 ? money(totalGross / totalHours) : "–";

  const thisMonday = mondayOf(toISO(new Date()));
  $("weekLabel").textContent = state.weekStart === thisMonday ? "This week" :
    state.weekStart === addDays(thisMonday, 7) ? "Next week" :
    state.weekStart === addDays(thisMonday, -7) ? "Last week" : "Week view";
  $("weekRange").textContent = "Mon " + fmtDate(dates[0]) + " – Sun " + fmtDate(dates[6]) + " " + fromISO(dates[6]).getFullYear();

  renderBoard(shifts, dates);
  renderCoverage(coverage, overMax, pendingCount, openCount, shifts);
  renderEmployees(payrollRows);
  renderPayroll(payrollRows);
  drawChart(coverage);
  $("summaryBox").value = buildSummary(shifts, dates, totalHours, totalGross);
  refreshFormOptions();
}

function matchesFilters(shift) {
  const q = $("searchInput").value.trim().toLowerCase();
  const role = $("roleFilter").value;
  const status = $("statusFilter").value;
  if (role && shift.role !== role) return false;
  if (status && shift.status !== status) return false;
  if (!q) return true;
  const emp = employeeById(shift.emp);
  const haystack = [(emp ? emp.name : "open shift"), shift.role, shift.location, shift.note, shift.status,
    shift.date, fmtDate(shift.date), DAY_NAMES[(fromISO(shift.date).getDay() + 6) % 7]]
    .join(" ").toLowerCase();
  return haystack.includes(q);
}

function renderBoard(shifts, dates) {
  const today = toISO(new Date());
  $("board").innerHTML = dates.map((date, i) => {
    const dayShifts = shifts.filter((s) => s.date === date && matchesFilters(s))
      .sort((a, b) => toMins(a.start) - toMins(b.start));
    const cov = coverageFor(date, shifts);
    const cards = dayShifts.map((s) => {
      const emp = employeeById(s.emp);
      const isOpen = !emp || s.status === "Open";
      const who = emp
        ? '<span class="avatar" style="background:' + emp.color + '">' + esc(initials(emp.name)) + '</span>' + esc(emp.name)
        : '<span class="avatar" style="background:#f59e0b">?</span>Open shift';
      const cost = emp ? " · " + money(paidHours(s) * emp.rate) : "";
      const assignBtn = isOpen
        ? '<button type="button" class="btn small assign" data-assign="' + s.id + '">Assign best fit</button>' : "";
      return '<div class="shift' + (isOpen ? " open" : "") + '" data-edit="' + s.id + '" role="button" tabindex="0" title="Click to edit">'
        + '<div class="who">' + who + '</div>'
        + '<div class="when">' + s.start + "–" + s.end + ' <span class="badge ' + s.status + '">' + s.status + "</span></div>"
        + '<div class="meta">' + esc(s.role) + " · " + esc(s.location) + "<br>"
        + hours1(paidHours(s)) + " paid" + cost
        + (s.note ? "<br>" + esc(s.note) : "") + "</div>"
        + assignBtn + "</div>";
    }).join("");
    return '<div class="day' + (date === today ? " today" : "") + '">'
      + '<div class="day-head"><strong>' + DAY_NAMES[i] + '</strong><span>' + fmtDate(date) + "</span></div>"
      + '<p class="day-meta">' + cov.staff + " staff · " + hours1(cov.hours) + "</p>"
      + (cards || '<div class="empty">No shifts match</div>')
      + '<button type="button" class="btn small ghost add-day" data-add-day="' + date + '">+ Add shift</button>'
      + "</div>";
  }).join("");

  document.querySelectorAll("[data-edit]").forEach((el) => {
    el.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-assign]")) return;
      startEdit(el.getAttribute("data-edit"));
    });
    el.addEventListener("keydown", (ev) => {
      if (ev.target.closest("button")) return; // Assign button keeps its own Enter/Space
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); startEdit(el.getAttribute("data-edit")); }
    });
  });
  document.querySelectorAll("[data-assign]").forEach((el) => {
    el.addEventListener("click", (ev) => { ev.stopPropagation(); assignBestFit(el.getAttribute("data-assign")); });
  });
  document.querySelectorAll("[data-add-day]").forEach((el) => {
    el.addEventListener("click", () => {
      resetShiftForm();
      $("shiftDate").value = el.getAttribute("data-add-day");
      $("shiftEmployee").focus();
      $("shiftForm").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

function renderCoverage(coverage, overMax, pendingCount, openCount, shifts) {
  $("coverageList").innerHTML = coverage.map((c, i) =>
    '<div class="coverage-row"><span><strong>' + DAY_SHORT[i] + " " + fmtDate(c.date) + "</strong> · "
    + c.staff + " staff · " + hours1(c.hours) + "</span>"
    + (c.flags.length
      ? '<span class="flags">' + esc(c.flags.join(" · ")) + "</span>"
      : '<span class="fine">Covered ✓</span>')
    + "</div>").join("");

  const recs = [];
  coverage.forEach((c, i) => {
    if (c.staff > 0 && !c.hasLead) recs.push("Add a manager or supervisor on " + DAY_NAMES[i] + " — nobody is duty lead that day.");
    if (c.staff > 0 && c.staff < 3) recs.push(DAY_NAMES[i] + " is thin (" + c.staff + " staff). One absence would close the day — add cover.");
    if (c.staff === 0) recs.push(DAY_NAMES[i] + " has nobody scheduled. Add shifts or mark the business closed that day.");
  });
  if (openCount > 0) recs.push(openCount + " open shift" + (openCount > 1 ? "s" : "") + " still unassigned — use “Assign best fit” or share the summary with the team.");
  if (pendingCount > 0) recs.push(pendingCount + " shift" + (pendingCount > 1 ? "s are" : " is") + " pending confirmation — chase replies before the week starts.");
  overMax.forEach((r) => recs.push(r.emp.name + " is at " + hours1(r.hours) + ", over their " + r.emp.maxHours + "h limit — move a shift or agree the extra hours."));
  const otRows = state.employees.map((e) => payrollFor(e, shifts)).filter((r) => r.overtime > 0);
  if (otRows.length) recs.push("Overtime premium applies to " + otRows.length + " team member" + (otRows.length > 1 ? "s" : "") + " — check the payroll table before publishing.");
  if (!recs.length) recs.push("This week looks balanced: every day has a duty lead, no open shifts and nobody over their hours limit.");
  $("recList").innerHTML = recs.map((r) => "<li>" + esc(r) + "</li>").join("");
}

function renderEmployees(payrollRows) {
  const sorted = [...payrollRows].sort((a, b) => b.hours - a.hours);
  $("employeeList").innerHTML = sorted.map((r) => {
    const pct = Math.min(100, r.emp.maxHours ? (r.hours / r.emp.maxHours) * 100 : 0);
    const over = r.hours > r.emp.maxHours;
    return '<div class="emp-row">'
      + '<span class="avatar" style="background:' + r.emp.color + '">' + esc(initials(r.emp.name)) + "</span>"
      + '<div class="emp-main"><strong>' + esc(r.emp.name) + (over ? ' <span class="pill">Over limit</span>' : "") + "</strong>"
      + "<small>" + esc(r.emp.role) + " · " + money(r.emp.rate) + "/h · max " + r.emp.maxHours + "h</small>"
      + '<div class="bar"><i class="' + (over ? "over" : "") + '" style="width:' + pct + '%"></i></div></div>'
      + '<div class="emp-hours">' + hours1(r.hours) + "<small>" + money(r.gross) + "</small></div>"
      + "</div>";
  }).join("") || '<p class="muted">No team members yet — add your first one.</p>';
}

function renderPayroll(payrollRows) {
  const rows = payrollRows.filter((r) => r.hours > 0).sort((a, b) => b.gross - a.gross);
  $("payrollBody").innerHTML = rows.map((r) =>
    "<tr><td>" + esc(r.emp.name) + "</td><td>" + hours1(r.hours) + "</td><td>"
    + (r.overtime > 0 ? hours1(r.overtime) : "—") + "</td><td>" + money(r.emp.rate) + "</td><td>"
    + money(r.gross) + "</td></tr>").join("")
    || '<tr><td colspan="5" class="muted">No paid hours this week yet.</td></tr>';
  $("payTotalHours").textContent = hours1(rows.reduce((s, r) => s + r.hours, 0));
  $("payTotalOt").textContent = hours1(rows.reduce((s, r) => s + r.overtime, 0));
  $("payTotalGross").textContent = money(rows.reduce((s, r) => s + r.gross, 0));
}

function drawChart(coverage) {
  const canvas = $("dayChart");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const max = Math.max(8, ...coverage.map((c) => c.hours));
  const padL = 34, padB = 30, padT = 18;
  const chartW = W - padL - 12, chartH = H - padB - padT;
  const slot = chartW / 7, barW = Math.min(52, slot * 0.58);
  ctx.font = "12px system-ui, sans-serif";
  // gridlines
  ctx.strokeStyle = "#dde5ec"; ctx.fillStyle = "#5b6b7a"; ctx.lineWidth = 1;
  for (let g = 0; g <= 4; g++) {
    const y = padT + chartH - (chartH * g) / 4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - 12, y); ctx.stroke();
    ctx.fillText(Math.round((max * g) / 4) + "h", 4, y + 4);
  }
  coverage.forEach((c, i) => {
    const h = (c.hours / max) * chartH;
    const x = padL + slot * i + (slot - barW) / 2;
    const y = padT + chartH - h;
    ctx.fillStyle = c.flags.length ? "#f59e0b" : "#0f766e";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, barW, h, 5); else ctx.rect(x, y, barW, h);
    ctx.fill();
    ctx.fillStyle = "#14202b";
    ctx.fillText(hours1(c.hours), x + barW / 2 - 14, Math.max(12, y - 6));
    ctx.fillStyle = "#5b6b7a";
    ctx.fillText(DAY_SHORT[i], x + barW / 2 - 11, H - 10);
  });
}

function buildSummary(shifts, dates, totalHours, totalGross) {
  const lines = [
    "📅 " + SEED.business + " — rota Mon " + fmtDate(dates[0]) + " to Sun " + fmtDate(dates[6]),
    "Total: " + hours1(totalHours) + " scheduled · est. payroll " + money(totalGross),
    ""
  ];
  dates.forEach((date, i) => {
    const day = shifts.filter((s) => s.date === date).sort((a, b) => toMins(a.start) - toMins(b.start));
    lines.push(DAY_NAMES[i] + " " + fmtDate(date) + ":");
    if (!day.length) lines.push("  • No shifts");
    day.forEach((s) => {
      const emp = employeeById(s.emp);
      lines.push("  • " + s.start + "–" + s.end + " " + (emp ? emp.name : "OPEN — cover needed")
        + " (" + s.role + ", " + s.location + ")" + (s.status === "Pending" ? " [pending]" : ""));
    });
  });
  lines.push("", "Please reply to confirm your shifts. Swap requests to the manager, please.");
  return lines.join("\n");
}

/* ---------- forms & actions ---------- */
function refreshFormOptions() {
  const empSel = $("shiftEmployee");
  const currentEmp = empSel.value;
  empSel.innerHTML = '<option value="">— Open shift (unassigned) —</option>'
    + state.employees.map((e) => '<option value="' + e.id + '">' + esc(e.name) + " (" + esc(e.role) + ")</option>").join("");
  empSel.value = [...empSel.options].some((o) => o.value === currentEmp) ? currentEmp : "";

  const roleOpts = SEED.roles.map((r) => "<option>" + esc(r) + "</option>").join("");
  if (!$("shiftRole").options.length) $("shiftRole").innerHTML = roleOpts;
  if (!$("empRole").options.length) $("empRole").innerHTML = roleOpts;
  if (!$("shiftLocation").options.length) {
    $("shiftLocation").innerHTML = SEED.locations.map((l) => "<option>" + esc(l) + "</option>").join("");
  }
  const roleFilter = $("roleFilter");
  if (roleFilter.options.length <= 1) {
    roleFilter.innerHTML = '<option value="">All roles</option>' + roleOpts;
  }
}

function setMsg(id, text, kind) {
  const el = $(id);
  el.textContent = text;
  el.className = "form-msg" + (kind ? " " + kind : "");
}
let toastTimer = null;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}

function resetShiftForm() {
  $("shiftForm").reset();
  $("shiftId").value = "";
  $("shiftStart").value = "09:00";
  $("shiftEnd").value = "17:00";
  $("shiftBreak").value = 30;
  $("shiftDate").value = state.weekStart;
  $("formTitle").textContent = "Add a shift";
  $("saveShift").textContent = "Save shift";
  $("cancelEdit").hidden = true;
  $("deleteShift").hidden = true;
  setMsg("formMsg", "", "");
  refreshFormOptions();
}

function startEdit(id) {
  const s = state.shifts.find((x) => x.id === id);
  if (!s) return;
  refreshFormOptions();
  $("shiftId").value = s.id;
  $("shiftEmployee").value = s.emp || "";
  $("shiftDate").value = s.date;
  $("shiftStart").value = s.start;
  $("shiftEnd").value = s.end;
  $("shiftBreak").value = s.breakMins;
  $("shiftRole").value = s.role;
  $("shiftLocation").value = s.location;
  $("shiftStatus").value = s.status;
  $("shiftNote").value = s.note || "";
  $("formTitle").textContent = "Edit shift — " + fmtDate(s.date) + " " + s.start + "–" + s.end;
  $("saveShift").textContent = "Update shift";
  $("cancelEdit").hidden = false;
  $("deleteShift").hidden = false;
  setMsg("formMsg", "Editing this shift — change anything, then Update, or Delete it.", "");
  $("shiftForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function assignBestFit(id, quiet) {
  const shift = state.shifts.find((s) => s.id === id);
  if (!shift) return false;
  if (shift.emp && shift.status !== "Open") {
    if (!quiet) toast("That shift is already assigned.");
    return false;
  }
  const fit = bestFitFor(shift, weekShifts());
  if (!fit) {
    if (!quiet) toast("No best fit found — everyone suitable is busy or at their hours limit. Add a team member or adjust the shift.");
    return false;
  }
  shift.emp = fit.id;
  shift.status = "Pending";
  save(); render();
  if (!quiet) toast(fit.name + " assigned to the " + shift.role + " shift on " + fmtDate(shift.date) + " (pending their confirmation).");
  return true;
}

$("shiftForm").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const id = $("shiftId").value;
  const empId = $("shiftEmployee").value || null;
  const candidate = {
    id: id || nextId("s"),
    emp: empId,
    date: $("shiftDate").value,
    start: $("shiftStart").value,
    end: $("shiftEnd").value,
    breakMins: Math.max(0, Number($("shiftBreak").value) || 0),
    role: $("shiftRole").value,
    location: $("shiftLocation").value,
    status: !empId ? "Open" : ($("shiftStatus").value === "Open" ? "Pending" : $("shiftStatus").value),
    note: $("shiftNote").value.trim()
  };
  if (!candidate.date || !candidate.start || !candidate.end) {
    setMsg("formMsg", "Please set the date, start and end times.", "error"); return;
  }
  if (toMins(candidate.end) <= toMins(candidate.start)) {
    setMsg("formMsg", "End time must be after start time (overnight shifts: split them at midnight).", "error"); return;
  }
  if (candidate.breakMins >= toMins(candidate.end) - toMins(candidate.start)) {
    setMsg("formMsg", "The break cannot be as long as the whole shift.", "error"); return;
  }
  if (candidate.breakMins > 240) {
    setMsg("formMsg", "Break cannot be longer than 240 minutes.", "error"); return;
  }
  if (toMins(candidate.end) - toMins(candidate.start) > 16 * 60) {
    setMsg("formMsg", "That shift is longer than 16 hours — please split it into two shifts.", "error"); return;
  }
  if (empId) {
    const clash = state.shifts.find((s) => s.id !== candidate.id && s.emp === empId && overlaps(s, candidate));
    if (clash) {
      const emp = employeeById(empId);
      setMsg("formMsg", (emp ? emp.name : "That person") + " already works " + clash.start + "–" + clash.end
        + " on " + fmtDate(clash.date) + " — shifts cannot overlap.", "error");
      return;
    }
  }
  if (id) {
    const idx = state.shifts.findIndex((s) => s.id === id);
    if (idx >= 0) state.shifts[idx] = candidate;
  } else {
    state.shifts.push(candidate);
  }
  // Jump to the week containing the saved shift so the user sees it.
  state.weekStart = mondayOf(candidate.date);
  save();
  const emp = employeeById(empId);
  resetShiftForm();
  render();
  setMsg("formMsg", "Saved: " + (emp ? emp.name : "open shift") + ", " + fmtDate(candidate.date)
    + " " + candidate.start + "–" + candidate.end + " (" + hours1(paidHours(candidate)) + " paid).", "ok");
});

$("cancelEdit").addEventListener("click", resetShiftForm);
$("deleteShift").addEventListener("click", () => {
  const id = $("shiftId").value;
  if (!id) return;
  if (!confirm("Delete this shift? This cannot be undone.")) return;
  state.shifts = state.shifts.filter((x) => x.id !== id);
  save(); resetShiftForm(); render();
  toast("Shift deleted.");
});

$("employeeForm").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const name = $("empName").value.trim();
  const rate = Number($("empRate").value);
  const maxHours = Number($("empMax").value);
  if (name.length < 2) { setMsg("empMsg", "Please enter the team member's name.", "error"); return; }
  if (state.employees.some((e) => e.name.toLowerCase() === name.toLowerCase())) {
    setMsg("empMsg", name + " is already on the team.", "error"); return;
  }
  if (!(rate > 0 && rate <= 200) || !(maxHours >= 1 && maxHours <= 60)) {
    setMsg("empMsg", "Rate must be between £0 and £200 and max hours between 1 and 60.", "error"); return;
  }
  state.employees.push({
    id: nextId("e"), name, role: $("empRole").value, rate, maxHours,
    color: COLORS[state.employees.length % COLORS.length]
  });
  save();
  $("employeeForm").reset();
  $("empRate").value = "12.50"; $("empMax").value = 32;
  render();
  setMsg("empMsg", name + " added to the team — now give them a shift above.", "ok");
});

$("fillOpen").addEventListener("click", () => {
  const open = weekShifts().filter((s) => !s.emp || s.status === "Open");
  if (!open.length) { toast("No open shifts this week — the rota is fully assigned."); return; }
  let filled = 0;
  open.forEach((s) => { if (assignBestFit(s.id, true)) filled++; });
  render();
  toast(filled
    ? "Filled " + filled + " open shift" + (filled === 1 ? "" : "s") + " with the best-fit team members (pending confirmation)."
      + (filled < open.length ? " " + (open.length - filled) + " could not be filled — everyone suitable is busy or at their limit." : "")
    : "No open shift could be filled — everyone suitable is busy or at their hours limit.");
});
$("clearFilters").addEventListener("click", () => {
  $("searchInput").value = ""; $("roleFilter").value = ""; $("statusFilter").value = "";
  render();
  toast("Filters cleared — showing the full week.");
});
$("prevWeek").addEventListener("click", () => { state.weekStart = addDays(state.weekStart, -7); save(); render(); });
$("nextWeek").addEventListener("click", () => { state.weekStart = addDays(state.weekStart, 7); save(); render(); });
$("thisWeek").addEventListener("click", () => { state.weekStart = mondayOf(toISO(new Date())); save(); render(); });

$("copyWeek").addEventListener("click", () => {
  const prevStart = addDays(state.weekStart, -7);
  const prevDates = new Set(DAY_NAMES.map((_, i) => addDays(prevStart, i)));
  const source = state.shifts.filter((s) => prevDates.has(s.date));
  if (!source.length) { toast("The previous week has no shifts to copy."); return; }
  let added = 0, skipped = 0;
  source.forEach((s) => {
    const copy = { ...s, id: nextId("s"), date: addDays(s.date, 7) };
    const duplicate = state.shifts.some((x) => overlaps(x, copy) && (copy.emp
      ? x.emp === copy.emp
      : !x.emp && x.role === copy.role && x.location === copy.location
        && x.start === copy.start && x.end === copy.end));
    if (duplicate) { skipped++; return; }
    state.shifts.push(copy); added++;
  });
  save(); render();
  toast("Copied " + added + " shift" + (added === 1 ? "" : "s") + " from last week"
    + (skipped ? " (" + skipped + " skipped — already scheduled)" : "") + ".");
});

$("exportCsv").addEventListener("click", () => {
  const shifts = weekShifts().sort((a, b) => a.date.localeCompare(b.date) || toMins(a.start) - toMins(b.start));
  const cell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const rows = [["Date", "Day", "Team member", "Role", "Location", "Start", "End", "Break mins", "Paid hours", "Status", "Note"]];
  shifts.forEach((s) => {
    const emp = employeeById(s.emp);
    rows.push([s.date, DAY_NAMES[(fromISO(s.date).getDay() + 6) % 7], emp ? emp.name : "OPEN",
      s.role, s.location, s.start, s.end, s.breakMins, paidHours(s).toFixed(2), s.status, s.note]);
  });
  const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "shiftflow-rota-" + state.weekStart + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast("CSV exported for week of " + fmtDate(state.weekStart) + ".");
});

$("copySummary").addEventListener("click", async () => {
  const text = $("summaryBox").value;
  try {
    await navigator.clipboard.writeText(text);
    setMsg("copyMsg", "Copied — paste it into WhatsApp or email for the team.", "ok");
  } catch (err) {
    $("summaryBox").select();
    setMsg("copyMsg", "Clipboard blocked — the summary is selected, press Ctrl+C.", "error");
  }
});

$("printBtn").addEventListener("click", () => window.print());
$("resetDemo").addEventListener("click", () => {
  if (!confirm("Reset ShiftFlow to the original demo team and rota? Your changes will be cleared.")) return;
  state = seedState();
  $("searchInput").value = ""; $("roleFilter").value = ""; $("statusFilter").value = "";
  save(); resetShiftForm(); render();
  toast("Demo reset to the original BrightBean rota.");
});
["searchInput", "roleFilter", "statusFilter"].forEach((id) => {
  $(id).addEventListener("input", render);
});

/* ---------- init ---------- */
resetShiftForm();
render();
