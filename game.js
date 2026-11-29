
const KEY="simpleExpenseTracker_v1";
const money=n=>"$"+n.toFixed(2);
const get=()=>JSON.parse(localStorage.getItem(KEY)||"[]");
const save=x=>localStorage.setItem(KEY,JSON.stringify(x));
const today=()=>{let d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

function startTracker(){
 let form=document.getElementById("expenseForm");
 if(!form)return;
 let date=document.getElementById("date");
 date.value=today();

 form.onsubmit=e=>{
  e.preventDefault();
  let x=get();
  x.push({
   id:Date.now()+Math.random(),
   description:description.value.trim(),
   amount:Number(amount.value),
   category:category.value,
   date:date.value
  });
  if(!x[x.length-1].description||x[x.length-1].amount<=0)return;
  save(x);form.reset();date.value=today();renderTracker();
 };

 document.getElementById("clearAll").onclick=()=>{
  if(confirm("Delete everything?")){save([]);renderTracker()}
 };
 renderTracker();
}

function renderTracker(){
 let x=get(),rows=document.getElementById("expenseRows");
 if(!rows)return;
 rows.innerHTML="";
 x.sort((a,b)=>b.date.localeCompare(a.date)).forEach(a=>{
  let tr=document.createElement("tr");
  [a.date,a.description,a.category,money(a.amount)].forEach(v=>{
   let td=document.createElement("td");td.textContent=v;tr.appendChild(td);
  });
  let td=document.createElement("td"),b=document.createElement("button");
  b.textContent="delete";
  b.onclick=()=>{save(get().filter(z=>z.id!==a.id));renderTracker()};
  td.appendChild(b);tr.appendChild(td);rows.appendChild(tr);
 });
 document.getElementById("totalSpent").textContent=money(x.reduce((s,a)=>s+a.amount,0));
 document.getElementById("monthSpent").textContent=money(x.filter(a=>a.date.startsWith(today().slice(0,7))).reduce((s,a)=>s+a.amount,0));
 document.getElementById("expenseCount").textContent=x.length;
}

function startAnalysis(){
 if(!document.getElementById("forecast"))return;

 let all=get(),x=all.filter(a=>a.category.toLowerCase()!=="one-time");
 let now=new Date(),months=[];

 for(let i=2;i>=0;i--){
  let d=new Date(now.getFullYear(),now.getMonth()-i,1);
  let key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  let total=x.filter(a=>a.date.startsWith(key)).reduce((s,a)=>s+a.amount,0);
  let adjusted=total;
  if(i===0)adjusted=total/now.getDate()*new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  months.push({key,total,adjusted});
 }

 let weights=[.2,.3,.5];
 let forecast=months.reduce((s,m,i)=>s+m.adjusted*weights[i],0);
 let avg=months.reduce((s,m)=>s+m.total,0)/3;

 document.getElementById("forecast").textContent=money(forecast);
 document.getElementById("average").textContent=money(avg);
 document.getElementById("forecastNote").textContent="Based on last 3 months. One-time excluded.";

 draw(months);
 categories(all);
 insights(months,x,forecast);
}

function draw(months){
 let c=document.getElementById("monthlyChart"),ctx=c.getContext("2d");
 ctx.clearRect(0,0,c.width,c.height);
 let max=Math.max(100,...months.map(m=>m.adjusted));
 months.forEach((m,i)=>{
  let h=m.adjusted/max*180,x=110+i*250;
  ctx.fillStyle="#4268ed";ctx.fillRect(x,205-h,80,h);
  ctx.fillStyle="#222";ctx.font="14px Arial";ctx.fillText(m.key,x,230);
  ctx.fillText(money(m.adjusted),x,195-h);
 });
}

function categories(all){
 let root=document.getElementById("categories"),data={};
 root.innerHTML="";
 all.forEach(a=>data[a.category]=(data[a.category]||0)+a.amount);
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

function insights(months,x,forecast){
 let list=document.getElementById("insights");list.innerHTML="";
 let add=t=>{let li=document.createElement("li");li.textContent=t;list.appendChild(li)};
 if(!x.length){add("add some expenses first");return}
 let data={};
 x.forEach(a=>data[a.category]=(data[a.category]||0)+a.amount);
 let sorted=Object.entries(data).sort((a,b)=>b[1]-a[1]);
 let total=x.reduce((s,a)=>s+a.amount,0);
 add(sorted[0][0]+" is your biggest category: "+money(sorted[0][1]));
 add(Math.round(sorted[0][1]/total*100)+"% of your spending is "+sorted[0][0]);
 add("next month: "+money(forecast));
 if(months[1].adjusted>0){
  let change=(months[2].adjusted-months[1].adjusted)/months[1].adjusted*100;
  add(change>5?"spending went up "+Math.round(change)+"%":change< -5?"spending went down "+Math.round(-change)+"%":"spending stayed about the same");
 }
 if(sorted.length>1)add("second biggest category: "+sorted[1][0]);
 add("cutting "+sorted[0][0]+" by 10% would save "+money(sorted[0][1]*.1)+" over these records");
}

document.addEventListener("DOMContentLoaded",()=>{
 startTracker();
 startAnalysis();
});
