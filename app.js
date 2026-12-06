{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString();
let D=null,names=[],cur=null,mult=1,expand=true;
let S={track:{},recent:[],plan:[]};let PR={};
const WIKI={
 'Plastids':[['Ophelia','Uranus','Survival','Uranus has no common resource, so Plastids drop more often here. Doubles as a Tellurium farm.'],['Titan','Saturn','Survival','Slightly fewer drops but much more affinity.']],
 'Tellurium':[['Ophelia','Uranus','Survival','Grineer Sealab enemies drop it. Doubles as a Plastids farm.'],['Lu-yan','Veil Proxima','Railjack Survival','Railjack option.']],
 'Orokin Cell':[['Tethys','Saturn','Assassination','Quick Sargas Ruk kill, high Orokin Cell chance. Break crates on the way.'],['Gabii','Ceres','Survival','Dark Sector, +35% resource drop chance.'],['Titan','Saturn','Survival','Good drops plus lots of affinity.']],
 'Argon Crystal':[['Ani','Void','Survival','Run in a Void Fissure for long farms. Argon decays daily, so farm it last.'],['Mot','Void','Survival','Higher level version of Ani.'],['Hepit','Void','Capture','Break every container (Xaku or Limbo work well).']],
 'Morphics':[['Wahiba','Mars','Survival','The wiki notes Morphics drop more often on Mars. Dark Sector, +20% drop chance.']]
};
const NOTE={'Air Support Charges Blueprint':'Already in your Foundry. You need the Landing Craft Foundry Segment to build it.'};
const TW={Survival:5,Excavation:4,Defense:3.4,Disruption:3.4,Interception:3,'Void Cascade':3,'Void Flood':3,'Void Armageddon':3,Assassination:1.5,Capture:1};
function spots(r){
  const R=D.res[r]; if(!R) return [];
  // Preference: Survival and Defense first, Dark Sector ones (biggest bonus) at the very top.
  const pref=t=>t==='Survival'||t==='Defense';
  const node=nm=>D.nodes.find(n=>n[0]===nm);
  const all=[];
  (WIKI[r]||[]).forEach(w=>{const n=node(w[0]);all.push({n:w[0],p:w[1],t:w[2],why:w[3],src:'w',ds:n?+n[6]||0:0,f:n?.[3],lv:n?n[4]+'–'+n[5]:''})});
  D.nodes.filter(n=>R.pl.includes(n[1])&&n[2]!=='Assassination'&&n[2]!=='Capture').forEach(n=>{
    const share=1/(D.reg[n[1]]||[1,1,1,1]).length;
    all.push({n:n[0],p:n[1],t:n[2],f:n[3],lv:n[4]+'–'+n[5],ds:+n[6]||0,src:'r',share,score:(TW[n[2]]||1)+share*4});
  });
  const tier=s=>pref(s.t)?(s.ds?0:1):(s.src==='w'?2:3);
  all.sort((a,b)=>tier(a)-tier(b)||b.ds-a.ds||(a.src==='w'?-1:0)-(b.src==='w'?-1:0)||(b.share||0)-(a.share||0)||(b.score||0)-(a.score||0));
  const seen=new Set(),out=[];
  for(const c of all){if(seen.has(c.n))continue;seen.add(c.n);out.push(c);}
  return out;
}
function spotLine(s){
  const extra=s.src==='w'?`<span class="tag w">Wiki guide</span>`:`<span class="tag">Ranked</span>`;
  const bits=s.src==='w'?s.why+(s.ds&&!/Dark Sector/.test(s.why)?` · Dark Sector +${Math.round(s.ds*100)}%`:''):[s.f,'Lv '+s.lv,s.ds?`Dark Sector +${Math.round(s.ds*100)}% drop chance`:''].filter(Boolean).join(' · ');
  return `<b>${esc(s.n)}, ${esc(s.p)}</b> (${esc(s.t)})${extra}<br><span class="meta">${esc(bits)}</span>`;
}
function where(r){
  const R=D.res[r];
  if(!R) return `<div class="go"><span class="pin" aria-hidden="true"></span><span>${esc(NOTE[r]||'')}</span></div>`;
  const sp=spots(r);
  let h='';
  if(sp.length) h+=`<div class="go"><span class="pin" aria-hidden="true"></span><span>${spotLine(sp[0])}</span></div>`;
  else if(R.dt.length) h+=`<div class="go"><span class="pin" aria-hidden="true"></span><span><b>${esc(R.dt[0][0])}</b> · ${R.dt[0][1]}%${R.dt[0][3]>1?' for '+fmt(R.dt[0][3]):''}</span></div>`;
  else { const loc=(R.d.split('\n').find(l=>/^Location/i.test(l))||R.d.split('\n').pop()||''); h+=`<div class="go"><span class="pin" aria-hidden="true"></span><span>${esc(loc)}</span></div>`;}
  return h;
}
function moreWhere(r){
  const R=D.res[r]; if(!R) return '';
  const sp=spots(r);let h='';
  if(R.pl.length) h+=`<p class="meta">Drops from enemies and containers on: <b>${R.pl.map(esc).join(', ')}</b>${R.r?' · '+esc(R.r):''}</p>`;
  if(sp.length>1) h+=`<ul class="list">${sp.slice(1,7).map(s=>`<li><span>${s.src==='w'?'':''}${esc(s.n)}, ${esc(s.p)}</span><span>${esc(s.t)}${s.ds?' · DS +'+Math.round(s.ds*100)+'%':''}</span></li>`).join('')}</ul>`;
  if(R.dt.length) h+=`<p class="meta" data-gap="1">Official drop tables (mission rewards, caches, bounties, enemies):</p><ul class="list">${R.dt.slice(0,10).map(d=>`<li><span>${esc(d[0])}</span><span>${d[1]}%${d[3]>1?' · ×'+fmt(d[3]):''}</span></li>`).join('')}</ul>`;
  if(R.cr) h+=`<p class="meta">Crafted from: ${R.cr.map(c=>esc(fmt(c[1])+' '+c[0])).join(', ')}</p>`;
  if(!R.pl.length&&R.d) h+=`<p class="meta">${esc(R.d).replace(/\n+/g,'<br>')}</p>`;
  return h?`<details><summary>More places</summary>${h}</details>`:'';
}
function have(r){return S.track[r]?.have||0}
function resRow(r,need){
  const h=have(r),pct=Math.min(100,need?h/need*100:0),tracked=!!S.track[r];
  return `<div class="row"><div class="rtop"><button class="rname" data-open="${esc(r)}">${esc(r)}</button><span class="need"><b>${fmt(h)}</b> / ${fmt(need)}${tracked?'':' <button data-add="'+esc(r)+'" data-n="'+need+'" class="mini">Track</button>'}</span></div><div class="bar"><i style="width:${pct}%"></i></div>${where(r)}${moreWhere(r)}</div>`;
}
function totals(name,m,acc,depth){
  const it=D.items[name]; if(!it||!it.p) return acc;
  for(const [n,c,k] of it.p){
    if(k==='res') acc[n]=(acc[n]||0)+c*m;
    else if(k==='part'&&expand&&D.items[n]?.p&&depth<3) totals(n,c*m,acc,depth+1);
  }
  return acc;
}
function partBlock(n,c){
  const it=D.items[n]||{};
  let h=`<div class="row"><div class="rtop"><button class="rname" data-open="${esc(n)}">${esc(n)}</button><span class="need">×${c}</span></div>`;
  const rl=relicsFor(n);
  if(rl.length) h+=relicLines(rl);
  else if(it.dr?.length) h+=`<div class="go"><span class="pin" aria-hidden="true"></span><span>Blueprint: <b>${esc(it.dr[0][0])}</b> · ${it.dr[0][1]}%</span></div><details><summary>All blueprint drops</summary><ul class="list">${it.dr.map(d=>`<li><span>${esc(d[0])}</span><span>${d[1]}%</span></li>`).join('')}</ul></details>`;
  else if(NOTE[n]) h+=`<div class="go"><span class="pin" aria-hidden="true"></span><span>${esc(NOTE[n])}</span></div>`;
  else h+=`<div class="meta">Not in the drop tables. Usually from the Market, a vendor or a quest.</div>`;
  if(it.p) h+=`<div class="meta">Its own recipe: ${it.p.map(p=>esc(fmt(p[1])+' '+p[0])).join(', ')} · ${fmt(it.cr)} credits</div>`;
  return h+'</div>';
}
function showItem(name){
  cur=name;const it=D.items[name],R=D.res[name];
  S.recent=[name,...S.recent.filter(x=>x!==name)].slice(0,6);save(false);renderRecent();
  if(D.relics[name.replace(/ Relic$/,'')]){showRelic(name.replace(/ Relic$/,''));return;}
  if(!it&&relicsFor(name).length){$('#view').innerHTML=`<div class="ihead"><div><h2>${esc(name)}</h2><div class="meta">Prime part</div></div><button class="pri" data-plan="${esc(name)}" data-pc="1">Add to planner</button></div>`+partBlock(name,1);return;}
  if(R&&!it?.p){ // resource page
    $('#view').innerHTML=`<div class="ihead"><div><h2>${esc(name)}</h2><div class="meta">Resource${R.r?' · '+esc(R.r):''}</div></div><button class="pri" data-add="${esc(name)}" data-n="0">${S.track[name]?'Tracked':'Track it'}</button></div>`+
      `<h3 class="sec">Where to farm</h3>`+spots(name).slice(0,6).map(s=>`<div class="row go"><span class="pin" aria-hidden="true"></span><span>${spotLine(s)}</span></div>`).join('')+
      (R.pl.length?`<p class="meta">Drops on: ${R.pl.map(esc).join(', ')}</p>`:'')+(R.d?`<p class="meta">${esc(R.d).replace(/\n+/g,'<br>')}</p>`:'')+
      (R.dt.length?`<h3 class="sec">Official drop tables</h3><ul class="list">${R.dt.map(d=>`<li><span>${esc(d[0])}</span><span>${d[1]}%${d[3]>1?' · ×'+fmt(d[3]):''}</span></li>`).join('')}</ul>`:'')+
      (R.cr?`<p class="meta">Crafted from: ${R.cr.map(c=>esc(fmt(c[1])+' '+c[0])).join(', ')}</p>`:'');
    return;
  }
  if(!it){$('#view').innerHTML=`<p class="empty">No data for ${esc(name)}.</p>`;return;}
  if(!it.p){$('#view').innerHTML=`<div class="ihead"><div><h2>${esc(name)}</h2><div class="meta">${esc(it.c)}${it.of?' of '+esc(it.of):''}</div></div></div>`+partBlock(name,1);return;}
  const tot=totals(name,mult,{},0);
  const parts=it.p.filter(p=>p[2]==='part'||p[2]==='bp'||p[2]==='item');
  const crafts=mult,out=(it.q||1)*mult;
  $('#view').innerHTML=`<div class="ihead"><div><h2>${esc(name)}</h2><div class="meta">${esc(it.c)}${it.of?' of '+esc(it.of):''} · makes ${fmt(out)} · ${fmt((it.cr||0)*mult)} credits${it.t?' · '+dur(it.t):''}</div></div>
   <div class="qty"><span class="meta">Crafts</span><button data-m="-1" aria-label="Fewer">−</button><input id="mult" type="number" min="1" value="${crafts}" inputmode="numeric" aria-label="Crafts"><button data-m="1" aria-label="More">+</button></div></div>
   <h3 class="sec">Resources${expand&&parts.some(p=>D.items[p[0]]?.p)?' (including parts)':''}</h3>
   ${Object.entries(tot).sort((a,b)=>b[1]-a[1]).map(([r,n])=>resRow(r,n)).join('')||'<p class="empty">No raw resources.</p>'}
   <div class="acts"><button class="pri" data-plan="${esc(name)}" data-pc="${mult}">Add ${mult>1?mult+"× ":""}to planner</button><button id="trackAll">Track all ${Object.keys(tot).length} resources</button>${parts.some(p=>D.items[p[0]]?.p)?`<button id="exp">${expand?'Top recipe only':'Include part recipes'}</button>`:''}</div>
   ${parts.length?`<h3 class="sec">Parts and blueprint</h3>${parts.map(p=>partBlock(p[0],p[1]*mult)).join('')}`:''}`;
}
function dur(s){return s>=86400?Math.round(s/3600)+'h':s>=3600?Math.round(s/360)/10+'h':Math.round(s/60)+'m'}
function renderRecent(){$('#recent').innerHTML=S.recent.map(r=>`<button data-open="${esc(r)}">${esc(r)}</button>`).join('')}
function plan(){
  const open=Object.entries(S.track).filter(([r,t])=>t.have<t.target);
  const score={};
  for(const [r] of open){const sp=spots(r);const pl=new Set((D.res[r]?.pl)||[]);sp.slice(0,1).forEach(s=>pl.add(s.p));pl.forEach(p=>{(score[p]=score[p]||[]).push(r)})}
  return Object.entries(score).sort((a,b)=>b[1].length-a[1].length).slice(0,4);
}
function renderTrack(){
  const e=Object.entries(S.track);
  const done=e.filter(([,t])=>t.target&&t.have>=t.target).length;
  let h=`<div class="rtop"><h2 class="ph">Farming list</h2><span class="save" id="saved">${e.length?done+' of '+e.length+' done':''}</span></div>`;
  if(!e.length) h+=`<p class="empty">Nothing tracked yet. Open an item and press <b>Track all</b>, or track single resources.</p>`;
  const pl=plan();
  if(pl.length&&pl[0][1].length>1) h+=`<div class="row"><h3>Farm together</h3><ul class="list plan">${pl.map(([p,rs])=>`<li><span><b>${esc(p)}</b> · ${rs.map(esc).join(', ')}</span><span>${rs.length}</span></li>`).join('')}</ul><p class="note">Planets that drop the most of what you still need.</p></div>`;
  h+=e.sort((a,b)=>(a[1].have>=a[1].target)-(b[1].have>=b[1].target)).map(([r,t])=>{const pct=t.target?Math.min(100,t.have/t.target*100):0;const sp=spots(r)[0];
   return `<div class="tr ${t.have>=t.target&&t.target?'done':''}"><div class="rtop"><button class="rname" data-open="${esc(r)}">${esc(r)}</button><button class="x" data-del="${esc(r)}" aria-label="Remove ${esc(r)}">Remove</button></div>
   <div class="bar"><i style="width:${pct}%"></i></div>
   <div class="ctl"><input type="number" min="0" value="${t.have}" data-have="${esc(r)}" aria-label="Have"><span class="meta">of</span><input type="number" min="0" value="${t.target}" data-tgt="${esc(r)}" aria-label="Target"><button data-inc="${esc(r)}" data-v="${step(t.target)}">+${fmt(step(t.target))}</button></div>
   ${sp?`<div class="meta">Go: <b class="hl">${esc(sp.n)}, ${esc(sp.p)}</b> (${esc(sp.t)})</div>`:''}</div>`}).join('');
  if(e.length) h+=`<div class="acts"><button id="clrDone">Clear finished</button></div>`;
  h+=`<p class="note" id="store">Saving on this device.</p>`;
  $('#trk').innerHTML=h;tabCounts();if(saveMode)$('#store').textContent=saveMode;
}
const step=t=>t>=5000?500:t>=1000?100:t>=100?10:1;
function addTrack(r,n){const t=S.track[r];if(t)t.target=Math.max(t.target,0)+(+n||0);else S.track[r]={have:0,target:+n||0};}

function relicsFor(n){return (PR[n]||PR[n+' Blueprint']||[]).slice().sort((a,b)=>a[2]-b[2]||['Common','Uncommon','Rare'].indexOf(b[1])-['Common','Uncommon','Rare'].indexOf(a[1]))}
function relicLines(rl){const open=rl.filter(r=>!r[2]);
  let h=open.length?`<div class="go"><span class="pin" aria-hidden="true"></span><span>Open <b>${esc(open[0][0])} Relic</b> (${esc(open[0][1])})${open.length>1?' or '+open.slice(1,3).map(r=>esc(r[0])).join(', '):''}</span></div>`
   :`<div class="go"><span class="pin" aria-hidden="true"></span><span>All its relics are <b>vaulted</b>. Trade for them, or check Varzia's Prime Resurgence rotation.</span></div>`;
  return h+`<details><summary>All ${rl.length} relics</summary><ul class="list">${rl.map(r=>`<li><span><button class="rname" data-sm="1" data-open="${esc(r[0])} Relic">${esc(r[0])}</button></span><span>${esc(r[1])}${/^Vanguard/.test(r[0])?' · Varzia only':r[2]?' · vaulted':' · <b class="ok">farmable</b>'}</span></li>`).join('')}</ul></details>`}
const prefPlace=p=>/\((Survival|Defense)\)/.test(p);
function showRelic(k){const R=D.relics[k];cur=k+' Relic';
  S.recent=[cur,...S.recent.filter(x=>x!==cur)].slice(0,6);save(false);renderRecent();
  const f=R.f.slice().sort((a,b)=>prefPlace(b[0])-prefPlace(a[0])||b[1]-a[1]);
  $('#view').innerHTML=`<div class="ihead"><div><h2>${esc(k)} Relic</h2><div class="meta">${/^Vanguard/.test(k)?'Sold by Varzia (Prime Resurgence) only.':R.v?'Vaulted: not in any drop table right now. Trade for it or wait for Prime Resurgence.':'Farmable now'}</div></div></div>
  <h3 class="sec">Rewards</h3><ul class="list">${R.r.map(x=>`<li><span><button class="rname" data-sm="1" data-open="${esc(x[0].replace(/ Blueprint$/,'')in D.items?x[0].replace(/ Blueprint$/,''):x[0])}">${esc(x[0])}</button></span><span>${esc(x[1])}</span></li>`).join('')}</ul>
  ${f.length?`<h3 class="sec">Where to farm it</h3><p class="meta">Survival and Defense first, then highest chance. Chance is per reward roll.</p><ul class="list">${f.slice(0,15).map(x=>`<li><span>${prefPlace(x[0])?'':''}${esc(x[0])}</span><span>${x[1]}%</span></li>`).join('')}</ul>`:''}`;
}
function planTotals(){const acc={};for(const p of S.plan){if(D.items[p.n]?.p)totals(p.n,p.c,acc,0)}return acc}
function planParts(){const acc={};const walk=(n,c)=>{const it=D.items[n];if(!it?.p){if(relicsFor(n).length)acc[n]=(acc[n]||0)+c;return}for(const[pn,pc,k]of it.p)if(k!=='res'){if(relicsFor(pn).length)acc[pn]=(acc[pn]||0)+pc*c}};for(const p of S.plan)walk(p.n,p.c);return acc}
function route(need){
  const left=new Set(need),picks=[];
  const cover=n=>[...left].filter(r=>(D.res[r]?.pl||[]).includes(n[1])||(WIKI[r]||[]).some(w=>w[0]===n[0]));
  const pass=ok=>{while(left.size){let best=null,bs=-1;for(const n of D.nodes){if(!ok(n))continue;const c=cover(n);if(!c.length)continue;
      const sc=c.length*100+(+n[6]||0)*100+((n[2]==='Survival')?1:0);if(sc>bs){bs=sc;best=[n,c]}}
    if(!best)break;picks.push(best);best[1].forEach(r=>left.delete(r))}};
  pass(n=>n[2]==='Survival'||n[2]==='Defense');pass(n=>n[2]!=='Assassination');pass(()=>true);
  return {picks,left:[...left]};
}
function renderPlan(){if(!D)return;
  let h=`<div class="rtop"><h2 class="ph">Planner</h2><span class="save">${S.plan.length?S.plan.length+' item'+(S.plan.length>1?'s':''):''}</span></div>`;
  if(!S.plan.length){tabCounts();$('#plan').innerHTML=h+`<p class="empty">Queue several things to build. Open an item and press <b>Add to planner</b>. You'll get one merged shopping list and the fewest missions that cover it.</p>`;return}
  h+=S.plan.map(p=>`<div class="tr"><div class="rtop"><button class="rname" data-open="${esc(p.n)}">${esc(p.n)}</button><span class="ctl inl"><button data-pm="${esc(p.n)}" data-v="-1" aria-label="Fewer">−</button><b class="cnt">${p.c}</b><button data-pm="${esc(p.n)}" data-v="1" aria-label="More">+</button><button class="x" data-prm="${esc(p.n)}">Remove</button></span></div></div>`).join('');
  const tot=planTotals(),rows=Object.entries(tot).sort((a,b)=>b[1]-a[1]);
  const short=rows.filter(([r,n])=>have(r)<n).map(([r])=>r);
  if(rows.length) h+=`<div class="row"><h3>Shopping list</h3><ul class="list">${rows.map(([r,n])=>`<li><span><button class="rname" data-sm="1" data-open="${esc(r)}">${esc(r)}</button></span><span>${have(r)>=n?'<b class="ok">done</b> · ':''}${fmt(Math.min(have(r),n))} / ${fmt(n)}</span></li>`).join('')}</ul>
   <div class="acts"><button class="pri" id="planTrack">Set as farming targets</button><button id="planClear">Clear planner</button></div><p class="note">"Have" comes from your farming list. Setting targets replaces the target for each of these resources.</p></div>`;
  if(short.length){const rt=route(short);
    h+=`<div class="row"><h3>Fewest missions</h3><ol class="list plan route">${rt.picks.map(([n,c],i)=>`<li class="blk"><b>${i+1}. ${esc(n[0])}, ${esc(n[1])}</b> <span class="meta">${esc(n[2])} · Lv ${esc(n[4])}–${esc(n[5])}${+n[6]?' · Dark Sector +'+Math.round(n[6]*100)+'%':''}</span><br><span class="meta">Covers ${c.map(esc).join(', ')}</span></li>`).join('')}</ol>
    ${rt.left.length?`<p class="meta" data-gap="1">Not from a planet: ${rt.left.map(r=>{const R=D.res[r];const d=R?.dt?.[0];return `<b>${esc(r)}</b>${d?' ('+esc(d[0])+')':''}`}).join('; ')}</p>`:''}
    <p class="note">Picks Survival and Defense first and favours Dark Sector bonuses. A planet's enemies and containers drop all of its resources.</p></div>`}
  const pp=Object.entries(planParts());
  if(pp.length) h+=`<div class="row"><h3>Prime parts</h3><ul class="list">${pp.map(([n,c])=>{const rl=relicsFor(n),o=rl.filter(r=>!r[2]);return `<li><span><button class="rname" data-sm="1" data-open="${esc(n)}">${esc(n)}</button>${c>1?' ×'+c:''}</span><span>${o.length?esc(o.slice(0,2).map(r=>r[0]+' ('+r[1]+')').join(', ')):'vaulted'}</span></li>`}).join('')}</ul></div>`;
  $('#plan').innerHTML=h;tabCounts();
}
function tabCounts(){const a=document.querySelector('[data-tab-btn="plan"] i'),b=document.querySelector('[data-tab-btn="trk"] i');if(a)a.textContent=S.plan.length||'';if(b)b.textContent=Object.keys(S.track).length||''}
function setTab(t){document.body.dataset.tab=t;document.querySelectorAll('[data-tab-btn]').forEach(x=>x.setAttribute('aria-selected',x.dataset.tabBtn===t));window.scrollTo({top:0})}
document.querySelectorAll('[data-tab-btn]').forEach(x=>x.addEventListener('click',()=>setTab(x.dataset.tabBtn)));
let tt=null;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1600)}
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('#q').focus()}});
// storage
let db=null,docRef=null,saveMode='',timer=null;
function save(remote=true){try{localStorage.setItem('farmfinder',JSON.stringify(S))}catch(e){}
  if(remote&&docRef){clearTimeout(timer);timer=setTimeout(()=>docRef.set({json:JSON.stringify(S),at:Date.now()}).catch(()=>{}),600)}}
