{
'use strict';
/* ---------- içerik ---------- */
const ADLAR={tarih:['Dünya tarihi','Tarih'],turkiye:['Türk tarihi','Türk tarihi'],cografya:['Coğrafya','Coğrafya'],evren:['Evren, fizik, kimya','Evren'],canli:['İnsan ve doğa','İnsan, doğa'],edebiyat:['Edebiyat','Edebiyat'],sanat:['Sanat ve mimari','Sanat'],sahne:['Müzik, sinema, spor','Müzik, film'],dusunce:['Felsefe ve psikoloji','Felsefe'],toplum:['Ekonomi, hukuk, siyaset','Toplum'],teknoloji:['Teknoloji','Teknoloji'],inanc:['Mitoloji ve dinler','Mitoloji']};
const DUZEY=['Yeni başlayan','Meraklı','Bilgili','Donanımlı','Birikimli','Usta'];
const T=ICERIK.topics,TM={},LM={};
T.forEach((t,i)=>{t.ad=ADLAR[t.id][0];t.kisa=ADLAR[t.id][1];t.renk='c'+i%4;TM[t.id]=t;t.l.forEach((l,n)=>{l.id=t.id+'.'+n;l.konu=t;LM[l.id]=l})});
const W=ICERIK.words.map(([v,w,m,s,g])=>({v,w,m,s,g})),WM={};W.forEach(w=>WM[w.w]=w);

/* ---------- yardımcılar ---------- */
const $=(s,k=document)=>k.querySelector(s),ekran=$('#ekran'),alt=$('#alt');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const gunNo=(d=new Date())=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const kar=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const virgul=n=>n.toFixed(1).replace('.',',');

/* ---------- kayıt ---------- */
const ANAHTAR='dagarcik.v1';
const bos=()=>({v:1,t:0,taban:null,test:null,bitti:{},yanit:{},srs:{},gun:{},odak:'',oturum:null,not:[]});
let S=bos(),buluta=null,bulutZaman=0,bulutDurum='yerel';
const gecerli=x=>x&&typeof x==='object'&&x.v===1&&x.srs&&x.gun&&x.bitti&&x.yanit;
try{const x=JSON.parse(localStorage.getItem(ANAHTAR));if(gecerli(x))S={...bos(),...x}}catch{}
const acilis=S.t;
const yerelYaz=()=>{try{localStorage.setItem(ANAHTAR,JSON.stringify(S))}catch{}};
function kaydet(){S.t=Date.now();yerelYaz();if(buluta){clearTimeout(bulutZaman);bulutZaman=setTimeout(bulutaYaz,900)}}
let yaziyor=false;
async function bulutaYaz(){
  if(!buluta)return;
  if(yaziyor){bulutZaman=setTimeout(bulutaYaz,900);return}
  yaziyor=true;
  try{await buluta.set({t:S.t,veri:JSON.stringify(S)});bulutDurum='bulut'}catch{bulutDurum='hata'}
  yaziyor=false;
}
async function bulutBagla(){
  if(!window.claude?.use)return;
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    if(!db||!user)return;
    const kim=await user.id();if(!kim)return;
    const belge=db.doc('data/users/'+kim+'/durum');
    let ilk=true;
    belge.onSnapshot(s=>{
      if(s.metadata?.fromCache&&ilk&&!s.exists)return;
      let uzak=null;if(s.exists){try{uzak=JSON.parse(s.data().veri)}catch{}}
      /* ilk yanıtta, bu cihazın açılıştaki kaydından yeni olan hesap kaydı her zaman kazanır */
      const ilkYanit=ilk&&!s.metadata?.fromCache;
      if(gecerli(uzak)&&(ilkYanit?uzak.t>acilis:uzak.t>S.t&&!kos)){
        const h=location.hash;clearInterval(sayac);kos=null;S={...bos(),...uzak};yerelYaz();
        if(h==='#ders'||h==='#test')location.replace('#bugun');else ciz();
      }
      if(ilk&&!s.metadata?.fromCache){ilk=false;buluta=belge;bulutDurum='bulut';if(S.t&&(!gecerli(uzak)||S.t>uzak.t))bulutaYaz()}
    },()=>{bulutDurum='hata'});
  }catch{}
}

