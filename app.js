/* Blocky Builder Online — 프로토타입 v2. 화면 기획안(2026. 12. 22) 기준.
   플레이어는 하나, 내용은 data.js(엑셀에서 변환). 과마다 코딩하지 않는다. */
'use strict';
const UNITS=window.BB_UNITS||{}, TERMS=window.BB_TERMS||[];
const segs=BBLib.segs;
const LEVELS=[['BUILD','#F5C542','#2E2340'],['SHAPE','#F37021','#fff'],['EXPAND','#4CAF6A','#fff'],['SHIFT','#5BAEE6','#fff'],['CONNECT','#9B7FC7','#fff'],['CONTROL','#2B3A67','#fff']];
const STAGES=['Warm-Up','Blocky Time','Block Build','Speak & Stack','Talk to Blocky','Wrap Up'];
const STAGE_KO=['오늘의 문장을 만나요','블로키와 블록으로 배워요','빈 자리에 블록을 끼워요','말로 문장을 지어요','블로키와 이야기해요','오늘 지은 탑을 봐요'];
const ICONS=['🦊','🐰','🐻','🐱','🐶','🐼','🦁','🐸'];
const UNIT_TITLES={'1-1':['주인공 + 동작','주인공 + 동작 + 대상[단수]','주인공 + 동작 + 대상[복수]','대명사 블록','be동사 (1)']};
const unitsOf=lv=>lv===1?5:6;
const uid=(lv,bk,un)=>`L${lv}-B${bk}-U${un}`;
let LV_WITH_DATA=[];const refreshLevels=()=>{LV_WITH_DATA=[...new Set(Object.values(UNITS).map(u=>u.level))].sort();};refreshLevels();

/* ---------- 저장 ---------- */
const P=(()=>{try{return JSON.parse(localStorage.getItem('bb2')||'{}');}catch(e){return {};}})();
P.prog=P.prog||{};P.best=P.best||{};P.qa=P.qa||{};if(P.cc===undefined)P.cc=true;if(P.music===undefined)P.music=true;P.lang=P.lang||'ko';
const save=()=>{try{localStorage.setItem('bb2',JSON.stringify(P));}catch(e){}};
const S={route:'',unit:null,stage:0,idx:0,lv:1,book:1,noMic:false};
const L=o=>o?(P.lang==='ko'?o.ko:(o.en||o.ko)):'';
const ko_en=(k,e)=>P.lang==='ko'?k:e;
const $=s=>document.querySelector(s);
const app=$('#app');
const h=(tag,cls,html)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(html!==undefined)d.innerHTML=html;return d;};
const md=t=>BBLib.autoBold(BBLib.stripMarks(String(t||''))).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\[pause(:\d+)?\]/g,'');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const pickOne=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- 크기 맞춤 ---------- */
function fit(){const k=Math.min(innerWidth/928,innerHeight/580);app.style.transform=`translate(-50%,-50%) scale(${k})`;}
addEventListener('resize',fit);fit();

/* ---------- 타이머 · 화면 수명 ---------- */
let RT=0,timers=[],raf=null;
const later=(fn,ms)=>{const my=RT;const t=setTimeout(()=>{if(my===RT)fn();},window.BB_FAST?Math.min(ms,15):ms);timers.push(t);return t;};
function reset(){RT++;timers.forEach(clearTimeout);timers=[];if(raf){cancelAnimationFrame(raf);raf=null;}stopSpeech();stopListen();}

/* ---------- 음성(TTS) ---------- */
const synth=window.speechSynthesis;let voices=[];
if(synth){voices=synth.getVoices();synth.onvoiceschanged=()=>voices=synth.getVoices();}
const pickVoice=l=>{const re=l==='ko'?/ko/i:/en[-_]?(US|GB)/i;return voices.find(v=>re.test(v.lang)&&/Google|Yuna|Samantha|Natural|Premium|Siri/i.test(v.name))||voices.find(v=>re.test(v.lang))||null;};
let speakToken=0;
function speak(text,done,onSeg){done=done||(()=>{});const tok=++speakToken,my=RT;const list=segs(text);let i=0;
  const fin=()=>{setTalking(false);if(tok===speakToken&&my===RT)done();};
  const useSynth=synth&&!window.BB_FAST&&!window.BB_MUTE;
  if(useSynth)synth.cancel();
  const next=()=>{if(tok!==speakToken||my!==RT){return;}if(i>=list.length){fin();return;}const s=list[i++];
    if(s.pause){setTalking(false);setTimeout(next,window.BB_FAST?5:s.pause);return;}
    if(s.cue!=null){if(onSeg)try{onSeg(s);}catch(e){console.error(e);}next();return;}
    let fired=false;const fire=()=>{if(fired||tok!==speakToken||my!==RT)return;fired=true;setTalking(true);if(onSeg)try{onSeg(s);}catch(e){console.error(e);}};
    if(!useSynth){fire();setTimeout(next,window.BB_FAST?12:Math.max(500,s.say.length*(s.en?75:110)));return;}
    const u=new SpeechSynthesisUtterance(s.say);u.lang=s.en?'en-US':'ko-KR';const v=pickVoice(s.en?'en':'ko');if(v)u.voice=v;u.rate=s.en?0.85:1;u.pitch=1.15;
    let ended=false;const end=()=>{if(ended)return;ended=true;fire();clearTimeout(wd);setTimeout(next,60);};u.onend=end;u.onerror=end;u.onstart=fire;setTimeout(fire,700);
    const wd=setTimeout(()=>{if(!ended){ended=true;try{synth.cancel();}catch(e){}setTimeout(next,80);}},Math.max(2500,s.say.length*260));synth.speak(u);};
  next();}
function stopSpeech(){speakToken++;setTalking(false);if(synth)try{synth.cancel();}catch(e){}}
function setTalking(on){document.querySelectorAll('.talker').forEach(c=>c.classList.toggle('talking',!!on));}

/* ---------- 효과음 · 배경음악 ---------- */
let AC=null;const ac=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){}return AC;};
function tone(f,dur,type='sine',gain=.18,when=0){const c=ac();if(!c)return;try{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,c.currentTime+when);g.gain.linearRampToValueAtTime(gain,c.currentTime+when+.01);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+when+dur);o.connect(g);g.connect(c.destination);o.start(c.currentTime+when);o.stop(c.currentTime+when+dur+.02);}catch(e){}}
const SFX={mic:()=>{tone(880,.07,'sine',.2);tone(1320,.11,'sine',.2,.09);},ok:()=>{tone(523,.1);tone(659,.1,'sine',.18,.1);tone(784,.22,'sine',.2,.2);},bad:()=>{tone(300,.16,'triangle',.14);tone(240,.22,'triangle',.14,.14);},tap:()=>tone(1000,.04,'square',.05),
  snap:()=>{tone(2200,.025,'square',.12);tone(900,.06,'triangle',.16,.03);},flip:()=>{tone(700,.05,'square',.08);tone(1100,.07,'triangle',.14,.05);},lock:()=>{tone(500,.05,'square',.1);tone(1500,.09,'triangle',.16,.06);},fall:()=>{tone(260,.2,'sine',.14);tone(180,.3,'sine',.14,.15);},fanfare:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,.18,'sine',.2,i*.12));}};
document.addEventListener('pointerdown',e=>{ac();if(e.target.closest('button'))SFX.tap();},true);
let audioUnlocked=false;
function unlockAudio(){if(audioUnlocked)return;audioUnlocked=true;try{const c=ac();if(c){const b=c.createBuffer(1,1,22050);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);}}catch(e){}BGM.apply();}
['touchend','pointerup','click','keydown'].forEach(ev=>document.addEventListener(ev,unlockAudio,{capture:true,passive:true}));
const BGM={cur:null,el:{},want:null,vols:{calm:0.04,chip:0.06,rain:0.08},src:{calm:'bgm/calm.mp3',chip:'bgm/8bit.mp3',rain:'bgm/rain.mp3'},
  get(n){if(!this.el[n]){const a=new Audio(this.src[n]);a.loop=true;a.preload='auto';a.volume=0;this.el[n]=a;}return this.el[n];},
  set(n){this.want=n;this.apply();},
  apply(){const n=(P.music&&audioUnlocked)?this.want:null;if(this.cur&&this.cur!==n){const a=this.el[this.cur];this.fade(a,0,()=>a.pause());this.cur=null;}
    if(n&&this.cur!==n){const a=this.get(n);a.volume=0;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{});this.fade(a,this.vols[n]||.05);this.cur=n;}},
  fade(a,to,done){if(!a)return;clearInterval(a._f);const st=(to-a.volume)/8;let k=0;a._f=setInterval(()=>{k++;a.volume=Math.max(0,Math.min(1,a.volume+st));if(k>=8){a.volume=to;clearInterval(a._f);done&&done();}},60);}};

/* ---------- 음성 인식 ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let recNow=null;
function stopListen(){if(recNow){try{recNow.onend=null;recNow.onresult=null;recNow.onerror=null;recNow.abort();}catch(e){}recNow=null;}}
/* cb(text, err)  err: 'silent' | 'denied' | 'unsupported' | 'network' */
function listen(cb){const my=RT;let finished=false;const fin=(t,e)=>{if(finished||my!==RT)return;finished=true;recNow=null;cb(t,e);};
  if(window.BB_FAKE){const t=window.BB_FAKE.shift();setTimeout(()=>fin(t||null,t?null:'silent'),window.BB_FAST?30:500);return;}
  if(!SR){fin(null,'unsupported');return;}
  let rec;try{rec=new SR();}catch(e){fin(null,'unsupported');return;}
  recNow=rec;rec.lang='en-US';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=3;let finalText='',interim='',quiet=null;
  const stopSoon=()=>{clearTimeout(quiet);quiet=setTimeout(()=>{try{rec.stop();}catch(e){}},1500);};
  rec.onresult=e=>{interim='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal)finalText+=' '+r[0].transcript;else interim+=r[0].transcript;}if(finalText.trim()){clearTimeout(quiet);try{rec.stop();}catch(e){}}else stopSoon();};
  rec.onerror=e=>{if(e.error==='aborted')return;clearTimeout(quiet);clearTimeout(hard);if(e.error==='not-allowed'||e.error==='service-not-allowed')fin(null,'denied');else if(e.error==='network')fin(null,'network');else fin(null,'silent');};
  rec.onend=()=>{clearTimeout(quiet);clearTimeout(hard);const t=(finalText.trim()||interim.trim());fin(t||null,t?null:'silent');};
  const hard=setTimeout(()=>{try{rec.stop();}catch(e){}},5000+2500);
  try{rec.start();}catch(e){fin(null,'silent');}}
/* 마이크 권한 팝업(EX-01): 처음 마이크를 쓰는 순간에 한 번 */
function needMic(then){if(S.noMic||P.mic==='ok'||window.BB_FAKE){then();return;}
  if(!SR){S.noMic=true;then();return;}
  popup({face:'f_base',title:ko_en('마이크를 켜 줘!','Turn on the mic!'),body:ko_en('블로키가 네 목소리를 들으려면\n마이크가 필요해.','Blocky needs the microphone\nto hear your voice.'),btns:[[ko_en('마이크 켜기','Turn on'),'pri',()=>{
      const ok=()=>{P.mic='ok';save();then();},no=()=>{S.noMic=true;then();};
      if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)navigator.mediaDevices.getUserMedia({audio:true}).then(st=>{st.getTracks().forEach(t=>t.stop());ok();}).catch(no);else ok();}],
    [ko_en('나중에','Later'),'',()=>{S.noMic=true;then();}]]});}