try{const l=JSON.parse(localStorage.getItem('farmfinder')||'null');if(l&&l.track){S=l;S.plan=S.plan||[]}}catch(e){}
async function initDb(){
  try{if(!window.claude?.use)return;db=await claude.use('db');const user=await claude.use('user');if(!db||!user)return;
    const id=await user.id();docRef=db.collection('data/users/'+id).doc('state');
    const snap=await docRef.get();const v=snap&&(snap.data?snap.data():snap);
    if(v&&v.json){const r=JSON.parse(v.json);if(r&&r.track)S={track:r.track||{},recent:r.recent||[],plan:r.plan||[]}}
    else save(true);
    saveMode='Saved to your account, so it follows you between devices.';renderTrack();renderPlan();renderRecent();if(cur)showItem(cur);
  }catch(e){}
}
// search
function search(q){q=q.trim().toLowerCase();if(!q)return[];const a=[],b=[];
  for(const n of names){const l=n.toLowerCase();if(l.startsWith(q))a.push(n);else if(l.includes(q))b.push(n);if(a.length>40)break}
  const rank=n=>{const it=D.items[n];return D.res[n]?0:it?.p&&!['Component','Blueprint'].includes(it.c)?1:2};
  return [...a,...b].sort((x,y)=>rank(x)-rank(y)||x.length-y.length).slice(0,12)}
