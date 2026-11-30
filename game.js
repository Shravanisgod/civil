const KEY="simpleExpenseTracker_v1";
const money=n=>"$"+n.toFixed(2);
const pad=n=>String(n).padStart(2,"0");
const el=id=>document.getElementById(id);
const today=()=>{let d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const monthName=d=>d.toLocaleString("en-US",{month:"long"});
const monthLabel=key=>{let p=key.split("-");return new Date(+p[0],+p[1]-1,1).toLocaleString("en-US",{month:"long",year:"numeric"})};
const niceDate=s=>{let p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})};
const isOneTime=a=>a.category.toLowerCase()==="one-time";

// makes every expense look the same. old entries had a "name" (the product), so it becomes one item and the store is "Not set"
const norm=a=>({
 id:a.id??Date.now()+Math.random(),
 store:a.store!==undefined?String(a.store):"Not set",
 items:Array.isArray(a.items)?a.items.map(i=>({name:String(i.name||""),price:Number(i.price)||0})):[{name:String(a.name||"")+(a.description?" - "+a.description:""),price:a.amount}],
 amount:a.amount,
 category:a.category,
 payment:a.payment||"Not set",
 date:a.date
});
const get=()=>{
 try{
  let list=JSON.parse(localStorage.getItem(KEY)||"[]");
  if(!Array.isArray(list))return [];
  return list.filter(a=>a&&typeof a.amount==="number"&&typeof a.date==="string"&&typeof a.category==="string").map(norm);
 }catch(e){return []}
};
const save=x=>localStorage.setItem(KEY,JSON.stringify(x));

// if you type a payment you already used (like "venmo" vs "Venmo"), it reuses the saved spelling
const cleanPay=s=>{
 let t=s.trim().replace(/\s+/g," "),old=get().find(a=>a.payment.toLowerCase()===t.toLowerCase());
 return old?old.payment:t;
};

/* ---------- main page ---------- */
let viewMonth=today().slice(0,7);   // which month the list shows ("all" = everything)
let viewPay="all";                  // which payment type the list shows

function startTracker(){
 let form=el("expenseForm");
 if(!form)return;
 el("monthLabel").textContent=monthName(new Date())+" spent:";
 el("date").value=today();
 resetItems();fillPayments();
 el("addItem").onclick=()=>addItemRow(false);
 el("itemRows").oninput=updateSum;
 el("viewMonth").onchange=()=>{viewMonth=el("viewMonth").value;renderTracker()};
 el("viewPay").onchange=()=>{viewPay=el("viewPay").value;renderTracker()};

 form.onsubmit=e=>{
  e.preventDefault();
  // every product needs a price. empty extra rows are ignored
  let items=[],bad=false;
  document.querySelectorAll("#itemRows .itemrow").forEach(r=>{
   let n=r.querySelector(".iname").value.trim(),p=r.querySelector(".iprice").value;
   if(!n&&p==="")return;
   if(!n||p===""||Number(p)<0){bad=true;return}
   items.push({name:n,price:Number(p)});
  });
  if(bad||!items.length){alert("Add at least one product, and give every product a price.");return}
  let item={
   id:Date.now()+Math.random(),
   store:el("store").value.trim(),
   items:items,
   amount:Number(el("amount").value),    // the total from your bill (tax is already in it)
   category:el("category").value,
   payment:cleanPay(el("payment").value),
   date:el("date").value
  };
  if(!item.store||!item.payment||item.amount<=0)return;
  let x=get();x.push(item);save(x);
  form.reset();el("date").value=today();resetItems();
  viewMonth=item.date.slice(0,7);viewPay="all";   // jump to the month you just added to
  fillPayments();renderTracker();
 };

 el("clearAll").onclick=()=>{
  if(confirm("Delete everything?")){save([]);fillPayments();renderTracker()}
 };

 // backup: download everything as a file, or load a backup file back in
 el("exportBtn").onclick=()=>{
  let blob=new Blob([JSON.stringify(get(),null,1)],{type:"application/json"});
  let a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="expenses-backup-"+today()+".json";a.click();
 };
 el("importBtn").onclick=()=>el("importFile").click();
 el("importFile").onchange=e=>{
  let f=e.target.files[0];if(!f)return;
  let r=new FileReader();
  r.onload=()=>{
   try{
    let list=JSON.parse(r.result),x=get(),ids=new Set(x.map(a=>a.id)),added=0;
    if(!Array.isArray(list))throw 0;
    list.forEach(a=>{
     if(a&&typeof a.amount==="number"&&a.amount>0&&typeof a.date==="string"&&typeof a.category==="string"&&!ids.has(a.id)){
      x.push(norm(a));added++;
     }
    });
    save(x);fillPayments();renderTracker();
    alert("Added "+added+" expense"+(added===1?"":"s")+" from the backup.");
   }catch(err){alert("That file doesn't look like a backup from this tracker.")}
  };
  r.readAsText(f);e.target.value="";
 };
 renderTracker();
}