/* ---------- 공통 부품 ---------- */
function blk(text,role,o={}){const d=h('div','blk '+(role||'')+(o.cls?' '+o.cls:''));d.textContent=text;if(o.label)d.appendChild(h('small',o.label.length>8?'long':'',o.label));if(o.lock)d.appendChild(h('span','lock',o.lock));return d;}
function toast(m){let t=$('#toast');if(!t){t=h('div');t.id='toast';app.appendChild(t);}t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2000);}
function popup(o){const d=h('div','dimmer');const p=h('div','popup');p.innerHTML=(o.face?`<img src="img/${o.face}.webp" alt="">`:'')+`<h3>${o.title}</h3><p>${o.body||''}</p><div class="btns"></div>`;
  o.btns.forEach(b=>{const bt=h('button','btn '+(b[1]||''),b[0]);bt.onclick=()=>{d.remove();b[2]&&b[2]();};p.querySelector('.btns').appendChild(bt);});d.appendChild(p);app.appendChild(d);return d;}
function stamp(kind,side){const map={ok:['f_joy','○',''],no:['f_sad','✕','no'],hint:['f_oops','!','hint']}[kind];const s=h('div','stamp '+map[2]+(side?' side':''),`<img src="img/${map[0]}.webp" alt=""><i>${map[1]}</i>`);(document.querySelector('.work,.ssmain,.bt')||app).appendChild(s);later(()=>s.remove(),window.BB_FAST?40:900);return s;}
function screen(lv){reset();app.innerHTML='';app.dataset.lv=lv||1;document.body.style.background=lv?LEVELS[lv-1][1]:'#2E2340';}
function header(o={}){const d=h('div','hdr');d.innerHTML=`<img class="logo" src="img/f_base.webp" alt=""><span class="brand">Blocky Builder</span>`+(o.unit?`<span class="unit">${o.unit}</span>`:'')+`<span class="sp"></span>`;
  if(o.me){const m=h('button','me',P.icon||'🦊');m.setAttribute('aria-label','내 아이콘');m.onclick=()=>go('icons',{from:'town'});d.appendChild(m);}
  if(o.cc){const c=h('button','pillbtn'+(P.cc?' on':''),P.cc?'자막 ON':'자막 OFF');c.onclick=()=>{P.cc=!P.cc;save();c.className='pillbtn'+(P.cc?' on':'');c.textContent=P.cc?'자막 ON':'자막 OFF';const cp=$('.cap');if(cp)cp.hidden=!P.cc||!cp.textContent;};d.appendChild(c);}
  const mu=h('button','pillbtn'+(P.music?' on':''),'♪');mu.setAttribute('aria-label','배경음악');mu.onclick=()=>{P.music=!P.music;save();mu.className='pillbtn'+(P.music?' on':'');BGM.apply();};d.appendChild(mu);
  const tg=h('div','tog');['ko','en'].forEach(l=>{const b=h('button',P.lang===l?'on':'',l==='ko'?'한':'EN');b.onclick=()=>{if(P.lang===l)return;P.lang=l;save();rerender();};tg.appendChild(b);});d.appendChild(tg);
  if(o.x){const x=h('button','x','✕');x.setAttribute('aria-label','닫기');x.onclick=o.x;d.appendChild(x);}
  return d;}
function band(active){const b=h('div','band');const pr=unitProg();STAGES.forEach((s,i)=>{const sp=h('span',i===active?'now':(i<=(pr.maxStage||0)&&i!==active?'done':''),`${i+1}&nbsp; ${s}`);if(i!==active&&i<=(pr.maxStage||0))sp.onclick=()=>enterStage(i);b.appendChild(sp);});return b;}
function foot(o={}){const f=h('div','foot');const fc=h('img','face');fc.src='img/f_base.webp';fc.alt='';if(o.noface)fc.hidden=true;f.appendChild(fc);
  const c=h('div','cap');c.hidden=true;f.appendChild(c);
  if(o.mic){const m=h('div','mic hide','🎤');m.id='mic';f.appendChild(m);const hint=h('div','michint','');hint.id='michint';f.appendChild(hint);}
  const n=h('button','next','›');n.setAttribute('aria-label','다음');f.appendChild(n);return f;}
function setCap(t){const c=$('.cap');if(!c)return;c.innerHTML='<span>'+md(t||'')+'</span>';c.hidden=!P.cc||!t;}
function setNext(on,fn){const n=$('.next');if(!n)return;n.classList.toggle('on',!!on);n.onclick=on?fn:null;}
function say(t,done,onSeg){setCap(t);speak(t,done,onSeg);}
function micState(st,hint){const m=$('#mic');if(!m)return;m.classList.toggle('hide',st==='hide');m.classList.toggle('rec',st==='rec');m.textContent=st==='rec'?'■':'🎤';const hi=$('#michint');if(hi)hi.textContent=st==='hide'?'':(hint||'');}

/* ---------- 진행 기록 ---------- */
const U=()=>UNITS[S.unit];
function unitProg(id){id=id||S.unit;P.prog[id]=P.prog[id]||{};return P.prog[id];}
const fbRaw=(st,sit)=>{const u=U();return u&&u.fb[st+'|'+sit];};
function FB(st,sits,vars){const u=U();let o=null;for(const s of [].concat(sits)){o=fbRaw(st,s);if(o)break;}let t=o?L(o):'';const alts=t.split(/\s+\/\s+/).map(x=>x.trim()).filter(Boolean);if(alts.length>1)t=pickOne(alts);Object.entries(vars||{}).forEach(([k,v])=>{t=t.split('{'+k+'}').join(v);});return t;}
function praise(){const o=fbRaw('Speak & Stack','칭찬 (무작위, / 로 구분)');const a=o?L(o).split('/').map(x=>x.trim()).filter(Boolean):[];return a.length?pickOne(a):ko_en('잘했어!','Great!');}
const norm=t=>String(t||'').toLowerCase().replace(/[’]/g,"'").replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
const lockOf=(u,word)=>{const w=norm(word).split(' ').pop();const irr={kept:'keep',began:'begin',begun:'begin'};const base=irr[w]||w;for(const [type,list] of Object.entries(u.locks||{})){for(const v of list){const stem=v.replace(/e$/,'');if(base===v||base.startsWith(stem))return {type,verb:v};}}return null;};
const lockIcon='🔒';
function labelOf(u,b){return (u.labels||{})[b[1]]||'';}
const labOpt=(u,b)=>b[2]||labelOf(u,b);
function rowOf(u,blocks,o={}){const r=h('div','row'+(blocks.length>=4?' tight n'+blocks.length:''));blocks.forEach(b=>{if(!b)return;const lk=b[1]==='verb'&&lockOf(u,b[0]);r.appendChild(blk(b[0],b[1],{label:o.labels?labOpt(u,b):'',lock:lk?lockIcon:''}));});return r;}

/* ================= 길잡이 ================= */
function go(route,params){S.route=route;Object.assign(S,params||{});rerender();}
function rerender(){const R={preview:rPreview,start:rStart,icons:rIcons,town:rTown,level:rLevel,trans:rTrans,unit:rUnit,gstart:rGameStart,rain:rRain,quiz:rQuiz,gres:rGameResult};(R[S.route]||rTown)();}
function rUnit(){[rWarm,rTime,rBuild,rSpeak,rTalk,rWrap][S.stage]();}
function startUnit(id,resume){const u=UNITS[id];S.unit=id;S.lv=u.level;S.book=u.book;S.noMic=false;S.fill=false;const pr=unitProg(id);
  if(resume&&pr.at){S.stage=pr.at.stage;S.idx=pr.at.idx||0;go(S.idx===0?'trans':'unit');return;}
  Object.assign(pr,{floors:[],firstOk:0,bbOk:0,tkOk:0,maxStage:0,hints:0});S.stage=0;S.idx=0;P.lastLevel=u.level;save();go('trans');}
function enterStage(i){S.stage=i;S.idx=0;S.fill=false;go('trans');}
function exitPopup(){reset();popup({face:'f_oops',title:ko_en('여기서 그만할까?','Stop here?'),body:ko_en('지금까지 한 것은 저장돼.\n다음에 이어서 할 수 있어.','Your progress is saved.\nYou can continue next time.'),
  btns:[[ko_en('계속하기','Keep going'),'pri',()=>rerender()],[ko_en('그만하기','Stop'),'',()=>{save();go('level');}]]});}
function unitFrame(stage,o={}){const u=U();screen(u.level);const pr=unitProg();pr.maxStage=Math.max(pr.maxStage||0,stage);pr.at={stage,idx:S.idx};save();
  BGM.set(['calm','chip','calm',null,null,null][stage]);
  app.append(header({unit:`${u.level}-${u.book} / Unit ${u.unit}`,cc:true,x:exitPopup}),band(stage));const b=h('div','body'+(o.cls?' '+o.cls:''));app.append(b);app.append(foot(o));return b;}

/* ================= 시작 · 아이콘 ================= */
function rStart(){screen(0);BGM.set(null);const d=h('div','start',`<div class="circle"><img src="img/wave.webp" alt="Blocky"></div><h1>Blocky Builder</h1><p>블록으로 짓는 영어 문장</p>`);
  const b=h('button','big','시작');b.onclick=()=>{unlockAudio();P.started=true;save();go(P.icon?'town':'icons',{from:'start'});};d.appendChild(b);
  const pv=h('button','pvlink','엑셀 미리보기');pv.onclick=()=>{unlockAudio();pickExcel();};d.appendChild(pv);app.appendChild(d);}
/* ---------- 엑셀 미리보기: 콘텐츠 엑셀을 올리면 검사하고 그 내용으로 재생한다 ---------- */
const PV={files:[],report:[],units:[]};
function loadXLSX(then){if(window.XLSX){then();return;}const sc=document.createElement('script');sc.src='vendor/xlsx.mini.min.js';sc.onload=then;sc.onerror=()=>toast('엑셀 읽기 도구를 불러오지 못했어요');document.head.appendChild(sc);}
function pickExcel(){const inp=document.createElement('input');inp.type='file';inp.accept='.xlsx';inp.multiple=true;inp.onchange=()=>readExcel([...inp.files]);inp.click();}
function readExcel(files){if(!files.length)return;loadXLSX(()=>{PV.files=[];PV.report=[];PV.units=[];let left=files.length;
  files.forEach(f=>{const fr=new FileReader();fr.onload=()=>{try{const sheets=BBLib.sheetsOf(XLSX,XLSX.read(new Uint8Array(fr.result),{type:'array'}));
        if(sheets['용어'])PV.report.push({level:'주의',file:f.name,where:'파일',msg:'용어 목록 파일은 미리보기에서 읽지 않습니다.'});
        else{const r=BBLib.convertBook(sheets,f.name);Object.assign(UNITS,r.units);Object.keys(r.units).forEach(id=>{delete P.prog[id];PV.units.push(id);});PV.report=PV.report.concat(r.report);}
      }catch(e){PV.report.push({level:'오류',file:f.name,where:'파일',msg:'읽지 못했습니다: '+e.message});}
      PV.files.push(f.name);if(--left===0){refreshLevels();S.preview=true;S.pvPlan=true;go('preview');}};fr.readAsArrayBuffer(f);});});}
