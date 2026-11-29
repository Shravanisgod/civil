// Expense Tracker — shared logic for index.html and analysis.html
const STORAGE_KEY = "simpleExpenseTracker_v1";
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);
const loadExpenses = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
};
const saveExpenses = items => localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
const expenses = loadExpenses();

function startTracker(){
  const form = document.getElementById("expenseForm");
  if (!form) return;
  const dateInput = document.getElementById("date");
  dateInput.value = new Date().toISOString().slice(0,10);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const description = document.getElementById("description").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const category = document.getElementById("category").value;
    const date = dateInput.value;
    if (!description || !Number.isFinite(amount) || amount <= 0 || !date) return;
    expenses.push({id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random())),description,amount,category,date});
    saveExpenses(expenses);
    form.reset();
    dateInput.value = new Date().toISOString().slice(0,10);
    renderTracker();
  });
  document.getElementById("clearAll").addEventListener("click", () => {
    if (!expenses.length) return;
    if (confirm("Delete every expense? This cannot be undone.")) {
      expenses.splice(0, expenses.length); saveExpenses(expenses); renderTracker();
    }
  });
  renderTracker();
}
function renderTracker(){
  const rows = document.getElementById("expenseRows");
  if (!rows) return;
  const sorted = [...expenses].sort((a,b)=>b.date.localeCompare(a.date));
  rows.innerHTML = sorted.length ? "" : '<tr><td colspan="5" class="empty">No expenses yet. Add your first one above.</td></tr>';
  sorted.forEach(item => {
    const tr = document.createElement("tr");
    const date = document.createElement("td"); date.textContent = new Date(item.date+"T12:00:00").toLocaleDateString();
    const desc = document.createElement("td"); desc.textContent = item.description;
    const cat = document.createElement("td"); cat.textContent = item.category;
    const amount = document.createElement("td"); amount.className="amount"; amount.textContent=money(item.amount);
    const action = document.createElement("td");
    const del = document.createElement("button"); del.className="delete"; del.textContent="Delete";
    del.addEventListener("click",()=>{const i=expenses.findIndex(x=>x.id===item.id);if(i>=0)expenses.splice(i,1);saveExpenses(expenses);renderTracker();});
    action.appendChild(del); [date,desc,cat,amount,action].forEach(td=>tr.appendChild(td)); rows.appendChild(tr);
  });
  const total = expenses.reduce((s,x)=>s+x.amount,0);
  const now = new Date(), ym = now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
  const month = expenses.filter(x=>x.date.startsWith(ym)).reduce((s,x)=>s+x.amount,0);
  document.getElementById("totalSpent").textContent=money(total);
  document.getElementById("monthSpent").textContent=money(month);
  document.getElementById("expenseCount").textContent=expenses.length;
}

function startAnalysis(){
  if (!document.getElementById("forecast")) return;
  const monthly = new Map();
  const categories = new Map();
  expenses.forEach(x=>{
    const key=x.date.slice(0,7);
    monthly.set(key,(monthly.get(key)||0)+x.amount);
    categories.set(x.category,(categories.get(x.category)||0)+x.amount);
  });
  const monthValues=[...monthly.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
  const total=expenses.reduce((s,x)=>s+x.amount,0);
  const activeMonths=monthValues.length;
  const avg=activeMonths ? total/activeMonths : 0;
  // Forecast = average monthly spend across months with entries, multiplied by 3.
  const forecast=avg*3;
  document.getElementById("forecast").textContent=money(forecast);
  document.getElementById("average").textContent=money(avg);
  document.getElementById("forecastNote").textContent=activeMonths
    ? `Uses ${activeMonths} month${activeMonths===1?"":"s"} of recorded data.`
    : "Add expenses to create a forecast.";
  document.getElementById("chartNote").textContent=activeMonths<2
    ? "Add expenses in more months to see a spending trend."
    : "Each bar shows the total you entered for that month.";
  renderChart(monthValues);
  renderCategories(categories,total);
  renderInsights(monthValues,categories,total,avg,forecast);
}
function renderChart(entries){
  const canvas=document.getElementById("monthlyChart"),ctx=canvas.getContext("2d");
  const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
  if(!entries.length){ctx.fillStyle="#7a8498";ctx.font="16px sans-serif";ctx.fillText("No expense data yet.",20,45);return;}
  const max=Math.max(...entries.map(x=>x[1]),1),left=45,bottom=205,top=18;
  ctx.strokeStyle="#e6eaf2";ctx.fillStyle="#68738a";ctx.font="12px sans-serif";
  for(let i=0;i<=4;i++){const y=bottom-(bottom-top)*i/4;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-15,y);ctx.stroke();ctx.fillText(money(max*i/4),2,y+4);}
  const slot=(w-left-25)/entries.length,barW=Math.min(55,slot*.58);
  entries.forEach(([key,val],i)=>{
    const x=left+i*slot+(slot-barW)/2,barH=(bottom-top)*val/max;
    ctx.fillStyle="#4268ed";ctx.fillRect(x,bottom-barH,barW,barH);
    ctx.fillStyle="#59657b";ctx.textAlign="center";ctx.fillText(key,x+barW/2,bottom+22);
  });ctx.textAlign="left";
}
function renderCategories(map,total){
  const root=document.getElementById("categories");root.innerHTML="";
  if(!map.size){root.textContent="No expenses recorded yet.";return;}
  [...map.entries()].sort((a,b)=>b[1]-a[1]).forEach(([name,value])=>{
    const row=document.createElement("div");row.className="barrow";
    const label=document.createElement("span");label.textContent=name;
    const track=document.createElement("div");track.className="track";
    const fill=document.createElement("div");fill.className="fill";fill.style.width=(total?value/total*100:0)+"%";track.appendChild(fill);
    const amount=document.createElement("strong");amount.textContent=money(value);
    row.append(label,track,amount);root.appendChild(row);
  });
}
function renderInsights(monthly,categories,total,avg,forecast){
  const list=document.getElementById("insights");list.innerHTML="";
  const add=text=>{const li=document.createElement("li");li.textContent=text;list.appendChild(li);};
  if(!total){add("Add a few expenses to get useful insights.");return;}
  const top=[...categories.entries()].sort((a,b)=>b[1]-a[1])[0];
  add(`${top[0]} is your largest category at ${money(top[1])} (${Math.round(top[1]/total*100)}% of recorded spending).`);
  add(`Your simple next-quarter estimate is ${money(forecast)}, based on an average of ${money(avg)} per recorded month.`);
  if(monthly.length>=2){
    const last=monthly[monthly.length-1][1],previous=monthly[monthly.length-2][1];
    if(last>previous*1.05)add(`Your latest recorded month is up ${Math.round((last-previous)/previous*100)}% compared with the month before. Check whether that was a one-time cost.`);
    else if(last<previous*.95)add(`Your latest recorded month is down ${Math.round((previous-last)/previous*100)}% compared with the month before.`);
    else add("Your latest two recorded months are fairly close in total spending.");
  }else add("Track at least one more month to compare month-to-month changes.");
  add("Try setting a monthly limit for your biggest category, then review it before making non-essential purchases.");
  add("Check recurring bills and subscriptions for anything you no longer use.");
}
document.addEventListener("DOMContentLoaded",()=>{startTracker();startAnalysis();});