/* ---------- düzey ve tekrar ---------- */
const ARA=[1,2,7,21,60,150];
function puanla(id,ok){const e=S.srs[id],k=ok?Math.min((e?e[0]:0)+1,5):0;S.srs[id]=[k,gunNo()+ARA[k]]}
const taban=k=>S.taban?.[k]??0;
const dogruSay=l=>(S.yanit[l.id]||[]).filter(Boolean).length;
function duzey(t){
  let n=0;
  for(let v=1;v<=5;v++){
    const ls=t.l.filter(l=>l.v===v);
    if(ls.some(l=>S.bitti[l.id])? ls.every(l=>S.bitti[l.id])&&ls.reduce((a,l)=>a+dogruSay(l),0)>=ls.length*2 : v<=taban(t.id))n=v;
    else if(v<=taban(t.id)&&!ls.every(l=>S.bitti[l.id]))n=v;
    else break;
  }
  return n;
}
function kelimeDuzey(){let n=0;for(let v=1;v<=5;v++){const ws=W.filter(w=>w.v===v),b=ws.filter(w=>S.srs['w:'+w.w]?.[0]>=2).length;if(v<=taban('kelime')||b>=ws.length*.7)n=v;else break}return n}
const genel=()=>(T.reduce((a,t)=>a+duzey(t),0)+kelimeDuzey())/(T.length+1);
const vade=()=>{const g=gunNo();return Object.keys(S.srs).filter(id=>S.srs[id][1]<=g&&(id.startsWith('w:')?WM[id.slice(2)]:LM[id.slice(2,id.lastIndexOf('.'))])).sort((a,b)=>S.srs[a][0]-S.srs[b][0]||S.srs[a][1]-S.srs[b][1])};
/* önce düzeyinin üstü, sonra testte atlanan dersler */
const sirali=t=>[...t.l.filter(l=>l.v>taban(t.id)),...t.l.filter(l=>l.v<=taban(t.id)).reverse()].filter(l=>!S.bitti[l.id]);
function dersSec(n){
  const sec=[];
  if(S.odak&&TM[S.odak])sec.push(...sirali(TM[S.odak]).slice(0,n));
  const son=t=>Math.max(0,...t.l.map(l=>S.bitti[l.id]||0));
  for(const t of kar(T).sort((a,b)=>son(a)-son(b)||duzey(a)-duzey(b))){
    if(sec.length>=n)break;
    if(t.id===S.odak)continue;
    const l=sirali(t)[0];if(l)sec.push(l);
  }
  return sec;
}
function kelimeSec(n){const b=taban('kelime'),y=W.filter(w=>!S.srs['w:'+w.w]);const ust=y.filter(w=>w.v>b),al=y.filter(w=>w.v<=b).reverse();const out=[];for(const v of[1,2,3,4,5]){out.push(...kar(ust.filter(w=>w.v===v)))}return[...out,...al].slice(0,n)}

/* ---------- günlük oturum ---------- */
function plan(){
  const v=vade(),n=v.length;
  return{tekrar:v.slice(0,n>20?20:14),ders:dersSec(n<6?3:n<=20?2:1),kelime:kelimeSec(n<=14?5:3)};
}
const dersAdim=l=>[{k:'ders',id:l.id},...[0,1,2].map(q=>({k:'soru',id:l.id,q}))];
const tekrarAdim=id=>id.startsWith('w:')?{k:'ksoru',w:id.slice(2),tur:Math.random()<.5?'bosluk':'anlam',t:1}:{k:'soru',id:id.slice(2,id.lastIndexOf('.')),q:+id.slice(id.lastIndexOf('.')+1),t:1};
function oturumKur(){
  const p=plan(),a=[];
  kar(p.tekrar).forEach(id=>a.push(tekrarAdim(id)));
  const [d1,...dk]=p.ders;
  if(d1)a.push(...dersAdim(d1));
  p.kelime.forEach(w=>a.push({k:'kelime',w:w.w}));
  kar(p.kelime).forEach((w,i)=>a.push({k:'ksoru',w:w.w,tur:i%2?'anlam':'bosluk'}));
  dk.forEach(l=>a.push(...dersAdim(l)));
  if(d1||p.tekrar.length)a.push({k:'yaz',id:(dk[0]||d1)?.id||'',w:p.kelime[0]?.w||''});
  return{gun:gunNo(),a,i:0,sn:0,ok:0,top:0,metin:'',gunluk:1};
}
const gunKay=()=>S.gun[gunNo()]||(S.gun[gunNo()]={sn:0,ok:0,top:0,tam:0});
let kos=null,sayac=null;
function baslat(o){
  kos=o;if(o.gunluk)S.oturum=o;kaydet();
  if(location.hash==='#ders')ciz();else location.hash='ders';
  clearInterval(sayac);sayac=setInterval(()=>{if(!kos||document.hidden)return;kos.sn++;gunKay().sn++;const e=$('#sure');if(e)e.textContent=sureYaz(kos.sn);if(kos.sn%20===0)kaydet()},1000);
}
function durdur(){clearInterval(sayac);if(kos){kos=null;kaydet()}}
const sureYaz=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function ileri(){
  kos.i++;
  if(kos.i>=kos.a.length){
    if(kos.gunluk){gunKay().tam=1;S.oturum=null}
    const b=kos;clearInterval(sayac);kos=null;kaydet();bitis(b);
  }else{kaydet();calisCiz()}
}