function rPreview(){screen(0);BGM.set(null);const d=h('div','pv');const nE=PV.report.filter(r=>r.level==='오류').length,nW=PV.report.length-nE;
  d.appendChild(h('h1','','엑셀 미리보기'));d.appendChild(h('p','sub',PV.files.join(' · ')));
  const top=h('div','pvtop');const sum=h('div','card pvsum',`<b class="${nE?'bad':'good'}">${nE?'오류 '+nE+'건':'오류 없음'}</b><span>주의 ${nW}건</span>`);top.appendChild(sum);
  const us=h('div','card pvunits');if(!PV.units.length)us.appendChild(h('p','','읽은 유닛이 없습니다.'));
  PV.units.forEach(id=>{const u=UNITS[id];const row=h('div','u',`<b>${u.level}-${u.book} U${u.unit}</b><span>${u.title.ko}</span>`);
    [['Blocky Time 보기',()=>{S.unit=id;S.lv=u.level;S.book=u.book;S.stage=1;S.idx=0;const pr=unitProg(id);pr.maxStage=5;go('unit');}],['처음부터',()=>startUnit(id)]].forEach(([t,f],k)=>{const bt=h('button',k?'':'pri',t);bt.onclick=f;row.appendChild(bt);});us.appendChild(row);});
  top.appendChild(us);d.appendChild(top);
  const list=h('div','card pvlist');if(!PV.report.length)list.appendChild(h('p','ok','고칠 곳이 없습니다.'));
  PV.report.slice().sort((a,b)=>(a.level==='오류'?0:1)-(b.level==='오류'?0:1)).forEach(r=>list.appendChild(h('div','it '+(r.level==='오류'?'bad':'warn'),`<i>${r.level}</i><b>${r.where}</b><span>${String(r.msg).replace(/</g,'&lt;')}</span>`)));
  d.appendChild(list);const ft=h('div','pvft');[['다른 파일 올리기',pickExcel],['Block Town으로',()=>go('town')]].forEach(([t,f])=>{const bt=h('button','',t);bt.onclick=f;ft.appendChild(bt);});
  d.appendChild(ft);d.appendChild(h('p','note','미리보기는 이 화면에서만 적용됩니다. 새로 고치면 원래 내용으로 돌아갑니다.'));app.appendChild(d);}
function rIcons(){screen(0);BGM.set(null);const hd=h('div','hdr',`<img class="logo" src="img/f_base.webp" alt=""><span class="brand">Blocky Builder</span><span class="sp"></span>`);
  if(S.from==='town'){const x=h('button','x','✕');x.onclick=()=>go('town');hd.appendChild(x);}app.appendChild(hd);
  const d=h('div','icons',`<h2>${ko_en('네 아이콘을 골라 봐!','Pick your icon!')}</h2>`);const g=h('div','grid');let sel=P.icon||null;const ok=h('button','big',ko_en('좋아!','OK!'));ok.disabled=!sel;
  ICONS.forEach(e=>{const b=h('button','ic'+(e===sel?' on':''),e);b.onclick=()=>{sel=e;g.querySelectorAll('.ic').forEach(x=>x.classList.toggle('on',x===b));ok.disabled=false;};g.appendChild(b);});
  ok.onclick=()=>{P.icon=sel;save();go('town');};d.append(g,ok);app.appendChild(d);speak(ko_en('네 아이콘을 골라 봐!','Pick your icon!'));}

/* ================= Block Town ================= */
function levelStat(lv){let done=0,total=0,ok=0,first=0,tried=0,towers=0;Object.values(UNITS).filter(u=>u.level===lv).forEach(u=>{total++;const p=P.prog[u.id]||{};if(p.done)done++;const fl=(p.floors||[]);const n=fl.filter(x=>x==='ok').length;ok+=n;first+=p.firstOk||0;tried+=fl.filter(Boolean).length;if(p.done&&n===u.speak.length)towers++;});return {done,total,ok,acc:tried?Math.round(first/tried*100):null,towers};}
function rTown(){screen(0);BGM.set(null);app.appendChild(header({me:true}));const b=h('div','town',`<h1>Block Town</h1><div class="sub">Pick a level and build!</div>`);
  const lv=h('div','levels');LEVELS.forEach((Lv,i)=>{const n=i+1,has=LV_WITH_DATA.includes(n);const c=h('button','lv'+(has?' open':''));c.style.setProperty('--c',Lv[1]);c.style.setProperty('--k',Lv[2]);const st=levelStat(n);
    const first=Object.values(UNITS).filter(u=>u.level===n).sort((a,b)=>a.book-b.book||a.unit-b.unit).find(u=>!(P.prog[u.id]||{}).done);
    c.innerHTML=`<div class="kw">${Lv[0]}</div><div class="n">${n}</div>`+(has?`<div class="bar"><i style="width:${st.total?st.done/st.total*100:0}%"></i></div><div class="st">${first?'Unit '+first.unit+' ›':'✓ Done'}</div>`:`<div class="st">🔒</div>`);
    c.onclick=()=>{if(has)go('level',{lv:n,book:Object.values(UNITS).filter(u=>u.level===n).map(u=>u.book).sort()[0]});else toast(ko_en(`Level ${n}는 아직 준비 중이야`,`Level ${n} is coming soon`));};lv.appendChild(c);});b.appendChild(lv);
  const g=h('div','games',`<div class="lbl">GAMES</div>`);const gt=h('div','gtiles');
  [['rain','Block Rain','#2B1E63','▦'],['quiz','Blocky Quiz','#1E4D44','?'],['tower','Tower Rush','#8C74B8','▤']].forEach(x=>{const soon=x[0]==='tower';const t=h('button','gt'+(soon?' soon':''));t.style.background=x[2];
    t.innerHTML=`<div class="ic">${x[3]}</div><div><div class="t">${x[1]}</div><div class="d">${soon?ko_en('확인 중','Coming soon'):'🏆 '+(P.best[x[0]]||0).toLocaleString()}</div><span class="play">${soon?ko_en('준비 중','Soon'):'▶ Play'}</span></div>`;
    t.onclick=()=>{if(soon)toast(ko_en('Tower Rush는 준비 중이야','Tower Rush is coming soon'));else go('gstart',{game:x[0]});};gt.appendChild(t);});
  g.appendChild(gt);b.appendChild(g);app.appendChild(b);
  const pv=h('button','pvlink',ko_en('엑셀 미리보기','Excel preview'));pv.onclick=()=>pickExcel();app.appendChild(pv);}

/* ================= Level ================= */
function rLevel(){const lv=S.lv,bk=S.book;screen(lv);BGM.set(null);app.appendChild(header({}));
  const d=h('div','level');const back=h('button','back','‹&nbsp; Block Town');back.onclick=()=>go('town');d.appendChild(back);
  const tt=h('div','ttl',`<h1>Level ${lv}</h1><span class="kw">${LEVELS[lv-1][0]}</span>`);
  const booksWith=[...new Set(Object.values(UNITS).filter(u=>u.level===lv).map(u=>u.book))];
  [1,2,3,4,5].forEach(n=>{const b=h('button','book'+(n===bk?' on':'')+(n>3?' lock':''),'Book '+n);b.onclick=()=>{if(booksWith.includes(n))go('level',{book:n});else toast(ko_en(`Book ${n}는 아직 준비 중이야`,`Book ${n} is coming soon`));};tt.appendChild(b);});d.appendChild(tt);
  const ul=h('div','ulist');const titles=UNIT_TITLES[lv+'-'+bk]||[];const n=unitsOf(lv);if(n>5)ul.style.gap='7px';
  for(let k=1;k<=n;k++){const id=uid(lv,bk,k),u=UNITS[id],p=P.prog[id]||{};const st=u?(p.done?'done':(p.at?'now':'')):'';const r=h('button','un'+(u?' open ':' ')+st);if(n>5)r.style.height='56px';
    const okN=(p.floors||[]).filter(x=>x==='ok').length;
    r.innerHTML=`<span class="tag">Unit ${k}</span><span class="g">${u?L(u.title):(titles[k-1]||'')}</span><span class="st">${u?(p.done?`✓ ${okN} / ${u.speak.length}`:(p.at?ko_en('이어하기 ›','Continue ›'):ko_en('시작 ›','Start ›'))):ko_en('준비 중','Soon')}</span>`;
    if(S.flash===id)r.classList.add('unlocking');
    r.onclick=()=>{if(!u){toast(ko_en('이 유닛은 아직 준비 중이야','This unit is coming soon'));return;}
      if(p.at&&!p.done&&(p.at.stage>0||p.at.idx>0))popup({face:'f_base',title:ko_en('이어서 할까?','Continue?'),body:ko_en(`Unit ${k}를 ${STAGES[p.at.stage]}까지 했어.`,`You got to ${STAGES[p.at.stage]} in Unit ${k}.`),btns:[[ko_en('이어하기','Continue'),'pri',()=>startUnit(id,true)],[ko_en('처음부터','Start over'),'',()=>startUnit(id)]]});
      else startUnit(id);};ul.appendChild(r);}
  S.flash=null;d.appendChild(ul);
  const s=levelStat(lv);const rs=h('div','res card',`<h4>Level ${lv} ${ko_en('결과','results')}</h4><div class="r">${ko_en('지은 문장','Sentences')}<b>${s.ok}</b></div><div class="r">${ko_en('말하기 정확도','Accuracy')}<b>${s.acc==null?'–':s.acc+'%'}</b></div><div class="r">${ko_en('완성한 탑','Towers')}<b>${s.towers} / ${n}</b></div>`);
  const tb=h('button','btn deep',ko_en('탑 다시 말하기','Say the towers again'));tb.style.flex='none';tb.onclick=()=>toast(ko_en('완성한 탑이 생기면 열려요 (준비 중)','Coming soon'));rs.appendChild(tb);d.appendChild(rs);app.appendChild(d);}

/* ================= 단계 전환 (COM-04) ================= */
function rTrans(){const u=U(),i=S.stage;screen(u.level);BGM.set(null);const pr=unitProg();pr.maxStage=Math.max(pr.maxStage||0,i);pr.at={stage:i,idx:0};if(i===5)pr.done=true;save();
  const d=h('div','trans',`<span class="unit">${u.level}-${u.book} / Unit ${u.unit}</span><button class="x" aria-label="닫기">✕</button>`+(i===0?`<div class="ut">Unit ${u.unit} · ${L(u.title)}</div>`:'')+
    `<div class="num">${i+1}</div><h1>${STAGES[i]}</h1><div class="ko">${STAGE_KO[i]}</div><img class="talker" src="img/guide0.webp" alt="Blocky"><div class="dots">${STAGES.map((_,k)=>`<i class="${k<i?'d':k===i?'n':''}"></i>`).join('')}</div><div class="tip">${ko_en('화면을 누르면 바로 시작','Tap to start')}</div>`);
  let gone=false;const on=()=>{if(gone)return;gone=true;go('unit');};d.onclick=e=>{if(e.target.closest('.x')){exitPopup();return;}on();};app.appendChild(d);
  speak(FB(STAGES[i],'안내')||STAGE_KO[i],()=>later(on,window.BB_FAST?30:1000));}

