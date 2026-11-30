const KEY="simpleExpenseTracker_v1";
const money=n=>"$"+n.toFixed(2);
const pad=n=>String(n).padStart(2,"0");
const el=id=>document.getElementById(id);
const today=()=>{let d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const monthName=d=>d.toLocaleString("en-US",{month:"long"});
const isOneTime=a=>a.category.toLowerCase()==="one-time";

// loads saved expenses. old entries only had "description" (the product), so it becomes the name
const get=()=>{
 try{
  return JSON.parse(localStorage.getItem(KEY)||"[]").map(a=>{
   if(a.name===undefined){a.name=a.description||"";a.description=""}
   return a;
  });
 }catch(e){return []}
};
const save=x=>localStorage.setItem(KEY,JSON.stringify(x));

/* ---------- main page ---------- */
function startTracker(){
 let form=el("expenseForm");
 if(!form)return;
 el("monthLabel").textContent=monthName(new Date())+" spent:";
 el("date").value=today();

 form.onsubmit=e=>{
  e.preventDefault();
  let item={
   id:Date.now()+Math.random(),
   name:el("itemName").value.trim(),
   description:el("itemDesc").value.trim(),
   amount:Number(el("amount").value),
   category:el("category").value,
   date:el("date").value
  };
  if(!item.name||!item.description||item.amount<=0)return;
  let x=get();x.push(item);save(x);
  form.reset();el("date").value=today();renderTracker();
 };

 el("clearAll").onclick=()=>{
  if(confirm("Delete everything?")){save([]);renderTracker()}
 };
 renderTracker();
}

function renderTracker(){
 let x=get(),rows=el("expenseRows");
 if(!rows)return;
 rows.innerHTML="";
 x.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).forEach((a,i)=>{
  let tr=document.createElement("tr");
  [(i+1)+")",a.date,a.name,a.description||"—",a.category,money(a.amount)].forEach(v=>{
   let td=document.createElement("td");td.textContent=v;tr.appendChild(td);
  });
  let td=document.createElement("td"),b=document.createElement("button");
  b.textContent="delete";b.className="delete";
  b.onclick=()=>{save(get().filter(z=>z.id!==a.id));renderTracker()};
  td.appendChild(b);tr.appendChild(td);rows.appendChild(tr);
 });
 el("totalSpent").textContent=money(x.reduce((s,a)=>s+a.amount,0));
 el("monthSpent").textContent=money(x.filter(a=>a.date.startsWith(today().slice(0,7))).reduce((s,a)=>s+a.amount,0));
 el("expenseCount").textContent=x.length;
}

/* ---------- analysis page ---------- */
function startAnalysis(){
 if(!el("forecast"))return;

 let all=get(),x=all.filter(a=>!isOneTime(a));   // one-time stuff never counts for predictions
 let now=new Date(),day=now.getDate(),months=[];

 // the last 3 months, oldest first. newer months get more weight (1, 2, 3)
 for(let i=2;i>=0;i--){
  let d=new Date(now.getFullYear(),now.getMonth()-i,1);
  let key=d.getFullYear()+"-"+pad(d.getMonth()+1);
  let total=x.filter(a=>a.date.startsWith(key)).reduce((s,a)=>s+a.amount,0);
  let current=i===0;
  // this month isn't done yet, so guess the full month: (spent so far / days passed) * days in month
  let est=current?total/day*new Date(d.getFullYear(),d.getMonth()+1,0).getDate():total;
  months.push({key,name:monthName(d),total,est,current,weight:3-i});
 }

 // only use months that have spending. skip this month in its first 6 days (too little data) if other months exist
 let used=months.filter(m=>m.total>0);
 if(day<7&&used.length>1)used=used.filter(m=>!m.current);

 let wsum=used.reduce((s,m)=>s+m.weight,0);
 let forecast=used.length?used.reduce((s,m)=>s+m.est*m.weight,0)/wsum:0;  // weighted average
 let avg=used.length?used.reduce((s,m)=>s+m.est,0)/used.length:0;         // normal average
 let recent=x.filter(a=>used.some(m=>a.date.startsWith(m.key)));
 let oneTime=all.filter(a=>isOneTime(a)&&a.date>=months[0].key+"-01").reduce((s,a)=>s+a.amount,0);

 el("forecast").textContent=money(forecast);
 el("average").textContent=money(avg);
 el("forecastNote").textContent=used.length?"Based on "+used.length+" month"+(used.length>1?"s":"")+". One-time stuff is not counted.":"Add some expenses to get a prediction.";
 el("chartNote").textContent="Bars don't include one-time stuff. The current month is an estimate.";

 draw(months);
 categories(recent);
 insights(used,recent,forecast,oneTime);
}

