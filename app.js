/* NOROSHI bracket — plain JS, no build step.
   View:  index.html            -> reads bracket.json (or a #share link)
   Host:  index.html?edit       -> "Enter names" to type names straight into the bracket,
                                   click a name to advance them, then Copy share link / Export JSON. */
const EDIT = new URLSearchParams(location.search).has('edit');
const LS = 'noroshi-bracket-v2';
const FALLBACK = {title:"LockedIn's Tournament Bracket",subtitle:'Single elimination',size:16,players:[],results:{}};
let data, picks = {}, slots = [], N = 16, H = 8, ROUNDS = 3, SETUP = false;
const $ = s => document.querySelector(s);
const el = (t,c,txt) => { const e=document.createElement(t); if(c) e.className=c; if(txt!==undefined) e.textContent=txt; return e; };
const b64e = o => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const b64d = s => JSON.parse(decodeURIComponent(escape(atob(s))));

/* ---------- data ---------- */
function normalise(d){
  d = d || {};
  let players = (d.players||[]).map(s=>String(s||'').trim());
  let size = +d.size;
  if (![4,8,16,32].includes(size)){ size=4; const n=players.filter(Boolean).length||players.length; while(size<n && size<32) size*=2; if(!d.players||!d.players.length) size=16; }
  if (!d.size && players.length && players.filter(Boolean).length<size){ // old format: spread byes automatically
    const real=players.filter(Boolean), bits=Math.log2(size/2), byes=size-real.length;
    const bm=new Set(Array.from({length:byes},(_,k)=>bitrev(k,bits))); players=[]; let p=0;
    for(let m=0;m<size/2;m++){ players.push(real[p++]||''); players.push(bm.has(m)?'':(real[p++]||'')); }
  }
  players = players.slice(0,size); while(players.length<size) players.push('');
  return {title:d.title||'NOROSHI TOURNAMENT', subtitle:d.subtitle||'', size, players, results:d.results||{}};
}
function bitrev(i,bits){ let r=0; for(let b=0;b<bits;b++) r=(r<<1)|((i>>b)&1); return r; }
function current(){ return {title:data.title,subtitle:data.subtitle,size:data.size,players:data.players,results:picks}; }
function save(){ if(EDIT) try{ localStorage.setItem(LS, JSON.stringify(current())); }catch(e){} }

const LEGACY_TITLES = ['NOROSHI INVITATIONAL','NOROSHI BRACKET','NOROSHI TOURNAMENT'];
async function load(){
  let d=null, def=null;
  try{ def=await (await fetch('bracket.json',{cache:'no-store'})).json(); }catch(e){ def=FALLBACK; }
  if (EDIT){ try{ d=JSON.parse(localStorage.getItem(LS)||'null'); }catch(e){} }
  if (d && (!d.title || LEGACY_TITLES.includes(d.title))) d.title = def.title;   // pick up the new default title
  if (!d && location.hash.startsWith('#d=')){ try{ d=b64d(location.hash.slice(3)); }catch(e){} }
  if (!d) d=def;
  data = normalise(d); picks = Object.assign({}, data.results);
  document.body.classList.toggle('edit', EDIT);
  $('#tools').hidden = !EDIT;
  SETUP = EDIT && !data.players.some(Boolean);          // empty bracket -> start in name-entry mode
  build(); render();
}

/* ---------- size / seating ---------- */
function build(){
  N = data.size; H = N/2; ROUNDS = Math.log2(H);
  const none=!data.players.some(Boolean);
  slots = data.players.map((n,k)=> n ? {name:n,pid:k} : {bye:true,empty:none,name:'BYE',pid:k});
  $('#selSize').value = String(N);
}