/* ================= ① Warm-Up ================= */
const pad=n=>String(n).padStart(2,'0');
const lab=(u,b,tight)=>b[2]||(u.labels||{})[b[1]]||'';
function qcard(ko,no){return h('div','card qcard',`<span class="no">${no||''}</span>${ko}`);}
function rWarm(){const u=U(),w=u.warmup,i=S.idx,s=w[i];const b=unitFrame(0,{cls:'wu'});
  b.appendChild(h('h4','',"Today's sentence"+(w.length>1?'s':'')));const c=h('div','card',`<div class="ko">${s.ko}</div>`);const row=h('div','row');
  s.blocks.forEach(bl=>{const lk=bl[1]==='verb'&&lockOf(u,bl[0]);row.appendChild(blk(bl[0],bl[1],{label:lab(u,bl,s.blocks.length>=4),cls:s.blocks.length>=4?'sm':'',lock:lk?lockIcon:''}));});
  c.appendChild(row);const dots=h('div','dots');w.forEach((_,k)=>dots.appendChild(h('i',k===i?'on':'')));c.appendChild(dots);b.appendChild(c);
  const adv=()=>{if(i<w.length-1){S.idx++;go('unit');}else enterStage(1);};
  say(L(s.say),()=>{setCap('**'+s.en+'**');const bs=[...row.children];
    speak('**'+s.en+'**[pause:800]**'+s.en+'**',()=>{bs.forEach(x=>x.classList.remove('say'));setNext(true,adv);later(adv,900);},()=>{bs.forEach(x=>x.classList.add('say'));later(()=>bs.forEach(x=>x.classList.remove('say')),700);});});}