let si=-1,sl=[];
function renderSug(){const box=$('#sug');if(!sl.length){box.style.display='none';return}
  box.innerHTML=sl.map((n,i)=>`<button class="${i===si?'on':''}" data-pick="${esc(n)}" role="option"><span>${esc(n)}</span><small>${esc(D.res[n]&&!D.items[n]?.p?'Resource':D.items[n]?.c||'')}</small></button>`).join('');box.style.display='block'}
$('#q').addEventListener('input',e=>{if(!D)return;sl=search(e.target.value);si=sl.length?0:-1;renderSug()});
$('#q').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){si=Math.min(sl.length-1,si+1);renderSug();e.preventDefault()}else if(e.key==='ArrowUp'){si=Math.max(0,si-1);renderSug();e.preventDefault()}else if(e.key==='Enter'&&sl[si]){pick(sl[si])}else if(e.key==='Escape'){sl=[];renderSug()}});
document.addEventListener('click',e=>{if(!e.target.closest('.sbox')){sl=[];renderSug()}});
function pick(n){if(document.body.dataset.tab!=='view')setTab('view');$('#q').value='';sl=[];renderSug();mult=1;showItem(n);$('#view').scrollIntoView({block:'start',behavior:'smooth'})}
document.body.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.pick)pick(d.pick);
  else if(d.open){mult=1;if(document.body.dataset.tab!=='view')setTab('view');showItem(d.open);if($('#view').getBoundingClientRect().top<0)$('#view').scrollIntoView({block:'start'})}
  else if(d.add!==undefined){addTrack(d.add,d.n);save();renderTrack();renderPlan();showItem(cur)}
  else if(d.m){mult=Math.max(1,mult+(+d.m));showItem(cur)}
  else if(d.del){delete S.track[d.del];save();renderTrack();renderPlan();showItem(cur)}
  else if(d.inc){S.track[d.inc].have+= +d.v;save();renderTrack();renderPlan();showItem(cur)}
  else if(d.plan){const q=S.plan.find(p=>p.n===d.plan);if(q)q.c+= +d.pc||1;else S.plan.push({n:d.plan,c:+d.pc||1});save();renderPlan();toast('Added to planner')}
  else if(d.pm){const q=S.plan.find(p=>p.n===d.pm);q.c=Math.max(1,q.c+(+d.v));save();renderPlan()}
  else if(d.prm){S.plan=S.plan.filter(p=>p.n!==d.prm);save();renderPlan()}
  else if(t.id==='planTrack'){const m=planTotals();for(const[r,n]of Object.entries(m)){if(S.track[r])S.track[r].target=n;else S.track[r]={have:0,target:n}}save();renderTrack();renderPlan();renderPlan();if(cur)showItem(cur)}
  else if(t.id==='planClear'){S.plan=[];save();renderPlan()}
  else if(t.id==='trackAll'){const tot=totals(cur,mult,{},0);for(const[r,n]of Object.entries(tot))addTrack(r,n);save();renderTrack();renderPlan();showItem(cur)}
  else if(t.id==='exp'){expand=!expand;showItem(cur)}
  else if(t.id==='clrDone'){for(const[r,v]of Object.entries(S.track))if(v.target&&v.have>=v.target)delete S.track[r];save();renderTrack()}
});
document.body.addEventListener('change',e=>{const d=e.target.dataset;
  if(e.target.id==='mult'){mult=Math.max(1,parseInt(e.target.value)||1);showItem(cur)}
  else if(d.have){S.track[d.have].have=Math.max(0,+e.target.value||0);save();renderTrack();renderPlan();if(cur)showItem(cur)}
  else if(d.tgt){S.track[d.tgt].target=Math.max(0,+e.target.value||0);save();renderTrack();renderPlan();if(cur)showItem(cur)}
});
fetch('data.json').then(r=>r.json()).then(j=>{D=j;D.reg={};for(const r in D.res)for(const p of D.res[r].pl)(D.reg[p]=D.reg[p]||[]).push(r);
  for(const [k,v] of Object.entries(D.relics))for(const [it,rar] of v.r){(PR[it]=PR[it]||[]).push([k,rar,v.v])}
  names=[...new Set([...Object.keys(D.items).filter(n=>!/ Blueprint$/.test(n)||!D.items[n.replace(/ Blueprint$/,'')]),...Object.keys(D.res),...Object.keys(D.relics).map(k=>k+' Relic'),...Object.keys(PR).filter(n=>/Prime/.test(n)&&!D.items[n]&&!D.items[n.replace(/ Blueprint$/,'')])])].sort();
  renderRecent();renderTrack();renderPlan();showItem(S.recent[0]||'Air Support Charges');initDb();
}).catch(()=>{$('#view').innerHTML='<p class="empty">Could not load the item data. Reload to try again.</p>'});
}