// the item list in the form (product + price rows)
function resetItems(){
 el("itemRows").innerHTML="";
 addItemRow(true);updateSum();
}
function addItemRow(first){
 let row=document.createElement("div");row.className="itemrow";
 let n=document.createElement("input");n.className="iname";n.placeholder="Product";
 let p=document.createElement("input");p.className="iprice";p.type="number";p.min="0";p.step="0.01";p.placeholder="Price";
 n.required=p.required=first;   // the first row is required, extra rows are optional
 row.append(n,p);
 if(first)row.appendChild(document.createElement("span"));
 else{
  let x=document.createElement("button");x.type="button";x.className="delete";x.textContent="✕";
  x.onclick=()=>{row.remove();updateSum()};
  row.appendChild(x);n.focus();
 }
 el("itemRows").appendChild(row);
}
function updateSum(){
 let s=0;
 document.querySelectorAll("#itemRows .iprice").forEach(p=>s+=Number(p.value)||0);
 el("itemsSum").textContent="Items add up to "+money(s);
}

// "Paid with" suggestions = every payment you've used before
function fillPayments(){
 let dl=el("payList");dl.innerHTML="";
 [...new Set(get().map(a=>a.payment))].filter(p=>p!=="Not set").forEach(p=>{
  let o=document.createElement("option");o.value=p;dl.appendChild(o);
 });
}

function renderTracker(){
 let all=get(),list=el("expenseList");
 if(!list)return;

 // month dropdown (every month that has expenses + this month)
 let keys=[...new Set(all.map(a=>a.date.slice(0,7)).concat(today().slice(0,7)))].sort().reverse();
 let ms=el("viewMonth");ms.innerHTML="";
 ms.add(new Option("All time","all"));
 keys.forEach(k=>ms.add(new Option(monthLabel(k),k)));
 if(viewMonth!=="all"&&!keys.includes(viewMonth))viewMonth=keys[0];
 ms.value=viewMonth;

 let mx=all.filter(a=>viewMonth==="all"||a.date.startsWith(viewMonth));   // this month's stuff

 // payment filter (only types used in that month)
 let pays=[...new Set(mx.map(a=>a.payment))];
 let ps=el("viewPay");ps.innerHTML="";
 ps.add(new Option("All payments","all"));
 pays.forEach(p=>ps.add(new Option(p,p)));
 if(viewPay!=="all"&&!pays.includes(viewPay))viewPay="all";
 ps.value=viewPay;

 // one card per expense: store, date + tags, total, then the products with prices
 let x=mx.filter(a=>viewPay==="all"||a.payment===viewPay);
 list.innerHTML="";
 if(!x.length)list.textContent="No expenses here yet.";
 let make=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 x.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).forEach((a,i)=>{
  let card=make("div","exp"),head=make("div","exphead"),main=make("div","expmain"),right=make("div","expright");
  let meta=make("div","meta",niceDate(a.date));
  meta.appendChild(make("span","tag",a.category));
  if(a.payment!=="Not set")meta.appendChild(make("span","tag",a.payment));
  main.append(make("div","store",a.store),meta);
  let del=make("button","delete","delete");
  del.onclick=()=>{save(get().filter(z=>z.id!==a.id));fillPayments();renderTracker()};
  right.append(make("b","expamt",money(a.amount)),del);
  head.append(make("span","num",(i+1)+")"),main,right);
  let items=make("div","items");
  a.items.forEach(it=>{
   let line=make("div","itemline");
   line.append(make("span",null,it.name||"(item)"),make("span",null,money(it.price)));
   items.appendChild(line);
  });
  card.append(head,items);list.appendChild(card);
 });

 el("totalSpent").textContent=money(all.reduce((s,a)=>s+a.amount,0));
 el("monthSpent").textContent=money(all.filter(a=>a.date.startsWith(today().slice(0,7))).reduce((s,a)=>s+a.amount,0));
 el("expenseCount").textContent=all.length;

 // month summary: totals per category and per payment type
 let tot=mx.reduce((s,a)=>s+a.amount,0);
 el("viewTotal").textContent=(viewMonth==="all"?"All time":monthLabel(viewMonth))+" total: "+money(tot)+" ("+mx.length+" purchase"+(mx.length===1?"":"s")+")";
 summary("catSummary",mx,a=>a.category);
 summary("paySummary",mx,a=>a.payment);
}