/* ================= ② Blocky Time ================= */
function rTime(){const u=U(),scenes=u.time,pr=unitProg();const b=unitFrame(1,{noface:true});
  const st=h('div','bt',`<div class="ttl">${L(u.title)}</div><div class="cnt"></div><div class="arena"><div class="slots"></div><div class="echo"></div></div><div class="msg"><span></span></div><img class="host talker" src="img/stand.webp" alt="Blocky"><div class="prog"><i></i></div>`);
  b.appendChild(st);const slots=st.querySelector('.slots'),arena=st.querySelector('.arena'),echo=st.querySelector('.echo'),host=st.querySelector('.host'),msg=st.querySelector('.msg');
  if(pr.done&&!S.preview){const sk=h('button','skip',ko_en('건너뛰기 ›','Skip ›'));sk.onclick=()=>nextScene();st.appendChild(sk);}
  const nScene=scenes.filter(x=>x.type==='scene').length,nCheck=scenes.length-nScene;
  const motion=m=>{host.classList.remove('jump');if(m==='wave')host.src='img/wave.webp';else if(m==='tilt')host.src='img/tilt.webp';else if(m==='jump'){host.src='img/cheer.webp';void host.offsetWidth;host.classList.add('jump');}else if(m==='lift')host.src='img/guide0.webp';else host.src='img/stand.webp';};
  const sizeSlots=()=>{slots.className='slots n'+slots.children.length+(slots.classList.contains('swap')?' swap':'');};
  const gridOff=()=>{const g=arena.querySelector('.gridN');if(g)g.remove();slots.style.display='';st.classList.remove('wide');};
  /* 무대의 한 줄. 블록 = [글자, 역할, 자물쇠('' | locked | open), 라벨] */
  let curRow=[];
  const lockIco={locked:'🔒',open:'🔓'};
  const mk=b=>blk(b[0],b[1],{label:b[3]||labelOf(u,b),lock:b[1]==='key'?'🔑':(lockIco[b[2]]||'')});
  const setLock=(d,b,old,instant)=>{if(b[1]==='key')return;let lk=d.querySelector('.lock');if(!b[2]){if(lk)lk.remove();return;}if(!lk){lk=h('span','lock','');d.appendChild(lk);}lk.textContent=lockIco[b[2]];
    if(!instant&&(old||'')!==b[2]){SFX.lock();if(b[2]==='open')later(()=>motion('jump'),300);}};
  function renderRow(row,anim,instant,quiet){gridOff();slots.classList.remove('swap');echo.classList.remove('show');
    const o=x=>({t:x[0],role:x[1]});
    const al=anim==='show'||!curRow.length&&row.length>1&&instant?null:BBLib.align(curRow.map(o),row.map(o));
    if(!al||instant){slots.innerHTML='';row.forEach(b=>slots.appendChild(mk(b)));if(!instant&&!quiet){[...slots.children].forEach(x=>x.classList.add('flash'));SFX.tap();}}
    else{const olds=[...slots.children];const next=[];
      al.ops.forEach(e=>{
        if(e.k==='keep'&&curRow[e.i][1]===row[e.j][1]){const d=olds[e.i];setLock(d,row[e.j],curRow[e.i][2],false);next.push(d);}
        else if(e.k==='rep'&&curRow[e.i][1]===row[e.j][1]){const d=olds[e.i],b=row[e.j];d.style.transition='transform .3s';d.style.transform='rotateX(90deg)';SFX.flip();later(()=>{d.firstChild.textContent=b[0];d.style.transform='';d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash');},300);setLock(d,b,curRow[e.i][2],false);next.push(d);}
        else if(e.k==='del'){/* 빠진다 */}
        else{const d=mk(row[e.j]);d.classList.add('drop');later(()=>d.classList.remove('drop'),40);if(row[e.j][1]==='key')later(()=>SFX.lock(),450);else SFX.tap();next.push(d);}});
      slots.innerHTML='';next.forEach(d=>slots.appendChild(d));}
    curRow=row.map(b=>b.slice());sizeSlots();}
  function showGrid(rows,instant){gridOff();slots.style.display='none';echo.classList.remove('show');const long=rows.some(r=>r.map(x=>x[0]).join('').length>16);const g=h('div','gridN'+(long?' one':''));if(long)st.classList.add('wide');
    rows.forEach((row,k)=>{const r=h('div','r');row.forEach(bl=>{const d=blk(bl[0],bl[1]);if(!instant){d.classList.add('drop');later(()=>d.classList.remove('drop'),150+k*300);}r.appendChild(d);});g.appendChild(r);});arena.insertBefore(g,echo);}
  const DUR={snap:500,swap:900,wobble:900,collapse:1500,restore:700,grid:1400,echo:1500,flash:450};
  const dur=op=>op.op==='row'?(op.gap||(op.anim==='show'?350:650)):op.op==='echo'?(op.ms||1500):(DUR[op.op]||300);
  function exec(op){const o=op.op;
    if(o==='row')renderRow(op.row,op.anim,false,op.quiet);
    else if(o==='snap'){[...slots.children].forEach(x=>{x.classList.remove('flash');void x.offsetWidth;x.classList.add('flash');});SFX.snap();}
    else if(o==='swap')slots.classList.add('swap');
    else if(o==='wobble'){[...slots.children].forEach(x=>{x.classList.remove('wob');void x.offsetWidth;x.classList.add('wob');});motion('tilt');}
    else if(o==='collapse'){[...slots.children].forEach(x=>{x.classList.remove('wob');x.classList.add('fall');});msg.firstChild.textContent=ko_en('✕  순서가 바뀌면 무너져요','✕  Wrong order — it falls!');msg.classList.add('show');SFX.fall();motion('tilt');echo.classList.remove('show');}
    else if(o==='restore'){msg.classList.remove('show');renderRow(op.row,'show',false,true);[...slots.children].forEach(x=>x.classList.add('flash'));SFX.ok();motion('jump');}
    else if(o==='grid')showGrid(op.rows,false);
    else if(o==='flash'){const d=slots.children[op.index];if(d){d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash');SFX.snap();}}
    else if(o==='echo'){echo.textContent=op.text;echo.classList.add('show');}}
  /* 동작은 한 줄로 서서 차례대로 실행된다. 말이 빨라 밀리면 기다리는 시간을 줄인다. */
  let Q=[],busy=false,idle=null,batch=0;
  const pump=()=>{if(!Q.length){busy=false;if(idle){const f=idle;idle=null;f();}return;}busy=true;const it=Q.shift();try{exec(it.op);}catch(e){console.error(e);}
    const behind=Q.some(x=>x.b!==it.b);later(pump,behind?Math.min(dur(it.op),220):dur(it.op));};
  const enqueue=ops=>{if(!ops||!ops.length)return;batch++;ops.forEach(op=>Q.push({op,b:batch}));if(!busy)pump();};
  const whenIdle=fn=>{if(!busy&&!Q.length)fn();else idle=fn;};
  const setStage=k=>{/* k번째 씬이 시작될 때의 무대 */let f=null,ps=null;for(let q=k-1;q>=0;q--){if(scenes[q].type==='scene'){if(!f)f=scenes[q].final;if(!ps&&scenes[q].pos)ps=scenes[q].pos;if(f&&ps)break;}}st.classList.toggle('center',ps==='center');
    Q=[];busy=false;idle=null;msg.classList.remove('show');echo.classList.remove('show');curRow=[];slots.innerHTML='';gridOff();
    if(f){renderRow(f.row||[],'show',true);if(f.grid)showGrid(f.grid,true);}sizeSlots();};
  /* 미리보기: 이 씬에서 언제 무엇이 일어나는지 글로 보여 준다 */
  function showPlan(sc,tl){let box=st.querySelector('.pvplan');if(!box){box=h('div','pvplan');st.appendChild(box);}box.hidden=!S.pvPlan;
    let row=curRow.map(b=>b.slice());const T=r=>r.map(b=>b[0]).join(' ');
    const tell=op=>{if(op.op==='row'){const o=x=>({t:x[0],role:x[1]});const a=row,b=op.row;let out=[];
        if(!b.length)out.push('무대를 비움');else if(op.anim==='show'||!a.length&&b.length>1)out.push('문장이 나타남: '+T(b));
        else BBLib.align(a.map(o),b.map(o)).ops.forEach(e=>{if(e.k==='ins')out.push('"'+b[e.j][0]+'" 블록이 내려옴');else if(e.k==='rep')out.push('"'+a[e.i][0]+'" → "'+b[e.j][0]+'"');else if(e.k==='del')out.push('"'+a[e.i][0]+'" 블록이 빠짐');
          else if((a[e.i][2]||'')!==(b[e.j][2]||''))out.push('"'+b[e.j][0]+'" 자물쇠 '+(b[e.j][2]==='open'?'열림':'잠김'));});
        row=b.map(x=>x.slice());return out.join(', ')||'그대로';}
      return {snap:'블록이 반짝',echo:'문장이 크게 뜸',swap:'앞의 두 블록이 자리를 바꿈',wobble:'흔들림',collapse:'무너짐',restore:'제자리로 돌아옴',grid:'표가 나타남',flash:'"'+((row[op.index]||[])[0]||'')+'" 블록이 반짝'}[op.op]||op.op;};
    const raw=L(sc.say);const marks=[];raw.replace(/\{([^}]*)\}/g,(m,b)=>{marks.push(b.trim());return '';});const bolds=marks.length?marks.map(x=>'{'+x+'}'):segs(raw).filter(x=>x.bold&&x.en).map(x=>x.t);const lines=[];
    const add=(when,ops)=>{if(ops&&ops.length)lines.push('<div><b>'+when+'</b><span>'+ops.map(tell).join(' → ').replace(/</g,'&lt;')+'</span></div>');};
    add('씬이 시작될 때',tl.start);Object.keys(tl.cues).map(Number).sort((a,b)=>a-b).forEach(n=>add('"'+(bolds[n]||'?')+'"를 읽을 때',tl.cues[n]));add('대사가 끝난 뒤',tl.end);
    box.innerHTML='<h4>씬 '+sc.id+' · 언제 무엇이</h4>'+(lines.join('')||'<div><span>블록 동작 없음 (말만 함)</span></div>');}
  function nextScene(){reset();/* 같은 화면 안에서 다음 씬으로: 남은 타이머와 음성만 끊는다 */if(Q.length||busy){setStage(S.idx+1);}if(S.idx<scenes.length-1){S.idx++;runScene();}else enterStage(2);}
  function jump(k){reset();S.idx=Math.max(0,Math.min(scenes.length-1,k));setStage(S.idx);runScene();}
  function runScene(){const sc=scenes[S.idx];pr.at={stage:1,idx:S.idx};save();
    const no=scenes.slice(0,S.idx+1).filter(x=>x.type==='scene').length;st.querySelector('.cnt').textContent=pad(no)+' / '+pad(nScene);st.querySelector('.prog i').style.width=Math.round(S.idx/Math.max(1,scenes.length-1)*100)+'%';
    const tag=st.querySelector('.pvtag');if(tag)tag.textContent='씬 '+sc.id;
    const old=st.querySelector('.check');if(old)old.remove();const fc=$('.face');
    if(sc.type==='tap_check'){if(fc)fc.hidden=false;motion('talk');runCheck(sc);return;}
    if(fc)fc.hidden=true;host.style.visibility='';
    const tl=(sc.tl&&(sc.tl[P.lang]||sc.tl.ko))||{start:[],cues:{},end:[]};echo.classList.remove('show');if(S.preview)showPlan(sc,tl);
    if(sc.pos)st.classList.toggle('center',sc.pos==='center');
    const m=String(sc.motion||'talk').split('→');motion(m[0]);enqueue(tl.start);let n=0;const marked=/\{[^}]*\}/.test(L(sc.say));
    say(L(sc.say),()=>{if(m[1])motion(m[1]);enqueue(tl.end);whenIdle(()=>later(nextScene,700));},
      seg=>{if(seg.cue!=null){const hk=tl.cues[seg.cue];if(hk)enqueue(hk);return;}if(marked||!(seg.bold&&seg.en))return;const hk=tl.cues[n++];if(hk)enqueue(hk);});}
  function runCheck(sc){const k=scenes.slice(0,S.idx+1).filter(x=>x.type==='tap_check').length;const sent=sc.options.some(o=>o.length>=2);
    const box=h('div','check',`<div class="ckcard"><span class="tag">CHECK UP<i>${k} / ${nCheck}</i></span><h3>${md(L(sc.say))}</h3><div class="opts${sent?' col':''}"></div></div>`);const opts=box.querySelector('.opts');let tries=0,done=false;
    const order=sc.options.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}   // 보기는 볼 때마다 섞인다 (정답은 데이터의 첫 번째)
    order.forEach((idx,pos)=>{const o=sc.options[idx];const bt=h('button','opt'+(sent?' line':''));
      if(sent){bt.appendChild(h('i','',String.fromCharCode(65+pos)));bt.appendChild(h('span','',o.map(bl=>bl[0]).join(' ')));}   // 문장 보기는 블록으로 나누지 않고 통으로
      else o.forEach(bl=>bt.appendChild(blk(bl[0],bl[1])));
      bt.onclick=()=>{if(done)return;if(idx===sc.answer){done=true;bt.classList.add('right');SFX.ok();stamp('ok');say(ko_en('좋았어!','**That\'s it!**'),()=>later(nextScene,500));}
        else{tries++;SFX.bad();bt.classList.remove('shake');void bt.offsetWidth;bt.classList.add('shake');say(L(sc.wrong));
          if(tries>=2)[...opts.children].forEach((c,j)=>{if(order[j]===sc.answer)(sent?c:c.firstChild).classList.add('glow');else c.classList.add('dim');});}};opts.appendChild(bt);});
    st.appendChild(box);say(L(sc.say));}
  if(S.preview){const nav=h('div','pvnav',`<span class="pvtag"></span>`);[['‹ 이전',()=>jump(S.idx-1)],['↻ 다시',()=>jump(S.idx)],['다음 ›',()=>jump(S.idx+1)],['동작 표',()=>{S.pvPlan=!S.pvPlan;const x=st.querySelector('.pvplan');if(x)x.hidden=!S.pvPlan;}],['검사 결과',()=>go('preview')]].forEach(([t,f])=>{const bt=h('button','',t);bt.onclick=f;nav.appendChild(bt);});st.appendChild(nav);}
  setStage(S.idx);runScene();}

/* ================= ③ Block Build ================= */
function rBuild(){const u=U(),items=u.build,i=S.idx,pr=unitProg();if(i>=items.length){enterStage(3);return;}
  const it=items[i];const b=unitFrame(2);b.appendChild(qcard(it.ko,pad(i+1)+' / '+pad(items.length)));
  const w=h('div','work');const row=h('div','row'+(it.blocks.length>=4?' tight':''));let hole=null;
  it.blocks.forEach(bl=>{if(bl){const lk=bl[1]==='verb'&&lockOf(u,bl[0]);row.appendChild(blk(bl[0],bl[1],{label:lab(u,bl,it.blocks.length>=4),lock:lk?lockIcon:''}));}else{hole=h('div','hole','?');hole.style.setProperty('--c',`var(--${it.hole.role})`);row.appendChild(hole);}});
  const bank=h('div','bank');let tries=0,done=false,helped=false;const vb=it.blocks.find(x=>x&&x[1]==='verb');const lk=vb&&lockOf(u,vb[0]);
  const next=()=>{S.idx++;go('unit');};setNext(true,next);   // 프로토타입: 언제든 넘어갈 수 있음
  const reason=o=>{if(lk&&it.hole.role==='key'){if(o[1]!=='key')return FB('Block Build','열쇠 없음 (동사원형)');return FB('Block Build',lk.type==='to'?'열쇠 오답: to 자물쇠':'열쇠 오답: -ing 자물쇠',{verb:lk.verb});}
    if(o[1]!==it.hole.role)return FB('Block Build',['역할 오답: '+it.hole.role,it.hole.role==='subj'?'역할 오답(정답이 주어일 때)':'역할 오답(정답이 동사일 때)','뜻 오답']);return FB('Block Build','뜻 오답');};
  shuffle(it.options).forEach(o=>{const tile=h('button','tile');tile.appendChild(blk(o[0],o[1]));tile.dataset.t=o[0];
    tile.onclick=()=>{if(done)return;
      if(it.answers.includes(o[0])){done=true;const nb=blk(o[0],o[1]);nb.classList.add('pop');row.replaceChild(nb,hole);tile.classList.add('used');SFX.snap();const lockEl=row.querySelector('.lock');if(lockEl)lockEl.textContent='🔓';
        if(!helped){if(tries===0)pr.bbOk=(pr.bbOk||0)+1;stamp('ok');later(SFX.ok,200);}else pr.hints=(pr.hints||0)+1;save();
        const full=it.blocks.map(x=>x?x[0]:o[0]).join(' ');const other=it.answers.find(a=>a!==o[0]);
        const m=helped?'':(other&&lk?FB('Block Build',['정답 (둘 다 되는 동사)','정답'],{verb:lk.verb,other}):FB('Block Build','정답'));
        say((m?m+' ':'')+'**'+full+'**',()=>later(next,600));setNext(true,next);}
      else{tries++;SFX.bad();tile.classList.remove('shake');void tile.offsetWidth;tile.classList.add('shake');hole.classList.remove('shake');void hole.offsetWidth;hole.classList.add('shake');stamp('no');say(reason(o));
        if(tries>=2&&!helped){helped=true;later(()=>{stamp('hint');[...bank.children].forEach(t=>{if(it.answers.includes(t.dataset.t))t.firstChild.classList.add('glow');else t.classList.add('dim');});setCap(ko_en('여기 봐! 빛나는 블록을 눌러 봐.','Look! Tap the glowing block.'));},1000);}}};
    bank.appendChild(tile);});
  w.append(row,bank);b.appendChild(w);const tip=ko_en('빠진 블록을 찾아서 눌러 봐.','Find the missing block and tap it.');if(i===0)say(tip);else setCap(tip);}

/* ================= ④ Speak & Stack ================= */
const HOMO={eye:'i',aye:'i',sync:'sink',your:'you',wee:'we',there:'they',their:'they'};
function diffWords(want,got){const W=norm(want).split(' ').filter(Boolean),G=norm(got).split(' ').filter(Boolean).map(w=>W.includes(w)?w:(HOMO[w]||w));
  const n=W.length,m=G.length,dp=Array.from({length:n+1},()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=W[i]===G[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const res=[];let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&W[i]===G[j]){res.push({t:'ok',w:W[i]});i++;j++;}else if(i<n&&j<m&&dp[i+1][j+1]>=Math.max(dp[i+1][j],dp[i][j+1])){res.push({t:'wrong',want:W[i],got:G[j]});i++;j++;}else if(j<m&&(i>=n||dp[i][j+1]>=dp[i+1][j])){res.push({t:'extra',w:G[j]});j++;}else{res.push({t:'missing',w:W[i]});i++;}}
  return {res,ok:res.every(r=>r.t==='ok'),hit:res.filter(r=>r.t==='ok').length,bad:res.filter(r=>r.t!=='ok').length};}
function stackCard(u,pr,pop){const c=h('div','card stack','<span class="lbl">Stack</span>');for(let k=u.speak.length-1;k>=0;k--){const st=(pr.floors||[])[k];const f=h('div','fl'+(st==='fail'?' fail':'')+(pop===k?' on':''));if(st==='ok')u.speak[k].blocks.forEach(bl=>{const x=h('i');x.style.setProperty('--c',`var(--${bl[1]})`);f.appendChild(x);});c.appendChild(f);}return c;}
function rSpeak(){const u=U(),items=u.speak,pr=unitProg();pr.floors=pr.floors||[];const i=S.idx;
  if(i>=items.length){if(S.fill){S.fill=false;S.stage=5;go('unit');}else enterStage(4);return;}
  const it=items[i];const b=unitFrame(3,{mic:true});b.appendChild(qcard(it.ko,pad(i+1)+' / '+pad(items.length)));
  const wrap=h('div','ssw');let stk=stackCard(u,pr);const main=h('div','ssmain');const row=h('div','row n'+it.blocks.length);main.appendChild(row);wrap.append(stk,main);b.appendChild(wrap);
  let tries=0,fails=0,hinted=false,over=false;
  const nextItem=()=>{if(S.fill){const nx=items.findIndex((_,k)=>k>i&&pr.floors[k]!=='ok');S.idx=nx<0?items.length:nx;}else S.idx++;go('unit');};
  const ghost=()=>{row.innerHTML='';it.blocks.forEach(bl=>row.appendChild(blk(bl[0],bl[1],{cls:'ghost'})));};
  const showAns=()=>{row.innerHTML='';it.blocks.forEach(bl=>{const d=blk(bl[0],bl[1]);d.classList.add('flash');row.appendChild(d);});};
  const extra=cls=>{const o=main.querySelector('.'+cls);if(o)o.remove();};
  const redraw=pop=>{const n=stackCard(u,pr,pop);wrap.replaceChild(n,stk);stk=n;};
  const ask=()=>{extra('oops');micState('idle',ko_en('소리가 나면 말해 봐','Speak after the beep'));setCap(ko_en('한국어를 보고 영어로 말해 봐.','Read the Korean and say it in English.'));speak(it.ko,()=>later(micOn,200));};
  const micOn=()=>{if(S.noMic){bankMode();return;}SFX.mic();micState('rec',ko_en('듣는 중','Listening'));setCap(ko_en('듣고 있어…','Listening…'));listen(onHeard);};
  function grade(text){const a=diffWords(it.en,text);if(it.alt){const c=diffWords(it.alt,text);if(c.ok)return Object.assign(c,{alt:true});}
    const words=a.res.filter(r=>r.t!=='extra');let p=0;a.blocks=it.blocks.map(bl=>{const n=norm(bl[0]).split(' ').filter(Boolean).length;const part=words.slice(p,p+n);p+=n;
      if(part.every(r=>r.t==='ok'))return {st:'ok'};if(part.every(r=>r.t==='missing'))return {st:'missing'};return {st:'wrong',got:part.filter(r=>r.t!=='missing').map(r=>r.t==='ok'?r.w:r.got).join(' ')};});
    a.extras=a.res.filter(r=>r.t==='extra').map(r=>r.w);return a;}
  function paint(g){row.innerHTML='';it.blocks.forEach((bl,k)=>{const s=g.blocks[k];if(s.st==='ok')row.appendChild(blk(bl[0],bl[1]));else if(s.st==='missing')row.appendChild(blk(bl[0],bl[1],{cls:'ghost'}));else{const d=blk(s.got||'?',bl[1],{cls:'bad'});d.appendChild(h('span','fix',bl[0]));row.appendChild(d);}});g.extras.forEach(w=>row.appendChild(blk(w,'',{cls:'gray'})));}
  function why(g){const k=g.blocks.findIndex(s=>s.st!=='ok');const first=g.res.find(r=>r.t!=='ok');
    if(first.t==='extra')return FB('Speak & Stack','군더더기',{w:first.w});
    if(k>=0&&g.blocks[k].st==='missing')return FB('Speak & Stack','빠진 단어',{w:it.blocks[k][0].replace(/[.?!]$/,'')});
    if(k>=0&&it.blocks[k][1]==='key'){const vb=it.blocks.find(x=>x[1]==='verb');const lk=vb&&lockOf(u,vb[0]);if(lk)return FB('Speak & Stack',['틀린 열쇠','틀린 단어'],{verb:lk.verb,want:it.blocks[k][0].replace(/[.?!]$/,''),got:g.blocks[k].got});}
    if(first.t==='missing')return FB('Speak & Stack','빠진 단어',{w:first.w});return FB('Speak & Stack','틀린 단어',{got:first.got,want:first.want});}
  function onHeard(text,err){if(over)return;micState('idle');
    if(err==='denied'||err==='unsupported'||err==='network'){S.noMic=true;if(err==='network')toast(ko_en('지금은 말하기를 쓸 수 없어','Speaking is unavailable right now'));bankMode();return;}
    const g=text?grade(text):null;
    if(!g||g.hit===0){fails++;extra('oops');main.appendChild(h('div','oops',`<img src="img/f_oops.webp" alt=""><div>${ko_en('잘 안 들렸어. 다시 말해 봐!','I couldn\'t hear you. Try again!')}</div>`));
      if(fails>=3){say(ko_en('이번엔 블록으로 답해 보자.','Let\'s answer with blocks this time.'),()=>{extra('oops');bankMode();});}else say(ko_en('잘 안 들렸어. 다시 말해 봐!','I couldn\'t hear you. Try again!'),ask);return;}
    fails=0;if(g.ok){success(false);return;}
    paint(g);tries++;SFX.bad();stamp('no',true);const m=why(g);
    if(tries>=3){over=true;say(m,()=>{showAns();pr.floors[i]='fail';save();redraw();say(ko_en('정답은 ','The answer is ')+'**'+it.en+'**',()=>later(nextItem,700));setNext(true,nextItem);});}
    else if(tries===2){say(m,()=>{hinted=true;pr.hints=(pr.hints||0)+1;peek(()=>{ghost();ask();});});}
    else say(m,()=>{ghost();ask();});}
  function peek(then){const tag=h('div','tagp',ko_en('블록 보기','Peek'));main.insertBefore(tag,row);showAns();setCap(ko_en('블록을 잘 봐! 곧 사라져.','Look at the blocks! They will disappear.'));
    let n=3;const tick=()=>{tag.textContent=ko_en('블록 보기','Peek')+'  '+n;if(n--<=0){tag.remove();then();}else later(tick,1000);};tick();}
  function success(byBlocks){over=true;micState('hide');extra('bank');extra('micon');pr.floors[i]='ok';if(!byBlocks&&tries===0&&!hinted)pr.firstOk=(pr.firstOk||0)+1;save();showAns();SFX.snap();later(SFX.ok,200);stamp('ok',true);redraw(i);
    say(praise()+' **'+it.en+'**',()=>later(nextItem,600));setNext(true,nextItem);}
  function bankMode(){micState('hide');extra('oops');ghost();setCap(ko_en('블록을 순서대로 눌러 문장을 만들어 봐.','Tap the blocks in order to build the sentence.'));
    const others=[];items.forEach(x=>x.blocks.forEach(bl=>{if(!it.blocks.some(q=>q[0]===bl[0])&&!others.some(q=>q[0]===bl[0]))others.push(bl);}));
    const bank=h('div','bank');let pos=0,wrongs=0;shuffle(it.blocks.concat(others.length?[pickOne(others)]:[])).forEach(bl=>{const t=h('button','tile');t.appendChild(blk(bl[0],bl[1]));t.dataset.t=bl[0];
      t.onclick=()=>{if(over)return;if(bl[0]===it.blocks[pos][0]){row.replaceChild(blk(bl[0],bl[1]),row.children[pos]);t.classList.add('used');SFX.snap();pos++;wrongs=0;bank.querySelectorAll('.glow').forEach(x=>x.classList.remove('glow'));if(pos>=it.blocks.length)success(true);}
        else{SFX.bad();t.classList.remove('shake');void t.offsetWidth;t.classList.add('shake');if(++wrongs>=2){const g=[...bank.children].find(x=>x.dataset.t===it.blocks[pos][0]&&!x.classList.contains('used'));if(g)g.firstChild.classList.add('glow');}}};bank.appendChild(t);});
    main.appendChild(bank);
    if(SR&&!window.BB_FAKE){const mo=h('button','micon',ko_en('🎤 마이크 켜기','🎤 Turn on mic'));mo.onclick=()=>{S.noMic=false;P.mic=null;needMic(()=>rerender());};main.appendChild(mo);}}
  ghost();setNext(true,nextItem);needMic(()=>{if(S.noMic)bankMode();else ask();});}

/* ================= ⑤ Talk to Blocky ================= */
const ingOf=w=>/ie$/.test(w)?w.slice(0,-2)+'ying':/[^e]e$/.test(w)?w.slice(0,-1)+'ing':/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)?w+w.slice(-1)+'ing':w+'ing';
function rTalk(){const u=U(),turns=u.talk,pr=unitProg(),i=S.idx;if(i===0||!S.tk)S.tk={log:[]};
  const b=unitFrame(4,{mic:true});b.style.paddingTop='8px';b.appendChild(h('div','hintl',pad(Math.min(i+1,turns.length))+' / '+pad(turns.length)));
  const chat=h('div','chat');b.appendChild(chat);setNext(true,()=>{S.idx++;go('unit');});   // 프로토타입: 언제든 넘어갈 수 있음
  const addB=(t,face)=>{const m=h('div','msg',`<img src="img/${face||'f_base'}.webp" alt=""><div class="bub">${md(t)}</div>`);chat.appendChild(m);while(chat.children.length>3)chat.firstChild.remove();};
  const addMe=bls=>{const m=h('div','msg me');const bu=h('div','bub');bls.forEach(bl=>bu.appendChild(blk(bl[0],bl[1])));m.append(bu,h('div','av',P.icon||'🦊'));chat.appendChild(m);while(chat.children.length>3)chat.firstChild.remove();};
  S.tk.log.slice(-2).forEach(m=>m.who==='b'?addB(m.t,m.face):addMe(m.blocks));
  if(i>=turns.length){const out=FB('Talk to Blocky','마무리')||ko_en('이제 마무리하자.','Let\'s wrap up.');addB(out,'f_joy');say(out,()=>later(()=>enterStage(5),700));return;}
  const tn=turns[i];const restRole=u.level===1?'verb':(Object.keys(u.locks||{}).length?'key':'comp');const pre=tn.preset.map(x=>x[0]).join(' ');const re=new RegExp(tn.pattern,'i');
  const inp=h('div','inp');tn.preset.forEach(bl=>inp.appendChild(blk(bl[0],bl[1])));const hole=h('div','hole','');hole.style.setProperty('--c',`var(--${restRole})`);inp.appendChild(hole);b.appendChild(inp);
  let tries=0,fails=0,over=false;const line=L(tn.say);addB(line);S.tk.log.push({who:'b',t:line});
  const micOn=()=>{if(S.noMic){choices();return;}SFX.mic();micState('rec',ko_en('듣는 중','Listening'));listen(onHeard);};
  const known=rest=>{const r=norm(rest);return u.known.some(k=>{const kk=norm(k);return r===kk||r.split(' ').includes(kk)||r.includes(ingOf(kk))||(' '+r+' ').includes(' '+kk+' ');});};
  function accept(t,helped){over=true;micState('hide');const rest=t.slice(norm(pre).length).trim();const bls=tn.preset.concat([[rest+'.',restRole]]);hole.replaceWith(blk(rest+'.',restRole));const ob=b.querySelector('.bank');if(ob)ob.remove();const ol=b.querySelectorAll('.hintl')[1];if(ol)ol.remove();
    addMe(bls);S.tk.log.push({who:'me',blocks:bls});if(!helped)pr.tkOk=(pr.tkOk||0)+1;else pr.hints=(pr.hints||0)+1;save();SFX.ok();
    const echo=FB('Talk to Blocky',known(rest)?['아는 동사','아는 말']:['새 동사','새 말','아는 말','아는 동사'],{s:pre+' '+rest});addB(echo,'f_joy');S.tk.log.push({who:'b',t:echo,face:'f_joy'});
    say(echo,()=>later(()=>{S.idx++;go('unit');},500));}
  function onHeard(text,err){if(over)return;micState('idle');
    if(err==='denied'||err==='unsupported'||err==='network'){S.noMic=true;choices();return;}
    if(!text){if(++fails>=3){choices();return;}say(ko_en('잘 안 들렸어. 다시 말해 봐!','I couldn\'t hear you. Try again!'),micOn);return;}
    const t=norm(text).split(' ').map(w=>HOMO[w]||w).join(' ');if(re.test(t)){accept(t,false);return;}
    tries++;SFX.bad();inp.classList.remove('shake');void inp.offsetWidth;inp.classList.add('shake');
    const vb=tn.preset.find(x=>x[1]==='verb');const lk=vb&&lockOf(u,vb[0]);const keyName=lk?(lk.type==='ing'?'-ing':lk.type==='to'?'to':'-ing / to'):'';
    const m=(t.split(' ')[0]!==norm(pre).split(' ')[0]?FB('Talk to Blocky','주어 틀림',{subj:tn.preset[0][0]}):FB('Talk to Blocky','형태 틀림',{verb:vb?vb[0]:'',key:keyName}))+' '+L(tn.hint);
    if(tries>=2)say(m,choices);else say(m,micOn);}
  function choices(){if(over)return;micState('hide');const forms=[];u.known.forEach(k=>{[k,ingOf(k),'to '+k].forEach(f=>{if(re.test(norm(pre+' '+f))&&!forms.includes(f))forms.push(f);});});
    const pickd=shuffle(forms).slice(0,3);if(!pickd.length){later(()=>{S.idx++;go('unit');},600);return;}
    b.insertBefore(h('div','hintl',ko_en('이 중에서 골라 봐','Pick one')),null);const bank=h('div','bank');bank.style.alignSelf='center';
    pickd.forEach(f=>{const t=h('button','tile');t.appendChild(blk(f+'.',restRole));t.onclick=()=>accept(norm(pre+' '+f),true);bank.appendChild(t);});b.appendChild(bank);chat.style.display='none';setCap(ko_en('어려우면 블록을 골라도 돼.','You can pick a block if it\'s hard.'));}
  say(line,()=>needMic(()=>{setCap(L(tn.hint));later(micOn,150);}));}

/* ================= ⑥ Wrap Up ================= */
function rWrap(){const u=U(),items=u.speak,pr=unitProg();pr.done=true;const fl=pr.floors||[];const okN=items.filter((_,k)=>fl[k]==='ok').length,all=okN===items.length;
  const b=unitFrame(5,{cls:'wrap'});b.appendChild(h('div','',`<h2>${all?'Beautifully built!':okN?'Almost there!':"Let's try again!"}</h2><div class="sm">Unit ${u.unit}${all?' complete':''} · ${okN} / ${items.length} sentences</div>`));
  const g=h('div','wrapg');const tw=h('div','card tower');if(all)tw.appendChild(h('div','roof'));else tw.appendChild(h('div','more',okN?ko_en(`${items.length-okN}층 더`,`${items.length-okN} more`):ko_en(`${items.length}층을 지어 보자`,`Let's build ${items.length} floors`)));
  for(let k=items.length-1;k>=0;k--){const f=h('div','fl'+(fl[k]==='ok'?'':' off'));f.style.animationDelay=(k*0.08)+'s';if(okN===0&&k>0)continue;items[k].blocks.forEach(bl=>{const x=h('i');x.style.setProperty('--c',`var(--${bl[1]})`);x.style.setProperty('--w',Math.max(34,Math.min(96,Math.round(210/items[k].blocks.length)))+'px');f.appendChild(x);});if(okN===0)f.style.visibility='hidden';tw.appendChild(f);}
  tw.appendChild(h('div','base'));const im=h('img','talker');im.src='img/'+(all?'cheer':'stand')+'.webp';im.alt='Blocky';tw.appendChild(im);g.appendChild(tw);
  const right=h('div','wright');const sl=h('div','card slist');items.forEach((it,k)=>{const ok=fl[k]==='ok';const bt=h('button',ok?'ok':'',`<i>${ok?'✓':''}</i>${it.en}`);bt.onclick=()=>speak('**'+it.en+'**');sl.appendChild(bt);});right.appendChild(sl);
  const btns=h('div','wbtns');const mk=(t,cls,fn)=>{const x=h('button','btn '+cls,t);x.onclick=fn;btns.appendChild(x);};
  const back=()=>{pr.at=null;save();S.flash=uid(u.level,u.book,u.unit+1);go('level');};const fill=()=>{S.fill=true;S.stage=3;S.idx=items.findIndex((_,k)=>fl[k]!=='ok');go('unit');};
  if(all){mk('Practice again','',()=>startUnit(u.id));mk('Back to units','deep',back);}else if(okN){mk(ko_en('빈 층 채우기','Fill the empty floors'),'deep',fill);mk('Back to units','',back);}else mk(ko_en('빈 층 채우기','Fill the empty floors'),'deep',fill);
  right.appendChild(btns);g.appendChild(right);b.appendChild(g);save();
  if(all)SFX.fanfare();say(all?(FB('Wrap Up','완성')||ko_en('멋지게 지었어!','Beautifully built!')):okN?(FB('Wrap Up','미완성')||ko_en('거의 다 왔어!','Almost there!')):ko_en('다시 해 보자!','Let\'s try again!'));setNext(true,all?back:fill);}

/* ================= 게임 공통: 시작 화면 ================= */
function rGameStart(){const q=S.game==='quiz';screen(0);BGM.set(null);const avail=q?[1,2,3,4,5,6]:LV_WITH_DATA;if(!avail.includes(S.glv))S.glv=avail.includes(P.lastLevel)?P.lastLevel:avail[0];
  const d=h('div','game '+(q?'quiz':'rain'),(q?'<div class="strip"></div><div class="lights"></div><div class="floor"></div>':'')+`<div class="gtop">${q?'BLOCKY QUIZ':'BLOCK RAIN'}</div><button class="x" aria-label="닫기">✕</button>`);
  d.querySelector('.x').onclick=()=>go('town');
  const g=h('div','gstart',`<img src="img/${q?'mag':'wave'}.webp" alt="Blocky"><div><h1>${q?'Blocky Quiz':'Block Rain'}</h1><p>${q?ko_en('블로키가 내는 문법 용어 퀴즈! 한 판에 10문제.','Blocky\'s grammar quiz! 10 questions a round.'):ko_en('떨어지는 블록을 순서대로 눌러 문장을 지어 봐!','Tap the falling blocks in order to build the sentence!')}</p><div class="best">BEST&nbsp; ${(P.best[S.game]||0).toLocaleString()}</div><div class="lvl">LEVEL</div><div class="lvpick"></div></div>`);
  const pk=g.querySelector('.lvpick');LEVELS.forEach((Lv,i)=>{const n=i+1;const bt=h('button',n===S.glv?'on':'',String(n));bt.style.setProperty('--c',Lv[1]);bt.style.setProperty('--k',Lv[2]);bt.disabled=!avail.includes(n);bt.onclick=()=>{S.glv=n;pk.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===bt));};pk.appendChild(bt);});
  const st=h('button','go','▶&nbsp; Start');st.onclick=()=>go(S.game);g.lastChild.appendChild(st);d.appendChild(g);app.appendChild(d);}