/* ---------- soru üretimi ---------- */
function kelimeSorusu(w,tur){
  const diger=kar(W.filter(x=>x!==w&&x.v===w.v&&!(w.g&&x.g===w.g))).slice(0,3),d=[w,...diger];
  if(tur==='bosluk')return{q:esc(w.s).replace(/\{(.+?)\}/,'<span class="bosluk" role="img" aria-label="boşluk"></span>'),et:'Boşluğa hangisi gelir?',s:d.map(x=>x.w),ac:w.w+': '+w.m};
  return{q:esc(w.w),et:'Ne demek?',s:d.map(x=>x.m),ac:w.s.replace(/[{}]/g,'')};
}
function soruKur({etiket,soruH,siklar,aciklama,bilmem,bitince}){
  const s=kar(siklar.map((x,i)=>[x,i===0]));
  const g=$('.govde');
  g.innerHTML=`<p class="etiket">${etiket}</p><h1 class="soru" tabindex="-1">${soruH}</h1><div class="siklar">${s.map(([x],i)=>`<button class="sik" data-i="${i}"><span>${esc(x)}</span></button>`).join('')}</div>${bilmem?'<button class="bilmem">Bilmiyorum</button>':''}<div class="acik" role="status"></div>`;
  const b=[...g.querySelectorAll('.sik')];let kapandi=false;
  const yanit=n=>{
    if(kapandi)return;kapandi=true;const ok=n>=0&&s[n][1];
    if(!aciklama){bitince(ok);return}
    b.forEach((e,i)=>{e.disabled=true;if(s[i][1]){e.classList.add('d');e.insertAdjacentHTML('beforeend','<em>Doğru</em>')}else if(i===n){e.classList.add('y');e.insertAdjacentHTML('beforeend','<em>Senin cevabın</em>')}else e.classList.add('sonuk')});
    $('.bilmem',g)?.remove();
    $('.acik',g).innerHTML=`<b>${ok?'Doğru.':'Olmadı, bu soru yeniden gelecek.'}</b>${esc(aciklama)}`;
    altDugme('Devam',ileri);bitince(ok);
    $('.altb').scrollIntoView({block:'end'});
  };
  b.forEach((e,i)=>e.onclick=()=>yanit(i));
  if(bilmem)$('.bilmem',g).onclick=()=>yanit(-1);
  tus=k=>{if(!kapandi&&b[k-1])yanit(k-1)};
}
let tus=null;
function altDugme(ad,f,odak=true){const a=$('.altb');a.innerHTML=ad?`<button class="buton">${ad}</button>`:'';if(ad){const d=$('button',a);d.onclick=f;if(odak)d.focus({preventScroll:true})}}
addEventListener('keydown',e=>{if(/TEXTAREA|INPUT|SELECT/.test(e.target.tagName))return;if(/^[1-4]$/.test(e.key)&&tus&&$('.sik'))tus(+e.key)});

