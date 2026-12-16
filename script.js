// Sample bills (in a real system the utility provider sends them)
const bills = {
  "Electricity-100245": { amount: 850, due: "2026-12-30" },
  "Water-200100": { amount: 210, due: "2026-12-25" },
  "Gas-300100": { amount: 145, due: "2026-12-28" }
};

const $ = id => document.getElementById(id);

// Data is saved in the browser (localStorage)
let memory = { users: {}, payments: [] };
try { memory = JSON.parse(localStorage.getItem("utilityDemo")) || memory; } catch (e) {}
function save() {
  try { localStorage.setItem("utilityDemo", JSON.stringify(memory)); } catch (e) {}
}

let user = null;
let current = null;
let registering = false;

function show(page) {
  ["auth", "home", "bill", "receipt", "history"].forEach(id => $(id).classList.toggle("hidden", id !== page));
  $("nav").classList.toggle("hidden", !user);
  $("msg").textContent = "";
  if (page === "history") drawHistory();
}

function fill(list, rows) {
  list.textContent = "";
  rows.forEach(([name, value]) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = name;
    dd.textContent = value;
    list.append(dt, dd);
  });
}

// Register / Log in
$("switch").onclick = () => {
  registering = !registering;
  $("nameRow").classList.toggle("hidden", !registering);
  $("authTitle").textContent = $("authBtn").textContent = registering ? "Register" : "Log in";
  $("switch").textContent = registering ? "Have an account? Log in" : "New customer? Register";
  $("msg").textContent = "";
};

$("authBtn").onclick = () => {
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  const found = Object.hasOwn(memory.users, email) ? memory.users[email] : null;

  if (!email.includes("@") || password.length < 4) {
    return ($("msg").textContent = "Enter a valid email and a password of 4 characters or more.");
  }
  if (registering && !$("name").value.trim()) return ($("msg").textContent = "Enter your name.");

  if (registering) {
    if (found) return ($("msg").textContent = "This email is already registered.");
    memory.users[email] = { name: $("name").value.trim(), password };
    save();
  } else if (!found || found.password !== password) {
    return ($("msg").textContent = "Wrong email or password.");
  }

  user = { email, name: memory.users[email].name };
  $("welcome").textContent = "Welcome, " + user.name;
  $("name").value = $("email").value = $("password").value = "";
  show("home");
};

// Quick entry for the presentation (no typing)
$("demo").onclick = () => {
  user = { email: "demo", name: "Demo Customer" };
  $("welcome").textContent = "Welcome, " + user.name;
  show("home");
};

$("logout").onclick = () => { user = null; show("auth"); };

document.querySelectorAll("[data-go]").forEach(button => {
  button.onclick = () => show(button.dataset.go);
});

// Get the bill
$("getBill").onclick = () => {
  const service = $("service").value;
  const account = $("account").value.trim();
  const key = service + "-" + account;
  if (!Object.hasOwn(bills, key)) return ($("msg").textContent = "Bill not found.");

  current = { key, service, account, ...bills[key] };
  const paid = memory.payments.some(p => p.key === key);
  fill($("billInfo"), [
    ["Service", service],
    ["Account", account],
    ["Amount", current.amount.toFixed(2) + " EGP"],
    ["Due date", current.due],
    ["Status", paid ? "Paid" : "Unpaid"]
  ]);
  $("payBox").classList.toggle("hidden", paid);
  $("reject").checked = false;
  show("bill");
};

// Fill the demo account number when the service changes
const demoAccounts = { Electricity: "100245", Water: "200100", Gas: "300100" };
$("service").onchange = () => { $("account").value = demoAccounts[$("service").value]; };

// Enter key works like the main button
$("authForm").onkeydown = e => { if (e.key === "Enter") $("authBtn").click(); };
$("billForm").onkeydown = e => { if (e.key === "Enter") $("getBill").click(); };

$("reset").onclick = () => {
  memory.payments = [];
  save();
  $("msg").textContent = "Demo payments cleared. All bills are unpaid again.";
};

// Pay the bill
$("pay").onclick = () => {
  if ($("reject").checked) return ($("msg").textContent = "Payment failed. The bank rejected it.");
  if (memory.payments.some(p => p.key === current.key)) return;

  const payment = {
    key: current.key,
    email: user.email,
    receipt: "RC-2026-" + String(81 + memory.payments.length).padStart(4, "0"),
    service: current.service,
    account: current.account,
    amount: current.amount,
    method: $("method").value,
    date: new Date().toLocaleDateString("en-GB")
  };
  memory.payments.push(payment);
  save();
  showReceipt(payment);
};

function showReceipt(p) {
  fill($("receiptInfo"), [
    ["Receipt number", p.receipt],
    ["Customer", user.name],
    ["Service", p.service],
    ["Account", p.account],
    ["Amount", p.amount.toFixed(2) + " EGP"],
    ["Method", p.method],
    ["Date", p.date]
  ]);
  show("receipt");
}

$("print").onclick = () => window.print();

// Payment history (only the logged in customer)
function drawHistory() {
  const list = $("list");
  list.textContent = "";
  const mine = memory.payments.filter(p => p.email === user.email);
  if (!mine.length) list.textContent = "No payments yet.";
  mine.forEach(p => {
    const item = document.createElement("li");
    item.textContent = `${p.service} | ${p.amount.toFixed(2)} EGP | ${p.date} `;
    const open = document.createElement("button");
    open.className = "link";
    open.textContent = "Receipt " + p.receipt;
    open.onclick = () => showReceipt(p);
    item.append(open);
    list.append(item);
  });
}