function pausePopup(resume,quit){return popup({face:'f_base',title:ko_en('잠깐 멈췄어','Paused'),body:ko_en('계속할까, 그만할까?','Keep playing or stop?'),btns:[[ko_en('계속하기','Keep playing'),'pri',resume],[ko_en('그만하기','Stop'),'',quit]]});}
function endGame(res){const old=P.best[res.game]||0;res.nb=res.score>old;res.best=Math.max(old,res.score);P.best[res.game]=res.best;save();go('gres',{res});}

/* ================= Block Rain ================= */
function rRain(){screen(0);BGM.set('rain');const lv=S.glv||LV_WITH_DATA[0];
  const pool=[];const seen=new Set();Object.values(UNITS).filter(u=>u.level===lv).forEach(u=>u.warmup.concat(u.speak).forEach(x=>{const k=x.blocks.map(b=>b[0]).join(' ');if(!seen.has(k)){seen.add(k);pool.push({ko:x.ko,blocks:x.blocks});}}));
  const vocab={};pool.forEach(x=>x.blocks.forEach(bl=>{(vocab[bl[1]]=vocab[bl[1]]||new Set()).add(bl[0]);}));
  const d=h('div','game rain',`<div class="gtop" id="rTop"></div><button class="x" aria-label="닫기">✕</button><div class="sc" id="rSc">0</div><div class="hearts" id="rH"></div><div class="ko" id="rKo"></div><div class="lvup" id="rUp"></div><div class="tray" id="rTray"></div>`);app.appendChild(d);
  const G={score:0,lives:10,round:0,level:1,need:[],fill:0,drops:[],running:true,speed:1,last:performance.now(),spawnT:0,order:[],paused:false};
  const hud=()=>{$('#rTop').textContent='BLOCK RAIN · '+G.level+ko_en('단계','');$('#rH').textContent='❤ '.repeat(G.lives)+'♡ '.repeat(10-G.lives);$('#rSc').textContent=G.score.toLocaleString();};
  const tray=()=>{const t=$('#rTray');t.innerHTML='';G.need.forEach((bl,k)=>{if(k<G.fill)t.appendChild(blk(bl[0],bl[1]));else{const ho=h('div','hole',k===G.fill?'?':'');t.appendChild(ho);}});};
  function newRound(){G.round++;if(G.round%5===1&&G.round>1&&G.level<100){G.level++;G.speed=1+(G.level-1)*0.12;const l=$('#rUp');l.textContent=G.level+ko_en('단계!',' !');l.classList.remove('show');void l.offsetWidth;l.classList.add('show');SFX.ok();}
    if(!G.order.length)G.order=shuffle(pool);const s=G.order.shift();G.need=s.blocks;G.fill=0;$('#rKo').textContent=s.ko;tray();G.drops.forEach(o=>o.el.remove());G.drops=[];G.spawnT=0;hud();}
  function spawn(){const want=G.need[G.fill];if(!want)return;const live=G.drops.filter(o=>!o.dead);const has=live.some(o=>o.text===want[0]);let text=want[0],role=want[1];
    if(has||Math.random()<0.4){const arr=[...(vocab[role]||[])].filter(w=>w!==want[0]);if(arr.length)text=pickOne(arr);else if(has)return;}
    const e=h('div','drop');e.appendChild(blk(text,role));d.appendChild(e);const w=e.offsetWidth;const o={el:e,text,x:20+Math.random()*(928-w-40),y:122,vy:(70+Math.random()*26)*G.speed,dead:false};e.style.transform=`translate(${o.x}px,${o.y}px)`;
    e.onpointerdown=ev=>{ev.preventDefault();if(o.dead||!G.running)return;
      if(o.text===G.need[G.fill][0]){o.dead=true;e.classList.add('hit');SFX.snap();G.fill++;G.score+=10*G.level;tray();hud();setTimeout(()=>e.remove(),250);
        if(G.fill>=G.need.length){G.running=false;SFX.ok();G.score+=20*G.level;hud();speak('**'+G.need.map(b=>b[0]).join(' ')+'**');later(()=>{G.running=true;newRound();},1100);}}
      else{e.classList.add('shake');SFX.bad();G.lives--;hud();setTimeout(()=>e.classList.remove('shake'),450);if(G.lives<=0)over();}};
    G.drops.push(o);}
  function tick(now){raf=requestAnimationFrame(tick);if(!G.running||G.paused){G.last=now;return;}const dt=Math.min(0.05,(now-G.last)/1000||0);G.last=now;
    G.spawnT-=dt;if(G.spawnT<=0){spawn();G.spawnT=Math.max(0.5,1.1/G.speed);}
    G.drops.forEach(o=>{if(o.dead)return;o.y+=o.vy*dt;o.el.style.transform=`translate(${o.x}px,${o.y}px)`;if(o.y>424){o.dead=true;if(o.text===(G.need[G.fill]||[])[0]){G.lives--;hud();SFX.bad();if(G.lives<=0){over();return;}}o.el.style.transition='opacity .25s';o.el.style.opacity='0';setTimeout(()=>o.el.remove(),260);}});
    G.drops=G.drops.filter(o=>!o.dead);}
  function over(){G.running=false;endGame({game:'rain',score:G.score,stage:G.level});}
  const pause=()=>{if(G.paused)return;G.paused=true;pausePopup(()=>{G.paused=false;G.last=performance.now();},over);};
  d.querySelector('.x').onclick=pause;const vis=()=>{if(document.hidden&&S.route==='rain')pause();};document.addEventListener('visibilitychange',vis,{once:true});
  newRound();raf=requestAnimationFrame(tick);}