function kabuk(baslik,oran,cik){
  alt.hidden=true;ekran.className='calisma';
  ekran.innerHTML=`<div class="cal"><div class="calust"><div class="ic"><div class="satir"><button id="cik">Çık</button><span>${baslik}</span></div><div class="ilerle"><i style="width:${oran}%"></i></div></div></div><div class="govde ic"></div><div class="altb ic"></div></div>`;
  $('#cik').onclick=cik;scrollTo(0,0);
}
function cevapla(st,ok){
  kos.top++;if(ok)kos.ok++;const g=gunKay();g.top++;if(ok)g.ok++;
  if(!st.d){
    st.d=1;
    if(st.k==='soru'){
      const id='q:'+st.id+'.'+st.q;(S.yanit[st.id]||(S.yanit[st.id]=[0,0,0]))[st.q]=ok?1:0;
      /* her dersten bir soru ve yanlış yapılanların hepsi tekrar listesine girer */
      if(st.t||S.srs[id]||!ok||st.q===(+st.id.split('.')[1])%3)puanla(id,ok);
      if(!st.t&&[0,1,2].every(q=>kos.a.some(x=>x.k==='soru'&&x.id===st.id&&x.q===q&&x.d)))S.bitti[st.id]=gunNo();
    }else puanla('w:'+st.w,ok);
    if(!ok){const y={...st,t:1,tekrar:1};const son=kos.a.findIndex(x=>x.k==='yaz'),yer=Math.min(kos.i+5,son<0?kos.a.length:son);kos.a.splice(Math.max(yer,kos.i+1),0,y)}
  }
  kaydet();
}
function calisCiz(){
  const st=kos.a[kos.i];tus=null;
  kabuk(`<span id="sure">${sureYaz(kos.sn)}</span>${kos.gunluk?' / 15 dk':''}`,kos.i/kos.a.length*100,()=>{location.hash=kos.don||'bugun'});
  const g=$('.govde');
  if(st.k==='ders'){
    const l=LM[st.id];
    g.innerHTML=`<p class="etiket">${l.konu.ad}, ${l.v}. düzey</p><h1 tabindex="-1">${esc(l.t)}</h1><p class="oku">${esc(l.b)}</p><p class="akil"><small>Aklında kalsın</small>${esc(l.k)}</p>`;
    altDugme('Okudum, sor bakalım',ileri,false);
  }else if(st.k==='soru'){
    const l=LM[st.id],q=l.q[st.q];
    soruKur({etiket:l.konu.ad+(st.tekrar?', bir daha':st.t?', tekrar':''),soruH:esc(q[0]),siklar:q[1],aciklama:q[2],bitince:ok=>cevapla(st,ok)});
  }else if(st.k==='kelime'){
    const w=WM[st.w];
    g.innerHTML=`<p class="etiket">Yeni kelime</p><h1 class="buyuk" tabindex="-1">${esc(w.w)}</h1><p class="oku">${esc(w.m)}</p><p class="ornek">${esc(w.s).replace(/\{(.+?)\}/,'<mark>$1</mark>')}</p><p class="soft" style="margin-top:22px">Bir kez yüksek sesle oku, sonra içinden kendi cümleni kur.</p>`;
    altDugme('Tamam',ileri,false);
  }else if(st.k==='ksoru'){
    const w=WM[st.w],s=kelimeSorusu(w,st.tur);
    soruKur({etiket:'Kelime: '+s.et,soruH:s.q,siklar:s.s,aciklama:s.ac,bitince:ok=>cevapla(st,ok)});
  }else{
    const l=LM[st.id],w=st.w;
    g.innerHTML=`<p class="etiket">Son bir dakika</p><h1 tabindex="-1">Şimdi sen anlat</h1><p style="margin:14px 0">${l?`“${esc(l.t)}” dersini bilmeyen bir arkadaşına iki üç cümleyle anlat.`:'Bugün aklında kalan bir şeyi iki üç cümleyle anlat.'}${w?` İçinde <b>${esc(w)}</b> kelimesi geçsin.`:''}</p><textarea id="yazi" aria-label="Anlatımın" placeholder="Buraya yaz"></textarea><div class="acik"></div>`;
    const y=$('#yazi');y.value=kos.metin||'';y.oninput=()=>{kos.metin=y.value;kaydet()};
    const bitir=()=>{if(y.value.trim()){S.not.unshift({g:gunNo(),b:l?.t||'',m:y.value.trim()});S.not=S.not.slice(0,60)}ileri()};
    altDugme('Bitir',()=>{
      if(!y.value.trim()||!l)return bitir();
      $('.acik').innerHTML=`<p class="akil"><small>Dersin özü buydu, senin anlatımında var mı?</small>${esc(l.k)}</p>`;
      altDugme('Günü tamamla',bitir);$('.acik').scrollIntoView({block:'center'});
    },false);
  }
  $('h1',g)?.focus({preventScroll:true});
}
function bitis(b){
  kabuk('',100,()=>{location.hash=b.don||'bugun'});
  const d=[...new Set(b.a.filter(x=>x.k==='ders').map(x=>x.id))],k=b.a.filter(x=>x.k==='kelime').map(x=>x.w);
  $('.govde').innerHTML=`<svg width="86" height="129" aria-hidden="true" style="--ic:#ffd9d1"><use href="#lale"/></svg><h1 tabindex="-1" style="margin-top:14px">${b.gunluk?'Bugünlük tamam':'Bitti'}</h1><p style="margin-top:12px;font-size:18px">${b.top?`${b.top} sorunun ${b.ok} tanesini bildin, `:''}${Math.max(1,Math.round(b.sn/60))} dakika çalıştın.${b.gunluk?` ${seri()} gündür aralıksız buradasın.`:''}</p>${d.length?`<ul class="plan">${d.map(i=>`<li><span>${esc(LM[i].k)}</span></li>`).join('')}</ul>`:''}${k.length?`<p style="margin-top:16px"><b>Yeni kelimelerin:</b> ${k.map(esc).join(', ')}</p>`:''}`;
  altDugme('Tamam',()=>{location.hash=b.don||'bugun'});
}
function seri(){let g=gunNo(),n=0;if(!S.gun[g]?.tam)g--;while(S.gun[g]?.tam){n++;g--}return n}