/* ---------- match logic ---------- */
const mid = (side,r,i) => `${side}-${r}-${i}`;
function entrant(side,r,i,s){ return r===0 ? slots[(side==='R'?H:0)+2*i+s] : winner(side,r-1,2*i+s); }
function pair(side,r,i){ return [entrant(side,r,i,0), entrant(side,r,i,1)]; }
function resolve(a,b,id){
  if (!a || !b) return null;
  if (a.bye && b.bye) return a;
  if (a.bye) return b; if (b.bye) return a;
  const pk = picks[id]; return pk===0 ? a : pk===1 ? b : null;
}
function winner(side,r,i){ const [a,b]=pair(side,r,i); return resolve(a,b,mid(side,r,i)); }
function finalPair(){ return [winner('L',ROUNDS-1,0), winner('R',ROUNDS-1,0)]; }
function champion(){ const [a,b]=finalPair(); return resolve(a,b,'F'); }
function parent(id){ if(id==='F') return null; const [side,r,i]=id.split('-'); const rr=+r, ii=+i; return rr===ROUNDS-1 ? 'F' : mid(side,rr+1,Math.floor(ii/2)); }
function clearUp(id){ for(let p=parent(id); p; p=parent(p)) delete picks[p]; }
function pairOf(id){ if(id==='F') return finalPair(); const [s,r,i]=id.split('-'); return pair(s,+r,+i); }

/* ---------- rendering ---------- */
function row(t,id,k,state){
  const r = el('div','row');
  if (SETUP && (id==='F' || id.split('-')[1]!=='0')){ r.classList.add('tbd'); r.append(el('span','sd'), el('span','nm','TBD')); return r; }
  if (SETUP && t && t.pid!=null && id!=='F' && id.split('-')[1]==='0'){
    const inp = el('input'); inp.type='text'; inp.value=data.players[t.pid]||''; inp.placeholder='Player '+(t.pid+1); inp.maxLength=24; inp.spellcheck=false;
    inp.addEventListener('input',()=>{ data.players[t.pid]=inp.value.trim(); picks={}; save(); });
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); const all=[...document.querySelectorAll('.row input')]; const n=all[all.indexOf(inp)+1]; (n||inp).focus(); } });
    r.append(el('span','sd',t.pid+1), inp); return r;
  }
  if (!t || (t.bye && t.empty)){ r.classList.add('tbd'); r.append(el('span','sd'), el('span','nm','TBD')); return r; }
  if (t.bye){ r.classList.add('bye'); r.append(el('span','sd'), el('span','nm','BYE')); return r; }
  r.append(el('span','sd', t.pid!=null ? t.pid+1 : ''), el('span','nm', t.name));
  if (state==='win') r.classList.add('win'); if (state==='lose') r.classList.add('lose');
  if (EDIT && !SETUP) r.addEventListener('click',()=>{ const [a,b]=pairOf(id); if(!a||!b||a.bye||b.bye) return; picks[id]=k; clearUp(id); save(); render(); });
  return r;
}
function matchEl(side,r,i){
  const id = side==='F' ? 'F' : mid(side,r,i);
  const [a,b] = side==='F' ? finalPair() : pair(side,r,i);
  const w = SETUP ? null : resolve(a,b,id);
  const st = k => w ? ((k===0?a:b)===w ? 'win':'lose') : '';
  const m = el('div','match'); m.dataset.id=id;
  m.append(row(a,id,0,st(0)), row(b,id,1,st(1)));
  return m;
}
function branch(side,r,i){
  const b = el('div','branch');
  if (r>0){ const f=el('div','feeders'); f.append(branch(side,r-1,2*i), branch(side,r-1,2*i+1)); b.append(f); }
  const w = el('div','match-wrap'+(r===0?' leaf':'')+(r>0?' has-feeders':'')+(r===ROUNDS-1?' root':''));
  w.append(matchEl(side,r,i)); b.append(w); return b;
}
function render(){
  document.body.classList.toggle('setup', SETUP);
  const t=$('#title'), s=$('#subtitle');
  t.textContent = data.title; s.textContent = data.subtitle;
  for (const [n,key] of [[t,'title'],[s,'subtitle']]){
    n.contentEditable = SETUP ? 'plaintext-only' : 'false';
    n.oninput = () => { data[key]=n.textContent.trim(); save(); };
  }
  document.title = (data.title||'NOROSHI') + ' — Bracket';
  $('#hint').textContent = !EDIT ? '' : SETUP
    ? 'TYPE NAMES INTO THE FIRST ROUND (Enter = next slot) · leave a slot empty for a BYE · title & subtitle are editable too · press DONE when finished'
    : 'HOST MODE — click a name to advance them · changes are saved in this browser · use COPY SHARE LINK or EXPORT JSON to publish';
  $('#btnSetup').textContent = SETUP ? 'Done' : 'Enter names';
  const root = $('#bracket'); root.replaceChildren();
  const L = el('div','side left'); L.append(branch('L',ROUNDS-1,0));
  const R = el('div','side right'); R.append(branch('R',ROUNDS-1,0));
  const C = el('div','center');
  const crest = el('img','crest'); crest.src='assets/logo.png'; crest.alt='';
  let champ = SETUP ? null : champion(); if (champ && champ.bye) champ = null;
  const cb = el('div','champ'+(champ?' has':' empty')); cb.append(el('small','','CHAMPION 狼'), el('b','', champ ? champ.name : 'TBD'));
  C.append(crest, el('div','lbl','Grand Final'), matchEl('F',0,0), cb);
  root.append(L,C,R);
}