/* ================= Blocky Quiz ================= */
function rQuiz(){BGM.set(null);const lv=S.glv||1;let pool=TERMS.filter(t=>t.level===lv);if(pool.length<3)pool=TERMS.filter(t=>t.level<=lv);
  const miss=(P.qmiss||[]).map(n=>pool.find(t=>t.term===n)).filter(Boolean);let order=miss.concat(shuffle(pool.filter(t=>!miss.includes(t))));while(order.length<10)order=order.concat(shuffle(pool));order=order.slice(0,10);
  const Q={n:0,score:0,hearts:3,streak:0,right:0,missed:[],marks:[]};
  const hi=t=>md(t).replace(/<b>/g,'<mark>').replace(/<\/b>/g,'</mark>');const plain=t=>String(t).replace(/\*\*/g,'');
  const finish=()=>{P.qmiss=[...new Set(Q.missed)];endGame({game:'quiz',score:Q.score,right:Q.right,total:10,missed:P.qmiss.slice()});};
  function ask(){screen(0);const T=order[Q.n];const seenOk=(P.qa[T.term]||0)>=2;let type='A';if(Q.n===3)type='B';else if(Q.n===7)type='C';else if(seenOk)type=pickOne(['A','B','C']);
    const pairT=T.pair&&pool.find(t=>t!==T&&(t.term===T.pair||t.term.startsWith(T.pair)));let ds=shuffle(pool.filter(t=>t!==T&&t!==pairT));const wrong=(pairT?[pairT]:[]).concat(ds).slice(0,2);const opts=shuffle([T].concat(wrong));const ci=opts.indexOf(T);
    const d=h('div','game quiz',`<div class="strip"></div><div class="lights"></div><div class="floor"></div><div class="gtop">BLOCKY QUIZ</div><button class="x" aria-label="닫기">✕</button><div class="prog">${order.map((_,k)=>`<i class="${k<Q.n?(Q.marks[k]?'d':'x'):k===Q.n?'n':''}">${k===Q.n?k+1:''}</i>`).join('')}</div><div class="sc">${Q.score.toLocaleString()}</div><div class="hearts">${'❤'.repeat(Q.hearts)+'♡'.repeat(3-Q.hearts)}</div><img class="host talker" src="img/guide0.webp" alt="Blocky"><div class="pod"></div><div class="plate">QUIZ</div>`);
    const ex=T.ex[Q.n%T.ex.length]||T.ex[0]||'';const board=h('div','board',`<span class="q">Q${Q.n+1}</span><button class="spk" aria-label="다시 듣기">🔊</button>`+(type==='A'?`<div class="d">${T.desc}</div><div class="ex">${hi(ex)}</div><div class="ask">${ko_en('색칠한 부분의 이름은?','What is the highlighted part called?')}</div>`:`<div class="term">${T.term}</div><div class="ask">${type==='B'?ko_en('이 용어의 뜻은?','What does this term mean?'):ko_en('이 용어가 들어 있는 문장은?','Which sentence has it?')}</div>`));
    const timer=h('div','timer','<i></i>');const ans=h('div','ans'+(type==='A'?'':' col'));
    const read=type==='A'?T.desc:(T.term.replace(/\s*\(.*\)/,'')+(type==='B'?'. 무슨 뜻일까?':'. 어떤 문장일까?'));board.querySelector('.spk').onclick=e=>{e.stopPropagation();speak(read);};
    let done=false,paused=false,t0=0,left=(type==='A'?15:20)*1000,running=false;
    opts.forEach((o,k)=>{const a=h('button','a'+(type==='A'&&o.term.length>7?' long':''),`<em>${'ABC'[k]}</em>`+(type==='A'?o.term:type==='B'?`<span>${o.desc}</span><button class="spk" aria-label="보기 듣기">🔊</button>`:`<span class="en">${hi(o.ex[0])}</span><button class="spk" aria-label="보기 듣기">🔊</button>`));
      const sp=a.querySelector('.spk');if(sp)sp.onclick=e=>{e.stopPropagation();speak(type==='B'?o.desc:'**'+plain(o.ex[0])+'**');};a.onclick=()=>reveal(k);ans.appendChild(a);});
    d.append(board,timer,ans);app.appendChild(d);const top=board.offsetTop+board.offsetHeight+12;timer.style.top=top+'px';ans.style.top=(top+24)+'px';
    const bar=timer.firstChild,total=left;const tick=now=>{raf=requestAnimationFrame(tick);if(!running||paused||done){t0=now;return;}left-=now-t0;t0=now;bar.style.width=Math.max(0,left/total*100)+'%';if(left<=0)reveal(-1);};raf=requestAnimationFrame(tick);
    function reveal(k){if(done)return;done=true;stopSpeech();const ok=k===ci;[...ans.children].forEach((a,j)=>{if(j===ci){a.classList.add('ok');a.appendChild(h('span','mk','✓'));}else if(j===k){a.classList.add('no');a.appendChild(h('span','mk','✕'));}else a.classList.add('off');const s=a.querySelector('.spk');if(s)s.remove();});
      const host=d.querySelector('.host');Q.marks[Q.n]=ok;
      if(ok){Q.score+=100+20*Q.streak;Q.streak++;Q.right++;if(type==='A')P.qa[T.term]=(P.qa[T.term]||0)+1;SFX.ok();host.src='img/cheer.webp';host.classList.add('jump');speak(T.term.replace(/\s*\(.*\)/,'')+'!');}
      else{Q.hearts--;Q.streak=0;Q.missed.push(T.term);SFX.bad();host.src='img/tilt.webp';const m=ko_en('정답은 ','It\'s ')+T.term.replace(/\s*\(.*\)/,'')+'!';d.appendChild(h('div','say',m));speak(m);}
      d.querySelector('.sc').textContent=Q.score.toLocaleString();d.querySelector('.hearts').textContent='❤'.repeat(Math.max(0,Q.hearts))+'♡'.repeat(3-Math.max(0,Q.hearts));const pi=d.querySelectorAll('.prog i')[Q.n];pi.className=ok?'d':'x';pi.textContent='';save();
      let moved=false;const nx=()=>{if(moved)return;moved=true;Q.n++;if(Q.hearts<=0||Q.n>=order.length)finish();else ask();};later(nx,2000);later(()=>{d.onclick=e=>{if(!e.target.closest('.x'))nx();};},350);}
    d.querySelector('.x').onclick=e=>{e.stopPropagation();if(paused)return;paused=true;stopSpeech();pausePopup(()=>{paused=false;},finish);};
    speak(read,()=>{running=true;});later(()=>{running=true;},6000);}
  ask();}