function draw(months){
 let c=el("monthlyChart"),ctx=c.getContext("2d");
 ctx.clearRect(0,0,c.width,c.height);
 let max=Math.max(100,...months.map(m=>m.est));
 months.forEach((m,i)=>{
  let h=m.est/max*180,x=110+i*250;
  ctx.fillStyle=m.current?"#6f94e8":"#0046be";ctx.fillRect(x,205-h,80,h);
  ctx.fillStyle="#222";ctx.font="14px Arial";
  ctx.fillText(m.name.slice(0,3)+(m.current?" (est.)":""),x,230);
  ctx.fillText(money(m.est),x,195-h);
 });
}

function categories(recent){
 let root=el("categories"),data={};
 root.innerHTML="";
 recent.forEach(a=>data[a.category]=(data[a.category]||0)+a.amount);
 let total=Object.values(data).reduce((s,v)=>s+v,0);
 Object.entries(data).sort((a,b)=>b[1]-a[1]).forEach(([name,value])=>{
  let row=document.createElement("div");row.className="barrow";
  let label=document.createElement("span");label.textContent=name;
  let track=document.createElement("div");track.className="track";
  let fill=document.createElement("div");fill.className="fill";
  fill.style.width=(value/total*100)+"%";track.appendChild(fill);
  let amount=document.createElement("b");amount.textContent=money(value);
  row.append(label,track,amount);root.appendChild(row);
 });
}

function insights(used,recent,forecast,oneTime){
 let list=el("insights");list.innerHTML="";
 let add=t=>{let li=document.createElement("li");li.textContent=t;list.appendChild(li)};
 if(!used.length){add("Add some expenses first and I'll show you stuff here.");return}

 let data={};
 recent.forEach(a=>data[a.category]=(data[a.category]||0)+a.amount);
 let sorted=Object.entries(data).sort((a,b)=>b[1]-a[1]);
 let total=recent.reduce((s,a)=>s+a.amount,0);

 add("Most of your money goes to "+sorted[0][0]+": "+money(sorted[0][1])+", which is "+Math.round(sorted[0][1]/total*100)+"% of your spending.");
 if(sorted.length>1)add("Next up is "+sorted[1][0]+" at "+money(sorted[1][1])+".");

 // explains exactly where the prediction number comes from
 let parts=used.map(m=>m.name+" "+money(m.est)+(m.current?" (on track for that, you've spent "+money(m.total)+" so far)":""));
 add("Why I predict "+money(forecast)+": I looked at "+parts.join(", ")+". Newer months count more than older ones, so this is a weighted average."+(used.length===1?" I only have one month of data, so it's a rough guess.":""));

 if(oneTime>0)add("I left out "+money(oneTime)+" of one-time stuff because it won't happen every month.");

 if(used.length>1){
  let last=used[used.length-1],prev=used[used.length-2];
  let change=(last.est-prev.est)/prev.est*100;
  add(change>5?"Spending went up "+Math.round(change)+"% from "+prev.name+" to "+last.name+".":change<-5?"Spending went down "+Math.round(-change)+"% from "+prev.name+" to "+last.name+".":"Your spending stayed about the same from "+prev.name+" to "+last.name+".");
 }

 add("If you cut "+sorted[0][0]+" by 10%, you'd save about "+money(forecast*(sorted[0][1]/total)*.1)+" next month.");
}

document.addEventListener("DOMContentLoaded",()=>{
 startTracker();
 startAnalysis();
});