/* ---------- seviye testi ---------- */
const TK=[...T.map(t=>t.id),'kelime'];
function testBasla(){if(!S.test)S.test={r:{},i:0};kaydet();if(location.hash==='#test')ciz();else location.hash='test'}
/* 3. düzeyden başlar; bilince yukarı, bilmeyince aşağı gider */
function siradaki(k){const r=S.test.r[k]||[];if(!r.length)return 3;const [v,ok]=r[r.length-1];if(r[0][1]){return ok&&v<5?v+1:0}return !ok&&v>1?v-1:0}
const sonuc=k=>Math.max(0,...(S.test.r[k]||[]).filter(x=>x[1]).map(x=>x[0]));
function testCiz(){
  if(!S.test){location.replace('#bugun');return}
  for(let tur=0;tur<3;tur++)for(const k of TK){
    if((S.test.r[k]||[]).length!==tur)continue;const v=siradaki(k);if(!v)continue;
    const say=TK.reduce((a,x)=>a+(S.test.r[x]||[]).length,0),kalan=TK.reduce((a,x)=>{const r=S.test.r[x]||[];return a+(!r.length?3:siradaki(x)?3-r.length:0)},0);
    kabuk('Seviye testi',say/(say+kalan)*100,()=>{location.hash='bugun'});
    let q;
    if(k==='kelime'){const w=kar(W.filter(w=>w.v===v))[0],s=kelimeSorusu(w,'anlam');q={etiket:'Kelime: Ne demek?',soruH:s.q,siklar:s.s}}
    else{const p=TM[k].p.find(p=>p[0]===v);q={etiket:TM[k].ad,soruH:esc(p[1]),siklar:p[2]}}
    soruKur({...q,bilmem:1,bitince:ok=>{(S.test.r[k]||(S.test.r[k]=[])).push([v,ok?1:0]);kaydet();testCiz()}});
    $('.soru').focus({preventScroll:true});return;
  }
  S.taban={};TK.forEach(k=>S.taban[k]=sonuc(k));S.test=null;kaydet();
  kabuk('',100,()=>{location.hash='bugun'});
  const s=[...T].sort((a,b)=>taban(b.id)-taban(a.id));
  $('.govde').innerHTML=`<p class="etiket">Sonucun</p><h1 tabindex="-1">${DUZEY[Math.round(genel())]}, 5 üzerinden ${virgul(genel())}</h1><p style="margin:12px 0 18px">Kısa bir testle çıkan bu sonuç yaklaşıktır. Günlük derslerin her konuda bulunduğun düzeyden başlayacak; atlanan dersler sonra karşına çıkacak.</p>${cubuklar([...s.map(t=>[t.ad,taban(t.id)]),['Kelime',taban('kelime')]])}`;
  altDugme('İlk güne başla',()=>{baslat(oturumKur())});
}
const cubuklar=a=>a.map(([ad,n])=>`<div class="cubuk"><span>${ad}</span><div><i style="width:${n*20}%"></i></div><b>${n}</b></div>`).join('');