/* ================= 게임 결과 ================= */
function rGameResult(){const r=S.res||{game:'rain',score:0,best:0};screen(0);BGM.set(null);
  if(r.game==='rain'){const d=h('div','game rain',`<div class="gtop">BLOCK RAIN · ${ko_en('결과','Result')}</div><button class="x" aria-label="닫기">✕</button>`);d.querySelector('.x').onclick=()=>go('town');
    const c=h('div','gres',`<img src="img/${r.nb?'f_joy':'f_base'}.webp" alt="">`+(r.nb?'<span class="nb">NEW BEST!</span>':'')+`<div class="num">${r.score.toLocaleString()}</div><div class="sm">${r.stage}${ko_en('단계',' stage')} · ${ko_en('최고 기록','Best')} ${r.best.toLocaleString()}</div>`);
    const a=h('button','btn deep',ko_en('▶ 한 판 더','▶ Play again'));a.onclick=()=>go('rain');const t=h('button','btn',ko_en('Block Town으로','Back to Block Town'));t.onclick=()=>go('town');c.append(a,t);d.appendChild(c);app.appendChild(d);if(r.nb)SFX.fanfare();return;}
  const good=r.right>=8;const d=h('div','game quiz qres',`<div class="strip"></div><div class="lights"></div><div class="floor"></div><div class="gtop">BLOCKY QUIZ · ${ko_en('결과','Result')}</div><button class="x" aria-label="닫기">✕</button><img class="host talker" src="img/${good?'cheer':'stand'}.webp" alt="Blocky"><div class="pod"></div><div class="plate">QUIZ</div>`);d.querySelector('.x').onclick=()=>go('town');
  const c1=h('div','card1',`<small>RESULT</small><div class="n">${r.right} / ${r.total}</div><div class="sm">${ko_en('점수','Score')} ${r.score.toLocaleString()} · ${ko_en('최고 기록','Best')} ${r.best.toLocaleString()}</div>`);
  const a=h('button','btn deep',ko_en('▶ 한 판 더','▶ Play again'));a.onclick=()=>go('quiz');const t=h('button','btn',ko_en('Block Town으로','Back to Block Town'));t.onclick=()=>go('town');c1.append(a,t);
  const c2=h('div','card2',`<h4>${ko_en('헷갈린 용어','Tricky terms')}</h4>`);const ms=(r.missed||[]).map(n=>TERMS.find(x=>x.term===n)).filter(Boolean);
  if(!ms.length)c2.appendChild(h('div','foot2',ko_en('전부 맞혔어!','All correct!')));
  ms.slice(0,3).forEach(T=>{const it=h('div','it',`<b>${T.term}</b>`);const bt=h('button','',ko_en('🔊 설명 다시 듣기','🔊 Hear it again'));bt.onclick=()=>speak(T.desc+' [pause:400] **'+String(T.ex[0]).replace(/\*\*/g,'')+'**');it.appendChild(bt);c2.appendChild(it);});
  if(ms.length)c2.appendChild(h('div','foot2',ko_en('다음 판에 먼저 나와요','These come first next round')));d.append(c1,c2);app.appendChild(d);
  if(good)SFX.fanfare();speak(good?ko_en('대단해!','Amazing!'):ko_en('다시 해 보자!','Let\'s try again!'));}

/* ================= 시작 ================= */
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
window.BB={S,P,go,UNITS,TERMS};
go(P.started?'town':'start');