function summary(id,x,keyOf){
 let root=el(id),data={},count={};
 root.innerHTML="";
 x.forEach(a=>{let k=keyOf(a);data[k]=(data[k]||0)+a.amount;count[k]=(count[k]||0)+1});
 let entries=Object.entries(data).sort((a,b)=>b[1]-a[1]);
 if(!entries.length){root.textContent="nothing here yet";return}
 entries.forEach(([k,v])=>{
  let row=document.createElement("div");row.className="sumrow";
  let l=document.createElement("span");l.textContent=k+" ("+count[k]+")";
  let b=document.createElement("b");b.textContent=money(v);
  row.append(l,b);root.appendChild(row);
 });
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
  let current=i===0;
  // this month isn't done yet, so guess the full month: (spent so far / days passed) * days in month
  let factor=current?new Date(d.getFullYear(),d.getMonth()+1,0).getDate()/day:1;
  let catEst={},total=0;
  x.filter(a=>a.date.startsWith(key)).forEach(a=>{
   total+=a.amount;catEst[a.category]=(catEst[a.category]||0)+a.amount*factor;
  });
  months.push({key,name:monthName(d),total,est:total*factor,catEst,current,weight:3-i});
 }

 // only use months that have spending. skip this month in its first 6 days (too little data) if other months exist
 let used=months.filter(m=>m.total>0);
 if(day<7&&used.length>1)used=used.filter(m=>!m.current);

 // prediction for each category = weighted average of that category over the used months (0 if it had no spending that month)
 let wsum=used.reduce((s,m)=>s+m.weight,0),pred={};
 used.forEach(m=>Object.keys(m.catEst).forEach(c=>{
  pred[c]=(pred[c]||0)+m.catEst[c]*m.weight/wsum;
 }));
 let forecast=Object.values(pred).reduce((s,v)=>s+v,0);   // total = all categories added up
 let avg=used.length?used.reduce((s,m)=>s+m.est,0)/used.length:0;
 let oneTime=all.filter(a=>isOneTime(a)&&a.date>=months[0].key+"-01").reduce((s,a)=>s+a.amount,0);

 el("forecast").textContent=money(forecast);
 el("average").textContent=money(avg);
 el("forecastNote").textContent=used.length?"Based on "+used.length+" month"+(used.length>1?"s":"")+". One-time stuff is not counted.":"Add some expenses to get a prediction.";
 el("chartNote").textContent="Bars don't include one-time stuff. The current month is an estimate.";

 draw(months);
 window.onresize=()=>draw(months);
 categories(pred,forecast);
 insights(used,pred,forecast,oneTime);
}

