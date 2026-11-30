const $ = id => document.getElementById(id);
const yen = n => '￥' + n.toLocaleString('ja-JP');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function daiji(n){
  if(!n) return '零';
  const d=['','壱','弐','参','四','伍','六','七','八','九'], small=['','拾','百','千'], big=['','萬','億','兆'];
  let s='', i=0;
  while(n>0){
    let chunk=n%10000, c='', j=0;
    while(chunk>0){ const dg=chunk%10; if(dg) c=d[dg]+small[j]+c; chunk=Math.floor(chunk/10); j++; }
    if(c) s=c+big[i]+s;
    n=Math.floor(n/10000); i++;
  }
  return s;
}
function fmtDate(v, wareki){
  if(!v) return '';
  const [y,m,d]=v.split('-').map(Number);
  if(wareki){
    // 改元日: 令和 2019-05-01 / 平成 1989-01-08 / 昭和 1926-12-25
    const k=y*10000+m*100+d;
    const [era,base]= k>=20190501?['令和',2018]: k>=19890108?['平成',1988]: ['昭和',1925];
    const r=y-base; return `${era}${r===1?'元':r}年${m}月${d}日`;
  }
  return `${y}年${m}月${d}日`;
}
const toInt = v => Math.max(0, Math.floor(Number(v)||0));
// 印紙税額（第17号の1文書・売上代金の受取書）。消費税額の記載があれば税抜、なければ税込で判定する
const STAMP=[[1e6,200],[2e6,400],[3e6,600],[5e6,1000],[1e7,2000],[2e7,4000],[3e7,6000],[5e7,1e4],[1e8,2e4],[2e8,4e4],[3e8,6e4],[5e8,1e5],[1e9,15e4]];
const stampTax = net => net<50000 ? 0 : (STAMP.find(([max])=>net<=max)||[0,2e5])[1];

function receiptHTML(kind, v){
  const tag = kind==='copy' ? '<span class="r-tag">控</span>' : '';
  const taxRows = [];
  // 登録番号がない（インボイス未登録）ときは消費税額を出さず、税込の対象額だけ表示する
  const taxCell = t => v.invoice ? `<th>消費税</th><td>${yen(t)}</td>` : '';
  if(v.a10) taxRows.push(`<tr><th>10%対象</th><td>${yen(v.a10)}</td>${taxCell(v.t10)}</tr>`);
  if(v.a8)  taxRows.push(`<tr><th>8%対象※</th><td>${yen(v.a8)}</td>${taxCell(v.t8)}</tr>`);
  const taxTable = taxRows.length ? `<table class="r-tax"><caption>内訳（税込）${v.a8?'　※軽減税率対象':''}</caption>${taxRows.join('')}</table>` : '';
  const stamp = (v.needStamp && kind==='main') ? '<div class="r-stamp">収入<br>印紙</div>' : '';
  return `<div class="receipt">
    <div class="r-head">
      <div><span class="r-title">領収書</span>${tag}</div>
      <div class="r-meta">No. ${esc(v.no)}<br>${esc(v.date)}</div>
    </div>
    <div class="r-to"><span>${esc(v.to)||'&nbsp;'}</span><span>${esc(v.hon)}</span></div>
    <div class="r-amount"><span class="lbl">金額</span><span class="num">${yen(v.total)}－</span></div>
    ${v.daiji ? `<div class="r-daiji">金 ${daiji(v.total)} 円也</div>`:''}
    <div class="r-note"><span>但し</span><span>${esc(v.note)}${v.note?' として':''}</span></div>
    <div class="r-recv">上記正に領収いたしました。　（${esc(v.pay)}）</div>
    <div class="r-foot">
      <div class="r-left">${stamp}${taxTable}</div>
      <div class="r-issuer">
        <div class="nm">${esc(v.iname)}</div>
        <div>${esc(v.iaddr)}</div>
        ${v.itel?`<div>TEL ${esc(v.itel)}</div>`:''}
        ${v.ireg?`<div>登録番号 ${esc(v.ireg)}</div>`:''}
        <div class="r-seal">印</div>
      </div>
    </div>
  </div>`;
}

function read(){
  const a10=toInt($('a10').value), a8=toInt($('a8').value);
  const t10=Math.floor(a10*10/110), t8=Math.floor(a8*8/108);
  const total=a10+a8, net=total-t10-t8;
  const card=$('pay').value==='クレジットカード';
  const ireg=$('ireg').value.trim(), invoice=!!ireg;
  // 印紙税は消費税額が領収書に記載されている場合のみ税抜で判定、記載がなければ税込で判定
  const stampBase = invoice ? net : total;
  return {
    to:$('to').value, hon:$('hon').value, no:$('no').value,
    date:fmtDate($('date').value,$('wareki').checked),
    a10,a8,t10,t8,total,net,stampBase,invoice,daiji:$('daiji').checked,
    note:$('note').value, pay:$('pay').value,
    iname:$('iname').value, iaddr:$('iaddr').value, itel:$('itel').value, ireg,
    needStamp: stampBase>=50000 && !card, card, copy:$('copy').checked
  };
}

function fit(){
  const stage=$('stage'), sheet=$('sheet');
  const w=sheet.scrollWidth; if(!w) return;
  const s=Math.min(1, stage.clientWidth/w);
  sheet.style.transform=`scale(${s})`;
  stage.style.height=(sheet.scrollHeight*s)+'px';
}

function render(){
  const v=read();
  $('sum').textContent=yen(v.total);
  $('sheet').innerHTML = receiptHTML('main',v) + (v.copy?receiptHTML('copy',v):'');
  const basis = v.invoice ? '税抜' : '税込';
  $('stampHint').textContent = v.stampBase>=50000
    ? (v.card ? 'クレジットカード払いの領収書は収入印紙が不要です。'
              : `${basis} ${yen(v.stampBase)} のため ${yen(stampTax(v.stampBase))} の収入印紙が必要です（左下の欄に貼付・消印）。`)
    : `${basis}5万円未満のため収入印紙は不要です。`;
  fit(); save();
}

const KEY='receipt-maker-v1', keep=['iname','iaddr','itel','ireg','no','copy','wareki','daiji'];
function save(){
  try{ const o={}; keep.forEach(k=>{const el=$(k); o[k]=el.type==='checkbox'?el.checked:el.value;}); localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){}
}
function load(){
  try{ const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(!o) return;
    keep.forEach(k=>{ if(k in o){const el=$(k); el.type==='checkbox'?el.checked=o[k]:el.value=o[k];} }); }catch(e){}
}
function bump(){
  const v=$('no').value, m=v.match(/^(.*?)(\d+)$/);
  $('no').value = m ? m[1]+String(Number(m[2])+1).padStart(m[2].length,'0') : v;
  render();
}

const t=new Date(); $('date').value=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
load();
$('f').addEventListener('input',render);
$('f').addEventListener('change',render);
$('f').addEventListener('submit',e=>e.preventDefault());
$('print').addEventListener('click',()=>window.print());
$('next').addEventListener('click',bump);
// afterprint は印刷をキャンセルしても発火するため、進めるかを確認する
window.addEventListener('afterprint',()=>{ if(confirm(`No. ${$('no').value} を印刷できましたか？\n「OK」で番号を次に進めます。印刷をやめた場合は「キャンセル」。`)) bump(); });
window.addEventListener('resize',fit);
document.fonts && document.fonts.ready.then(fit);
render();

// PWA: オフラインでも開けるように Service Worker を登録する（https か localhost でだけ動く。file:// では登録しない）
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
