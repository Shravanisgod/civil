
const STORAGE_KEY = "simpleExpenseTracker_v1";

const money = n => "$" + n.toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function getExpenses() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveExpenses(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function startTracker() {
  const form = document.getElementById("expenseForm");
  if (!form) return;

  const date = document.getElementById("date");
  date.value = localDate();

  form.addEventListener("submit", e => {
    e.preventDefault();

    const data = getExpenses();

    const expense = {
      id: Date.now().toString() + Math.random(),
      description: document.getElementById("description").value.trim(),
      amount: Number(document.getElementById("amount").value),
      category: document.getElementById("category").value,
      date: date.value
    };

    if (!expense.description || expense.amount <= 0 || !expense.date) return;

    data.push(expense);
    saveExpenses(data);

    form.reset();
    date.value = localDate();
    renderTracker();
  });

  document.getElementById("clearAll").addEventListener("click", () => {
    if (confirm("Delete all expenses?")) {
      saveExpenses([]);
      renderTracker();
    }
  });

  renderTracker();
}

function renderTracker() {
  const rows = document.getElementById("expenseRows");
  if (!rows) return;

  const expenses = getExpenses();

  rows.innerHTML = "";

  expenses.sort((a,b) => b.date.localeCompare(a.date)).forEach(item => {
    const tr = document.createElement("tr");

    const values = [
      item.date,
      item.description,
      item.category,
      money(item.amount)
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    const action = document.createElement("td");
    const button = document.createElement("button");

    button.textContent = "Delete";
    button.className = "delete";

    button.onclick = () => {
      saveExpenses(getExpenses().filter(x => x.id !== item.id));
      renderTracker();
    };

    action.appendChild(button);
    tr.appendChild(action);
    rows.appendChild(tr);
  });

  const total = expenses.reduce((s,x) => s + x.amount, 0);

  const month = localDate().slice(0,7);

  const monthly = expenses
    .filter(x => x.date.startsWith(month))
    .reduce((s,x) => s + x.amount, 0);

  document.getElementById("totalSpent").textContent = money(total);
  document.getElementById("monthSpent").textContent = money(monthly);
  document.getElementById("expenseCount").textContent = expenses.length;
}


// ANALYSIS

function startAnalysis() {
  if (!document.getElementById("forecast")) return;

  const all = getExpenses();

  // One-time expenses are removed from prediction calculations.
  const expenses = all.filter(x =>
    x.category.toLowerCase() !== "one-time"
  );

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const months = [];

  // Get the last three months, including the current month.
  for (let i = 2; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);

    const year = d.getFullYear();
    const month = d.getMonth();

    const key = `${year}-${String(month+1).padStart(2,"0")}`;

    const total = expenses
      .filter(x => x.date.startsWith(key))
      .reduce((s,x) => s + x.amount, 0);

    let adjusted = total;

    // Project the current month's spending to a full month.
    if (i === 0) {
      const daysPassed = now.getDate();
      const daysInMonth = new Date(year, month+1, 0).getDate();

      adjusted = daysPassed > 0
        ? total / daysPassed * daysInMonth
        : 0;
    }

    months.push({
      key,
      total,
      adjusted
    });
  }

  // More recent months have more influence.
  const weights = [0.20, 0.30, 0.50];

  let forecast = 0;

  months.forEach((m,i) => {
    forecast += m.adjusted * weights[i];
  });

  // Do not predict more than zero.
  forecast = Math.max(0, forecast);

  const currentTotal = all.reduce((s,x) => s+x.amount, 0);

  const average = months.reduce((s,x) => s+x.total, 0) / 3;

  document.getElementById("forecast").textContent = money(forecast);
  document.getElementById("average").textContent = money(average);

  document.getElementById("forecastNote").textContent =
    `Based on ${money(months[0].adjusted)}, ${money(months[1].adjusted)} and ${money(months[2].adjusted)}.`;

  document.getElementById("chartNote").textContent =
    `${money(currentTotal)} total spending across all categories, including one-time expenses.`;

  renderChart(months);
  renderCategories(all);
  renderInsights(months, expenses, forecast);
}


function renderChart(months) {
  const canvas = document.getElementById("monthlyChart");
  const ctx = canvas.getContext("2d");

  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0,0,w,h);

  const max = Math.max(...months.map(x=>x.adjusted), 100);
  const left = 65;
  const bottom = 205;
  const top = 15;

  ctx.font = "12px Arial";
  ctx.fillStyle = "#555";
  ctx.strokeStyle = "#ddd";

  for (let i=0; i<=4; i++) {
    const y = bottom - (bottom-top)*i/4;

    ctx.beginPath();
    ctx.moveTo(left,y);
    ctx.lineTo(w-15,y);
    ctx.stroke();

    ctx.fillText(money(max*i/4), 2, y+4);
  }

  const slot = (w-left-20)/months.length;
  const barWidth = 75;

  months.forEach((m,i) => {
    const x = left + i*slot + 20;
    const barHeight = m.adjusted/max*(bottom-top);

    ctx.fillStyle = "#4268ed";
    ctx.fillRect(x,bottom-barHeight,barWidth,barHeight);

    ctx.fillStyle = "#333";
    ctx.fillText(m.key, x, bottom+22);
  });
}