/* ---------- host tools ---------- */
const dlg = $('#dlg');
function openDlg(title,text,{note='',ok='Save',readonly=false,onOk}={}){
  $('#dlgTitle').textContent=title; $('#dlgText').value=text; $('#dlgText').readOnly=readonly;
  $('#titleWrap').style.display='none'; $('#dlgNote').textContent=note; $('#dlgOk').textContent=ok; dlg._ok=onOk; dlg.showModal();
}
$('#dlgForm').addEventListener('submit',e=>{ if(e.submitter && e.submitter.value==='ok' && dlg._ok) dlg._ok(); });
$('#btnSetup').onclick = () => { SETUP=!SETUP; if(!SETUP){ build(); } save(); render(); };
$('#selSize').onchange = e => {
  const n=+e.target.value; const keep=data.players.slice(0,n); while(keep.length<n) keep.push('');
  if (data.players.slice(n).some(Boolean) && !confirm('Smaller bracket: the extra names will be dropped. Continue?')){ e.target.value=String(data.size); return; }
  data.size=n; data.players=keep; picks={}; build(); save(); render();
};
$('#btnPaste').onclick = () => openDlg('Paste player list',data.players.filter(Boolean).join('\n'),
  {note:'One name per line, in bracket order (1 plays 2, 3 plays 4 …). The bracket resizes to fit (up to 32).',
   onOk(){ const list=$('#dlgText').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,32);
     let n=4; while(n<list.length) n*=2; data.size=n; data.players=list.concat(Array(n-list.length).fill('')); picks={}; build(); save(); render(); }});
$('#btnReset').onclick = () => { if(confirm('Clear all winners?')){ picks={}; save(); render(); } };
$('#btnShare').onclick = () => {
  const url = location.origin + location.pathname.replace(/index\.html$/,'') + '#d=' + b64e(current());
  const done = () => alert('Share link copied. Anyone who opens it sees this bracket (view only).\nRe-copy it after you change names or winners.');
  (navigator.clipboard ? navigator.clipboard.writeText(url).then(done,()=>openDlg('Share link',url,{readonly:true,ok:'Close'})) : openDlg('Share link',url,{readonly:true,ok:'Close'}));
};
$('#btnExport').onclick = () => { const out = JSON.stringify(current(),null,2);
  openDlg('bracket.json',out,{note:'Paste this over bracket.json in your GitHub repo and commit — the public site updates for everyone.',ok:'Copy',readonly:true,onOk(){ navigator.clipboard && navigator.clipboard.writeText(out); }}); };
load();