/* ---------- sayfalar ---------- */
const lale=(x,y,b,d)=>`<svg class="lale" aria-hidden="true" style="right:${x}px;top:${y}px;transform:rotate(${d}deg)" width="${b}" height="${b*1.5}"><use href="#lale"/></svg>`;
const BOY=[92,84,96,88,100,86,94,82,97,89,93,87];
const raf=()=>`<div class="raf">${T.map((t,i)=>{const d=duzey(t);return`<a class="sirt ${t.renk}" style="height:${BOY[i]}%" href="#konu-${t.id}" aria-label="${t.ad}, düzey ${d}"><span>${t.kisa}</span><i>${[5,4,3,2,1].map(n=>`<u class="${n<=d?'d':''}"></u>`).join('')}</i></a>`}).join('')}</div>`;
function sBugun(){
  if(!S.taban){
    const s=S.test;
    ekran.innerHTML=`<header class="kapak">${lale(-14,18,110,14)}<div class="ic"><p class="ust"><b style="color:#fff">Dağarcık</b></p><h1 style="max-width:9.5em">Günde 15 dakika, her konuda sözün olsun</h1><p style="margin-top:14px;max-width:34em">12 konu, 120 kısa ders ve 200 kelime. Önce nerede olduğuna bakalım.</p>${raf()}</div></header><section class="bolum ic"><div class="yan" style="margin:0"><button class="buton" id="test">${s?'Seviye testine devam et':'Seviyemi bul'}</button><button class="buton ikinci" id="atla">Testsiz, en baştan başla</button></div><p class="soft" style="margin-top:14px">Test yaklaşık 30 soru, 6-8 dakika sürer. Bilmediğinde tahmin etme, “Bilmiyorum”a bas; yarıda bırakıp sonra dönebilirsin.</p></section>`;
    $('#test').onclick=testBasla;
    $('#atla').onclick=()=>{S.taban={};TK.forEach(k=>S.taban[k]=0);S.test=null;kaydet();ciz()};
    return;
  }
  const g=gunNo(),bug=S.gun[g],tam=bug?.tam,o=S.oturum&&S.oturum.gun===g?S.oturum:null,p=o?null:plan(),h=new Date().getHours(),d=genel();
  const kal=o?Math.max(1,Math.round((o.a.length-o.i)*.36)):0;
  const satir=o?`<ul class="plan">${[['Tekrar',x=>x.t&&!x.tekrar],['Dersler',x=>x.k==='ders'],['Yeni kelime',x=>x.k==='kelime']].map(([ad,f])=>{const a=o.a.map((x,i)=>[x,i]).filter(([x])=>f(x));return a.length?`<li class="${a.every(([,i])=>i<o.i)?'ok':''}"><span>${ad}${ad==='Dersler'?': '+a.map(([x])=>esc(LM[x.id].t)).join('; '):''}</span><span>${a.length}</span></li>`:''}).join('')}</ul>`
  :`<ul class="plan">${p.tekrar.length?`<li><span>Hatırlama soruları</span><span>${p.tekrar.length} soru</span></li>`:''}${p.ders.length?`<li><span>Kısa ders: ${p.ders.length} konu${S.odak&&TM[S.odak]?', önce '+TM[S.odak].ad:''}</span><span>${p.ders.length*3} soru</span></li>`:''}${p.kelime.length?`<li><span>Yeni kelime</span><span>${p.kelime.length} kelime</span></li>`:''}<li><span>Kendi cümlelerinle anlat</span><span>1 dk</span></li></ul>`;
  const bosplan=p&&!p.tekrar.length&&!p.ders.length&&!p.kelime.length;
  ekran.innerHTML=`<header class="kapak">${lale(-12,10,92,14)}<div class="ic"><p class="ust"><b style="color:#fff">Dağarcık</b></p><h1>${tam?'Bugünü tamamladın':h<12?'Günaydın':h<18?'İyi günler':'İyi akşamlar'}</h1><p style="margin-top:10px;max-width:min(19em,78%)">${DUZEY[Math.round(d)]} düzeyindesin: 5 üzerinden ${virgul(d)}.${seri()?` ${seri()} günlük serin var.`:''}</p>${raf()}</div></header>
  <section class="bolum ic"><h2>${tam?'Biraz daha ister misin?':'Bugünün 15 dakikası'}</h2>${bosplan?'<p style="margin-top:10px">Bütün dersleri bitirdin. Vadesi gelen tekrarlar burada görünecek.</p>':satir}
  <div class="satir" style="margin:6px 0 18px"><label for="odak">Ders konusu</label><select id="odak"><option value="">Karışık (önerilen)</option>${T.map(t=>`<option value="${t.id}"${S.odak===t.id?' selected':''}>${t.ad}</option>`).join('')}</select></div>
  ${bosplan?'':`<button class="buton${tam?' ikinci':''}" id="basla">${o?`Kaldığın yerden sürdür, yaklaşık ${kal} dk`:tam?'Bir tur daha çalış':'Başla'}</button>`}</section>
  <section class="ic" style="padding-bottom:30px"><h2>Son yedi gün</h2><div class="hafta">${[6,5,4,3,2,1,0].map(k=>{const x=S.gun[g-k],ad=new Date((g-k)*864e5).toLocaleDateString('tr-TR',{weekday:'short',timeZone:'UTC'}),dk=Math.round((x?.sn||0)/60);return`<div class="${x?.tam?'tam':x?.top?'az':''}${k?'':' bu'}">${ad}<br>${dk} dk</div>`}).join('')}</div></section>`;
  $('#odak').onchange=e=>{S.odak=e.target.value;if(o&&!o.i)S.oturum=null;kaydet();ciz()};
  if($('#basla'))$('#basla').onclick=()=>baslat(o||oturumKur());
}
const ustB=(b,a,geri='')=>`<header class="kapak" style="padding-bottom:26px">${lale(-10,8,84,14)}<div class="ic">${geri}<h1 style="max-width:85%">${b}</h1><p style="margin-top:10px;max-width:80%">${a}</p></div></header>`;
const dolu=n=>`<span class="dolu" aria-hidden="true">${[1,2,3,4,5].map(i=>`<u class="${i<=n?'d':''}"></u>`).join('')}</span>`;
function sKonular(){
  ekran.innerHTML=ustB('Konular','Tek bir konuya yoğunlaşmak istersen buradan gir.')+`<section class="bolum ic"><ul class="liste">${T.map(t=>`<li><a class="sat" href="#konu-${t.id}"><i class="kitap ${t.renk}"></i><span class="ad"><b>${t.ad}</b>${dolu(duzey(t))}</span><span class="sag">${t.l.filter(l=>S.bitti[l.id]).length}/${t.l.length} ders</span></a></li>`).join('')}</ul></section>`;
}
function sKonu(id){
  const t=TM[id],d=duzey(t),s=sirali(t)[0];
  ekran.innerHTML=ustB(t.ad,`${DUZEY[d]}, 5 üzerinden ${d}`,'<a class="geri" href="#konular">Bütün konular</a>')+`<section class="bolum ic">${s?`<button class="buton" id="sira">Sıradaki ders: ${esc(s.t)}</button>`:'<p>Bu konudaki bütün dersleri bitirdin.</p>'}<ul class="liste" style="margin-top:22px">${t.l.map(l=>`<li><button class="sat" data-l="${l.id}"><span class="ad"><b>${esc(l.t)}</b><span class="soft kucuk">${l.v}. düzey</span></span><span class="sag">${S.bitti[l.id]?dogruSay(l)+'/3 doğru':''}</span></button></li>`).join('')}</ul></section>`;
  const ac=l=>baslat({a:dersAdim(l),i:0,sn:0,ok:0,top:0,don:'konu-'+id});
  if(s)$('#sira').onclick=()=>ac(s);
  ekran.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>ac(LM[b.dataset.l]));
}
let ara='',suz='hepsi';
function sKelimeler(){
  const bil=W.filter(w=>S.srs['w:'+w.w]);
  ekran.innerHTML=ustB('Kelimeler',`${W.length} kelimenin ${bil.length} tanesiyle tanıştın, ${bil.filter(w=>S.srs['w:'+w.w][0]>=3).length} tanesi yerleşti.`)+`<section class="bolum ic"><button class="buton" id="kc">10 kelime çalış</button><div class="yan"><input type="search" id="ara" placeholder="Kelime veya anlam ara" aria-label="Kelime veya anlam ara"><select id="suz" aria-label="Liste"><option value="hepsi">Bütün kelimeler</option><option value="bilinen">Tanıştıklarım</option><option value="zor">Zorlandıklarım</option></select></div><ul class="liste" id="kl" style="margin-top:18px"></ul></section>`;
  const yaz=()=>{
    const q=ara.toLocaleLowerCase('tr'),r=W.filter(w=>(suz==='hepsi'||(suz==='bilinen'?S.srs['w:'+w.w]:S.srs['w:'+w.w]?.[0]===0))&&(!q||(w.w+' '+w.m).toLocaleLowerCase('tr').includes(q)));
    $('#kl').innerHTML=r.map(w=>{const e=S.srs['w:'+w.w];return`<li class="kel"><small>${!e?'Yeni':e[0]===0?'Zorlandın':e[0]>=3?'Yerleşti':'Öğreniyorsun'}</small><b>${esc(w.w)}</b><p>${esc(w.m)}</p><p>${esc(w.s.replace(/[{}]/g,''))}</p></li>`}).join('')||'<li class="kel soft">Bu listede kelime yok.</li>';
  };
  $('#ara').value=ara;$('#suz').value=suz;$('#ara').oninput=e=>{ara=e.target.value;yaz()};$('#suz').onchange=e=>{suz=e.target.value;yaz()};yaz();
  $('#kc').onclick=()=>{
    const v=vade().filter(i=>i.startsWith('w:')).slice(0,6).map(i=>WM[i.slice(2)]),y=kelimeSec(10-v.length);
    let l=[...v,...y];if(l.length<10)l=[...l,...kar(W.filter(w=>!l.includes(w))).slice(0,10-l.length)];
    baslat({a:[...y.map(w=>({k:'kelime',w:w.w})),...kar(l).map((w,i)=>({k:'ksoru',w:w.w,tur:i%2?'anlam':'bosluk'}))],i:0,sn:0,ok:0,top:0,don:'kelimeler'});
  };
}
function sGelisim(){
  const g=Object.values(S.gun),dk=Math.round(g.reduce((a,x)=>a+x.sn,0)/60),top=g.reduce((a,x)=>a+x.top,0),ok=g.reduce((a,x)=>a+x.ok,0);
  ekran.innerHTML=`<header class="kapak" style="padding-bottom:26px">${lale(-10,8,84,14)}<div class="ic"><h1>Gelişim</h1><p style="margin-top:10px">${DUZEY[Math.round(genel())]}, 5 üzerinden ${virgul(genel())}</p><div class="sayilar"><div><b>${dk}</b><span>dakika</span></div><div><b>${Object.keys(S.bitti).length}</b><span>ders bitti</span></div><div><b>${top?'%'+Math.round(ok/top*100):'0'}</b><span>doğru cevap</span></div></div></div></header>
  <section class="bolum ic"><h2 style="margin-bottom:12px">Konu konu düzeyin</h2>${cubuklar([...T.map(t=>[t.ad,duzey(t)]),['Kelime',kelimeDuzey()]])}<p class="soft kucuk" style="margin-top:12px">Bir düzey, o düzeydeki iki dersi bitirip altı sorunun en az dördünü bilince dolar.</p></section>
  <section class="ic"><h2>Kendi anlatımların</h2><div id="notlar" style="margin-top:12px"></div></section>
  <section class="bolum ic"><h2>Kayıt</h2><p style="margin-top:8px" class="soft">${bulutDurum==='bulut'?'İlerlemen hesabında saklanıyor, başka cihazında da açılır.':bulutDurum==='hata'?'Hesabına kaydedilemedi, ilerlemen şimdilik bu cihazda duruyor.':'İlerlemen bu cihazda saklanıyor.'} Başka bir yere taşımak için yedek kodunu kopyala.</p>
  <div class="yan"><button class="buton ikinci" id="kop">Yedek kodunu kopyala</button><textarea id="yedek" aria-label="Yedek kodu" placeholder="Yedek kodunu buraya yapıştır" style="min-height:80px"></textarea><button class="buton ikinci" id="yuk">Yedekten yükle</button><p id="ymsg" role="status"></p><button class="buton cizgi" id="tst">Seviye testini yeniden yap</button><button class="buton cizgi" id="sil" style="color:var(--mercan)">Bütün ilerlemeyi sil</button></div></section>`;
  $('#notlar').innerHTML=S.not.length?S.not.slice(0,10).map(n=>`<div class="not"><b>${esc(n.b)}</b>\n${esc(n.m)}</div>`).join(''):'<p class="soft">Günlük çalışmanın sonunda yazdıkların burada birikir.</p>';
  const m=x=>$('#ymsg').textContent=x;
  $('#kop').onclick=async()=>{const k=JSON.stringify(S);try{await navigator.clipboard.writeText(k);m('Yedek kodu kopyalandı.')}catch{$('#yedek').value=k;$('#yedek').select();m('Kod kutuya yazıldı, oradan kopyala.')}};
  const iki=(b,ad,f)=>{let h=false;const e=b.textContent;b.onclick=()=>{if(h)return f();h=true;b.textContent=ad;setTimeout(()=>{h=false;b.textContent=e},4000)}};
  iki($('#yuk'),'Şimdiki ilerlemenin yerine geçsin mi? Yeniden bas',()=>{try{const x=JSON.parse($('#yedek').value);if(!gecerli(x))throw 0;S={...bos(),...x};kaydet();ciz();$('#ymsg').textContent='Yedek yüklendi.'}catch{m('Bu kod okunamadı. Tamamını yapıştırdığından emin ol.')}});
  iki($('#sil'),'Geri alınamaz. Silmek için yeniden bas',()=>{S=bos();kaydet();location.hash='bugun'});
  $('#tst').onclick=()=>{S.test=null;testBasla()};
}

/* ---------- yön ---------- */
function ciz(){
  const h=location.hash.slice(1)||'bugun';tus=null;
  if(h==='ders'){if(!kos){location.replace('#bugun');return}calisCiz();return}
  durdur();
  if(h==='test'){testCiz();return}
  ekran.className='';alt.hidden=!S.taban;
  const s=h.startsWith('konu-')&&TM[h.slice(5)]?'konular':h;
  alt.querySelectorAll('a').forEach(a=>a.getAttribute('href')==='#'+s?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(!S.taban)sBugun();
  else if(h.startsWith('konu-')&&TM[h.slice(5)])sKonu(h.slice(5));
  else ({konular:sKonular,kelimeler:sKelimeler,gelisim:sGelisim}[h]||sBugun)();
  scrollTo(0,0);
}
addEventListener('hashchange',ciz);
let sonGun=gunNo();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S.t)yerelYaz()}else if(gunNo()!==sonGun){sonGun=gunNo();if(!kos&&location.hash!=='#test')ciz()}});
ciz();bulutBagla();
if('serviceWorker'in navigator&&(/\.github\.io$/.test(location.hostname)||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