function renderCategories(all) {
  const root = document.getElementById("categories");
  root.innerHTML = "";

  const categories = {};

  all.forEach(x => {
    categories[x.category] = (categories[x.category] || 0) + x.amount;
  });

  const total = Object.values(categories).reduce((a,b)=>a+b,0);

  Object.entries(categories)
    .sort((a,b)=>b[1]-a[1])
    .forEach(([name,value]) => {
      const row = document.createElement("div");
      row.className = "barrow";

      const label = document.createElement("span");
      label.textContent = name;

      const track = document.createElement("div");
      track.className = "track";

      const fill = document.createElement("div");
      fill.className = "fill";
      fill.style.width = total ? (value/total*100)+"%" : "0%";

      track.appendChild(fill);

      const amount = document.createElement("strong");
      amount.textContent = money(value);

      row.append(label,track,amount);
      root.appendChild(row);
    });
}


function renderInsights(months, expenses, forecast) {
  const list = document.getElementById("insights");
  list.innerHTML = "";

  function add(text) {
    const li = document.createElement("li");
    li.textContent = text;
    list.appendChild(li);
  }

  if (!expenses.length) {
    add("Add some expenses first.");
    return;
  }

  const categories = {};

  expenses.forEach(x => {
    categories[x.category] = (categories[x.category] || 0) + x.amount;
  });

  const sorted = Object.entries(categories).sort((a,b)=>b[1]-a[1]);

  const total = expenses.reduce((s,x)=>s+x.amount,0);
  const biggest = sorted[0];

  add(`${biggest[0]} is your biggest expense category: ${money(biggest[1])}.`);

  add(`${Math.round(biggest[1]/total*100)}% of your spending is on ${biggest[0]}.`);

  add(`Next month prediction: ${money(forecast)}.`);

  const previous = months[1].adjusted;
  const current = months[2].adjusted;

  if (previous > 0) {
    const change = ((current-previous)/previous)*100;

    if (change > 5) {
      add(`Spending is up ${Math.round(change)}% compared to last month.`);
    } else if (change < -5) {
      add(`Spending is down ${Math.round(Math.abs(change))}% compared to last month.`);
    } else {
      add("Spending is roughly the same as last month.");
    }
  }

  if (sorted.length > 1) {
    add(`Your second biggest category is ${sorted[1][0]} at ${money(sorted[1][1])}.`);
  }

  add(`If you reduce ${biggest[0]} spending by 10%, you could save ${money(biggest[1]*0.10)} over the recorded period.`);

  add("Look at your biggest categories before deciding where to cut spending.");
}

document.addEventListener("DOMContentLoaded", () => {
  startTracker();
  startAnalysis();
});
