import{r as I}from"./Layout.astro_astro_type_script_index_0_lang.C1g0NLio.js";import{d as T,s as b,a as M,b as q,e,C as m,i as B,f,t as H}from"./ui.BMHAunDo.js";const u=new URLSearchParams(location.search),a={q:"",status:"active",mine:u.get("mine")==="1",offset:0},r=document.getElementById("rows"),o=document.getElementById("cards"),p=document.getElementById("empty"),w=document.getElementById("count"),S=document.getElementById("moreWrap"),l=document.getElementById("mine");l.checked=a.mine;let g=0;async function c(s=!1){const i=++g;s||(a.offset=0,o.innerHTML=M(4),r.innerHTML="",p.innerHTML="");const d=new URLSearchParams({q:a.q,status:a.status,offset:String(a.offset),limit:"50"});a.mine&&d.set("mine","1");try{const n=await q(`/clients?${d}`);if(i!==g)return;s||(r.innerHTML="",o.innerHTML="");const y=n.items.map(t=>`
        <tr data-href="/client?id=${t.id}">
          <td><a href="/client?id=${t.id}"><b>${e(t.name)}</b></a>${t.active?"":' <span class="badge">Inactive</span>'}${t.trade_name?`<div class="muted small">${e(t.trade_name)}</div>`:""}</td>
          <td>${e(m[t.type]||t.type)}</td>
          <td class="mono">${e(t.pan||"—")}</td>
          <td class="mono">${e(t.gstin||"—")}</td>
          <td>${e(t.contact_person||"")}${t.mobile?`<div class="muted small">${e(t.mobile)}</div>`:""}</td>
          <td>${e(t.assigned_name||"—")}</td>
        </tr>`).join(""),v=n.items.map(t=>`
        <li><a class="list-item" href="/client?id=${t.id}">
          <span class="avatar">${e(t.name.slice(0,1).toUpperCase())}</span>
          <span class="main-col"><span class="t">${e(t.name)}</span>
          <span class="s">${t.trade_name?`${e(t.trade_name)} · `:""}${e(m[t.type]||t.type)}${t.gstin?` · <span class="mono">${e(t.gstin)}</span>`:t.pan?` · <span class="mono">${e(t.pan)}</span>`:""}</span></span>
          ${t.active?"":'<span class="badge">Inactive</span>'}
          ${B("chevron","chev")}
        </a></li>`).join(""),L=r.children.length,E=o.children.length;r.insertAdjacentHTML("beforeend",y),o.insertAdjacentHTML("beforeend",v),h(r,L),h(o,E),a.offset+=n.items.length,w.textContent=n.total?`${n.total.toLocaleString("en-IN")} client${n.total===1?"":"s"}`:"",S.hidden=a.offset>=n.total,n.total||(p.innerHTML=a.q?f("search","No matching clients","Try a different name, PAN or GSTIN."):f("clients","No clients here yet","Tap + to add your first client."))}catch(n){o.innerHTML="",H(n)}}function h(s,i){Array.from(s.children).slice(i).forEach((d,n)=>{d.style.setProperty("--i",String(Math.min(n,12))),d.classList.add("reveal")})}r.addEventListener("click",s=>{const i=s.target.closest("tr[data-href]");i&&!s.target.closest("a")&&(location.href=i.dataset.href)});const $=document.getElementById("q");$.addEventListener("input",T(()=>{a.q=$.value.trim(),c()},250));b(document.getElementById("status"),s=>{a.status=s,c()});l.addEventListener("change",()=>{a.mine=l.checked,c()});document.getElementById("more").addEventListener("click",()=>c(!0));I.then(()=>{c(),u.get("new")==="1"&&location.replace("/client-form")});
