import{r as w}from"./Layout.astro_astro_type_script_index_0_lang.Cb71Nwzh.js";import{o as v,p as E,b as y,g as _,e as i,h as m,i as p,f as h,c as f,t as g,s as N,q as S}from"./ui.uoV02-NQ.js";import{s as B}from"./stages.B6Cv_Pjl.js";v(document.getElementById("stats"));w.then(async e=>{document.getElementById("hello").textContent=`${E()}, ${e.user.name.split(" ")[0]}`,document.getElementById("today").textContent=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date),e.user.role==="staff"&&(document.getElementById("activityTitle").textContent="My recent activity");try{const t=await y("/dashboard");document.querySelectorAll("[data-count]").forEach(a=>_(a,t.counts[a.dataset.count]??0));const o=document.getElementById("myWork");o.innerHTML=t.myWork.length?t.myWork.map(a=>`
            <li><a class="list-item" href="/engagement?id=${a.id}">
              <span class="main-col"><span class="t">${i(a.display_name)}</span>
                <span class="s">${i(a.service)}${a.due_date?` · <span class="${a.overdue?"overdue-text":""}">due ${i(m(a.due_date))}</span>`:""}</span></span>
              ${a.review?'<span class="badge violet">To review</span>':B(a.stage)}
              ${p("chevron","chev")}
            </a></li>`).join(""):`<li>${h("check","Nothing assigned to you","Work allotted to you will show up here.")}</li>`,v(o);const n=document.getElementById("activity");n.innerHTML=t.activity.length?t.activity.map(a=>`<li><div>${i(a.summary||a.action)}</div><div class="when">${i(a.actor_name||"System")} · ${i(f(a.at))}</div></li>`).join(""):'<li class="muted">Nothing yet.</li>',v(n)}catch(t){g(t)}(e.user.role==="owner"||e.user.role==="admin")&&(I(),A())});const l=e=>Number(e).toLocaleString("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:Number(e)%1?2:0});async function I(){document.getElementById("billCard").hidden=!1;const e=document.getElementById("billBody");try{const t=await y("/dashboard/billing"),o=document.getElementById("billSync");if(!t.connected){o.textContent="Not connected",o.className="badge amber",e.innerHTML=`<div class="bill-empty"><span class="ic">${p("info")}</span><div>
          <b>Zoho Books is not connected yet</b>
          <p>Once it is connected, unpaid invoices that are past their due date appear here with the total overdue amount, ageing and client-wise list. Nothing is shown until then.</p></div></div>`;return}if(o.textContent=`Synced ${f(t.last_sync)}`,o.className="badge",document.getElementById("billSub").textContent=`${l(t.outstanding)} outstanding in ${t.unpaid} unpaid invoice${t.unpaid===1?"":"s"}`,!t.overdue_count){e.innerHTML=`<div class="bill-empty"><span class="ic">${p("check")}</span><div><b>No overdue invoices</b><p>Every unpaid invoice is still within its due date.</p></div></div>`;return}const n=t.aging,a=Number(t.overdue)||1,d=s=>`${Math.max(0,Number(s)/a*100).toFixed(2)}%`;e.innerHTML=`
        <div class="bill-top">
          <div class="bill-total"><div class="k">Total overdue</div><div class="v" id="billTotal">${i(l(t.overdue))}</div>
            <div class="s">${t.overdue_count} invoice${t.overdue_count===1?"":"s"} · ${t.overdue_clients} client${t.overdue_clients===1?"":"s"}</div></div>
          <div class="aging">
            <div class="bar" role="img" aria-label="Overdue by age">
              <span class="a1" data-w="${d(n.d30)}"></span><span class="a2" data-w="${d(n.d60)}"></span>
              <span class="a3" data-w="${d(n.d90)}"></span><span class="a4" data-w="${d(n.older)}"></span>
            </div>
            <div class="legend">
              <div><i class="a1"></i>1–30 days<b>${i(l(n.d30))}</b></div>
              <div><i class="a2"></i>31–60 days<b>${i(l(n.d60))}</b></div>
              <div><i class="a3"></i>61–90 days<b>${i(l(n.d90))}</b></div>
              <div><i class="a4"></i>Over 90 days<b>${i(l(n.older))}</b></div>
            </div>
          </div>
        </div>
        <ul class="inv-list">${t.items.map(s=>`
          <li class="inv">
            <span class="who"><b>${s.client_id?`<a href="/client?id=${s.client_id}">${i(s.client_name||"—")}</a>`:i(s.client_name||"—")}</b>
              <span class="mono">${i(s.invoice_number)}</span><span>${s.reference?` · ${s.engagement_id?`<a href="/engagement?id=${s.engagement_id}">${i(s.reference)}</a>`:i(s.reference)}`:""} · due ${i(m(s.due_date))}</span></span>
            <span class="late">${s.days_overdue} day${s.days_overdue===1?"":"s"} overdue${Number(s.balance)<Number(s.total)?"<span>part paid</span>":""}</span>
            <span class="amt">${i(l(s.balance))}</span>
          </li>`).join("")}</ul>`,requestAnimationFrame(()=>e.querySelectorAll("[data-w]").forEach(s=>s.style.setProperty("width",s.dataset.w))),e.querySelectorAll(".inv").forEach((s,k)=>s.style.setProperty("--i",String(Math.min(k,12))))}catch(t){g(t)}}let r=null,u="all";const c=new Set,T=e=>{if(!e.due)return{t:"No due date",c:""};const t=e.days_left;return t<0?{t:`${-t} day${t===-1?"":"s"} overdue`,c:"red"}:t===0?{t:"Due today",c:"red"}:t<=3?{t:`Due ${m(e.due)} · in ${t} day${t===1?"":"s"}`,c:"amber"}:{t:`Due ${m(e.due)}`,c:""}},L=e=>u==="all"||(u==="overdue"?e.overdue:!e.overdue&&e.days_left!==null&&e.days_left<=7);function M(e){const t=T(e),o=e.kind==="task"?`/engagement?id=${e.id}`:`/notice?id=${e.id}`,n=e.kind==="task"?e.ref||"Task":e.ref,a=[e.title,e.reviewing?"to review":e.status].filter(Boolean).join(" · ");return`<li><a class="tm-item" href="${o}">
      <span class="kind ${e.kind}" title="${e.kind==="task"?"Task / sales order":e.tax==="gst"?"GST notice":"Income tax notice"}">${i(n)}</span>
      <span class="txt"><b>${i(e.client||"—")}</b><span>${i(a)}</span></span>
      <span class="due ${t.c}">${i(t.t)}${e.internal_due&&e.kind==="notice"?`<br><span class="muted">internal ${i(m(e.internal_due))}</span>`:""}</span>
    </a></li>`}function $(e,t,o,n,a=""){const d=n.items.filter(L);if(u!=="all"&&!d.length)return"";const s=[n.tasks?`<span class="chip">${n.tasks} task${n.tasks===1?"":"s"}</span>`:"",n.notices?`<span class="chip">${n.notices} notice${n.notices===1?"":"s"}</span>`:"",n.overdue?`<span class="chip red">${n.overdue} overdue</span>`:"",n.week?`<span class="chip amber">${n.week} due this week</span>`:"",n.items.length?"":'<span class="chip free">Free</span>'].join("");return`<details class="tm ${a}" data-key="${e}" ${c.has(e)?"open":""}>
      <summary><span class="avatar">${i(S(t))}</span>
        <span class="who"><b>${i(t)}</b><span>${i(o)}</span></span>
        <span class="chips">${s}</span>${p("chevron","caret")}</summary>
      ${d.length?`<ul class="tm-items">${d.map(M).join("")}</ul>`:'<div class="tm-empty">No open tasks or notices. Free to take new work.</div>'}
    </details>`}function b(){const e=document.getElementById("teamList"),t=[...r.team].sort((a,d)=>d.overdue-a.overdue||d.items.length-a.items.length||a.name.localeCompare(d.name)),o={owner:"Owner",admin:"Admin",staff:"Staff"};let n=t.map(a=>$(String(a.id),a.name,[a.designation,o[a.role]].filter(Boolean).join(" · "),a)).join("");r.unassigned.items.length&&(n+=$("none","Not assigned","Open work nobody is handling yet",r.unassigned,"unassigned")),e.innerHTML=n||h("check",u==="overdue"?"Nothing overdue":"Nothing due this week","Switch to All to see everyone."),Array.from(e.children).forEach((a,d)=>a.style.setProperty("--i",String(Math.min(d,12)))),e.querySelectorAll(".tm-items").forEach(a=>Array.from(a.querySelectorAll(".tm-item")).forEach((d,s)=>d.style.setProperty("--i",String(Math.min(s,12)))))}async function A(){document.getElementById("teamCard").hidden=!1;try{r=await y("/dashboard/team"),r.team.forEach(e=>{e.overdue&&c.add(String(e.id))}),b()}catch(e){g(e)}}document.getElementById("teamList").addEventListener("toggle",e=>{const t=e.target;t.dataset.key&&(t.open?c.add(t.dataset.key):c.delete(t.dataset.key))},!0);N(document.getElementById("teamFilter"),e=>{u=e,r&&(e!=="all"&&(r.team.forEach(t=>c.add(String(t.id))),c.add("none")),b())});