function draw(months){
 let c=el("monthlyChart"),dpr=window.devicePixelRatio||1;
 let w=c.clientWidth||900,h=250;
 c.width=w*dpr;c.height=h*dpr;c.style.height=h+"px";   // extra pixels = sharp on phones
 let ctx=c.getContext("2d");
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,w,h);
 let max=Math.max(100,...months.map(m=>m.est)),slot=w/months.length,bw=Math.min(90,slot*.5);
 ctx.fillStyle="#ccd3e0";ctx.fillRect(0,205,w,1);
 ctx.textAlign="center";ctx.font="14px Arial";
 months.forEach((m,i)=>{
  let bh=m.est/max*165,x=slot*i+(slot-bw)/2;
  ctx.fillStyle=m.current?"#6f94e8":"#0046be";ctx.fillRect(x,205-bh,bw,bh);
  ctx.fillStyle="#222";
  ctx.fillText(m.name.slice(0,3)+(m.current?" (est.)":""),x+bw/2,228);
  ctx.fillText(money(m.est),x+bw/2,197-bh);
 });
}

function categories(pred,forecast){
 let root=el("categories");
 root.innerHTML="";
 Object.entries(pred).sort((a,b)=>b[1]-a[1]).forEach(([name,value])=>{
  let row=document.createElement("div");row.className="barrow";
  let label=document.createElement("span");label.textContent=name;
  let track=document.createElement("div");track.className="track";
  let fill=document.createElement("div");fill.className="fill";
  fill.style.width=(value/forecast*100)+"%";track.appendChild(fill);
  let amount=document.createElement("b");amount.textContent=money(value);
  row.append(label,track,amount);root.appendChild(row);
 });
}

function insights(used,pred,forecast,oneTime){
 let list=el("insights");list.innerHTML="";
 let add=t=>{let li=document.createElement("li");li.textContent=t;list.appendChild(li)};
 if(!used.length){add("Add some expenses first and I'll show you stuff here.");return}

 let sorted=Object.entries(pred).sort((a,b)=>b[1]-a[1]);
 add("Next month most of your money should go to "+sorted[0][0]+": about "+money(sorted[0][1])+", which is "+Math.round(sorted[0][1]/forecast*100)+"% of the prediction.");
 if(sorted.length>1)add("Next up is "+sorted[1][0]+" at about "+money(sorted[1][1])+".");

 // explains exactly where the prediction number comes from
 let parts=used.map(m=>m.name+" "+money(m.est)+(m.current?" (on track for that, you've spent "+money(m.total)+" so far)":""));
 add("Why I predict "+money(forecast)+": I looked at "+parts.join(", ")+". Newer months count more than older ones. I did this for each category by itself, then added them all up."+(used.length===1?" I only have one month of data, so it's a rough guess.":""));

 if(oneTime>0)add("I left out "+money(oneTime)+" of one-time stuff because it won't happen every month.");

 if(used.length>1){
  let last=used[used.length-1],prev=used[used.length-2];
  let change=(last.est-prev.est)/prev.est*100;
  add(change>5?"Spending went up "+Math.round(change)+"% from "+prev.name+" to "+last.name+".":change<-5?"Spending went down "+Math.round(-change)+"% from "+prev.name+" to "+last.name+".":"Your spending stayed about the same from "+prev.name+" to "+last.name+".");

  // which category is predicted to change the most compared to the latest month
  let best=null,bestDiff=0;
  Object.keys(pred).forEach(c=>{
   let diff=pred[c]-(last.catEst[c]||0);
   if(Math.abs(diff)>Math.abs(bestDiff)){best=c;bestDiff=diff}
  });
  if(best&&Math.abs(bestDiff)>=1)add("Biggest change: "+best+" should go "+(bestDiff>0?"up":"down")+" about "+money(Math.abs(bestDiff))+" compared to "+last.name+".");
 }

 add("If you cut "+sorted[0][0]+" by 10%, you'd save about "+money(sorted[0][1]*.1)+" next month.");
}

document.addEventListener("DOMContentLoaded",()=>{
 startTracker();
 startAnalysis();
});
