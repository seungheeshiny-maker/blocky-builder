/* Blocky Builder Online — 공통 도구.
   ① 대사에서 영어를 자동으로 찾는다(autoBold · segs)
   ② 권별 콘텐츠 엑셀을 앱 데이터로 바꾸고 검사한다(convertBook)
   앱(브라우저)과 tools/build.js(node)가 같은 파일을 쓴다. */
(function(root){
'use strict';
const ROLES=['subj','verb','obj','comp','time','key','aux','neg','wh','conj'];
const SUBJ=new Set(['i','you','we','they','he','she','it']);
const HANGUL=/[\uAC00-\uD7A3]/;
const nrm=t=>String(t||'').toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9' \-]/g,' ').replace(/\s+/g,' ').trim();

/* ---------- ① 영어 자동 인식 ---------- */
const TOK="(?:-?[A-Za-z][A-Za-z'’]*(?:-[A-Za-z]+)*|_{2,})";
const RUN=new RegExp(TOK+"(?: (?:"+TOK+"|\\d+))*[.,!?]*","g");
const NOT_EN=/^(동사|부정사|형(?![가-힣]))/;          // be동사 · to부정사 · -ing형 은 한국어 낱말로 읽는다
function autoBold(text){
  text=String(text==null?'':text);
  if(text.indexOf('**')>=0||!HANGUL.test(text))return text;      // 직접 표시했거나 영어 문장이면 그대로
  const keep=[];let t=text.replace(/\{[^}]*\}|\[pause(?::\d+)?\]/g,m=>{keep.push(m);return '\u0001'+(keep.length-1)+'\u0002';});
  t=t.replace(RUN,(m,off,all)=>{
    const rest=all.slice(off+m.length);
    if(NOT_EN.test(rest))return m;
    if(/^[A-Z]$/.test(m)&&m!=='I'&&HANGUL.test(rest.charAt(0)))return m;   // "A안"처럼 기호로 쓴 알파벳 한 글자
    return '**'+m+'**';});
  return t.replace(/\u0001(\d+)\u0002/g,(m,i)=>keep[+i]);
}
const isEn=t=>/^[A-Za-z0-9 ,.'’!?\-:;()]+$/.test(t);
const ACTS=['등장','바뀜','끼움','교체','강조','완성','지움','표','무너짐','흔들림'];
const END_RE=new RegExp('\\[\\s*(?:'+ACTS.join('|')+')[^\\]]*\\]','g');
const CUE_RE=/\{[^}]*\}/g;
/* 대사에서 표시를 뗀다: 말풍선·음성용 */
function stripMarks(text){return String(text==null?'':text).replace(END_RE,'').replace(CUE_RE,'').replace(/\s{2,}/g,' ').replace(/\s+([,.!?])/g,'$1').trim();}
function segs(text){
  const out=[];let k=0;
  autoBold(String(text==null?'':text).replace(END_RE,'')).replace(/…/g,'[pause:700]').split(/(\*\*[^*]+\*\*|\[pause(?::\d+)?\]|\{[^}]*\})/g).forEach(p=>{
    if(!p)return;const pm=p.match(/^\[pause(?::(\d+))?\]$/);
    if(pm){out.push({pause:pm[1]?+pm[1]:800});return;}
    if(/^\{[^}]*\}$/.test(p)){out.push({cue:k++});return;}
    const bold=p.startsWith('**');let t=bold?p.slice(2,-2):p;
    t=t.replace(/[—…"“”_]/g,' ').replace(/\s+/g,' ').trim();
    if(!t||/^[\s.,!?]+$/.test(t))return;
    const en=isEn(t);let say=t;if(en&&/^I[.!,]?$/.test(t))say='Eye';
    out.push({t,say,en,bold});if(/,$/.test(t))out.push({pause:400});});
  return out;
}

/* ---------- 블록 표기 ---------- */
function blkLegacy(s){s=String(s).trim();const m=s.match(/^(.*)\(\s*([\w]+)\s*(?::\s*([^)]*))?\)$/);if(m)return m[3]&&m[3].trim()?[m[1].trim(),m[2],m[3].trim()]:[m[1].trim(),m[2]];return [s,SUBJ.has(s.replace(/[.?!]/g,'').toLowerCase())?'subj':'verb'];}
function blocksLegacy(s){s=String(s==null?'':s);if(s.indexOf('|')<0&&s.indexOf('(')<0&&s.trim().indexOf(' ')>0)return s.trim().split(/\s+/).map(blkLegacy);return s.split(/\s*\|\s*/).filter(x=>x.trim()).map(blkLegacy);}
/* 새 표기: 글자(역할) 또는 글자(역할:라벨). 역할을 안 쓰면 앞 문장에서 물려받는다. */
function parseBlock(s){s=String(s).trim();const m=s.match(/^(.*)\(\s*([A-Za-z]+)\s*(?::\s*([^)]*))?\)$/);if(m)return {t:m[1].trim(),role:m[2].toLowerCase(),label:(m[3]||'').trim(),lock:''};return {t:s,role:'',label:'',lock:''};}
function parseRow(s){return String(s==null?'':s).split(/\s*\|\s*/).map(x=>x.trim()).filter(Boolean).map(parseBlock);}
const sent=row=>row.map(b=>b.t).join(' ');
const same=(a,b)=>nrm(a.t)===nrm(b.t);
const cp=row=>row.map(b=>Object.assign({},b));
const pack=row=>row.map(b=>[b.t,b.role,b.lock||'',b.label||'']);

/* 두 문장을 맞춰 본다: 그대로인 블록 / 바뀐 블록 / 새 블록 / 빠진 블록 */
function align(a,b){
  const n=a.length,m=b.length,dp=[];for(let i=0;i<=n;i++){dp.push(new Array(m+1).fill(0));}
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=same(a[i],b[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const raw=[];let i=0,j=0;
  while(i<n||j<m){
    if(i<n&&j<m&&same(a[i],b[j])){raw.push({k:'keep',i,j});i++;j++;}
    else if(i<n&&(j>=m||dp[i+1][j]>=dp[i][j+1])){raw.push({k:'del',i});i++;}
    else{raw.push({k:'ins',j});j++;}}
  const out=[];let g=[];
  const flush=()=>{const d=g.filter(x=>x.k==='del'),s=g.filter(x=>x.k==='ins');const p=Math.min(d.length,s.length);
    for(let k=0;k<p;k++)out.push({k:'rep',i:d[k].i,j:s[k].j});for(let k=p;k<d.length;k++)out.push(d[k]);for(let k=p;k<s.length;k++)out.push(s[k]);g=[];};
  raw.forEach(e=>{if(e.k==='keep'){flush();out.push(e);}else g.push(e);});flush();
  return {ops:out,common:dp[0][0]};
}
/* 역할·라벨을 안 쓴 블록은 앞 문장의 같은 글자 또는 같은 자리에서 물려받는다 */
function inherit(to,from){
  const al=align(from,to);
  al.ops.forEach(e=>{if(e.k==='keep'||e.k==='rep'){const s=from[e.i],d=to[e.j];if(!d.role){d.role=s.role;if(!d.label)d.label=s.label;}else if(e.k==='keep'&&!d.label&&d.role===s.role)d.label=s.label;}});
  return to;
}

/* ---------- 대사에서 블록이 읽히는 순간 찾기 ---------- */
/* 한국어 대사: 자동으로 찾은 영어 조각의 순서(0,1,2…)가 곧 시점 */
function finderKo(line){
  const B=segs(line).filter(s=>s.bold&&s.en).map(s=>nrm(s.t));
  return {find(texts,from){for(let n=Math.max(0,from||0);n<B.length;n++){if(texts.some(t=>nrm(t)&&nrm(t)===B[n]))return n;}return null;},next:n=>n+1,
    finish(){return {text:line,index:n=>n};}};
}
/* 영어 대사: 문장 전체가 영어라, 블록 글자가 나오는 자리를 찾아 그 부분만 강조한다 */
function finderEn(line,sentences){
  line=String(line||'');const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const bare=t=>String(t).replace(/[.,!?]+$/,'').trim();
  const occ=(t,from,flags)=>{const b=bare(t);if(!b)return null;const pre=/^[A-Za-z]/.test(b)?"(?<![A-Za-z'’])":'',post=/[A-Za-z]$/.test(b)?"(?![A-Za-z'’])":'';
    const re=new RegExp(pre+esc(b).replace(/ /g,'\\s+')+post+'[.,!?]*',flags);re.lastIndex=from;const m=re.exec(line);return m?[m.index,m.index+m[0].length]:null;};
  const spans=[];(sentences||[]).forEach(s=>{let p=0,m;while((m=occ(s,p,'g'))){spans.push(m);p=m[1];}});
  const used=[];
  return {find(texts,from){from=from||0;let best=null;
      ['g','gi'].some(fl=>{texts.forEach(t=>{const m=occ(t,from,fl);if(m&&(!best||m[0]<best[0]||(m[0]===best[0]&&m[1]>best[1])))best=m;});return !!best;});
      if(!best)return null;
      const cover=spans.find(s=>s[0]<=best[0]&&s[1]>=best[1]&&s[0]>=from);if(cover)best=cover;
      const hit=used.find(u=>u[0]<best[1]&&best[0]<u[1]);if(hit)best=hit;else used.push(best);
      return best[0];},
    next:pos=>{const u=used.find(x=>x[0]===pos);return u?u[1]:pos+1;},
    finish(){const us=used.slice().sort((a,b)=>a[0]-b[0]);let out='',p=0;us.forEach(u=>{out+=line.slice(p,u[0])+'**'+line.slice(u[0],u[1])+'**';p=u[1];});out+=line.slice(p);
      const idx={};us.forEach((u,k)=>idx[u[0]]=k);return {text:us.length?out:line,index:pos=>idx[pos]};}};
}

/* ---------- 장면 유형 ---------- */
const TYPES=['말만 하기','무대 비우기','블록 놓기','블록 바꾸기','단어 바꿔 끼우기','문장 완성','틀린 예 (무너짐)','틀린 예 (흔들림)','표로 정리','확인 문제'];
const AUTO_MOTION={'말만 하기':'talk','무대 비우기':'talk','블록 놓기':'lift','블록 바꾸기':'talk','단어 바꿔 끼우기':'talk','문장 완성':'jump','틀린 예 (무너짐)':'tilt→jump','틀린 예 (흔들림)':'tilt','표로 정리':'lift'};
const MOTIONS=['talk','wave','lift','jump','tilt','tilt→jump'];
function lockType(U,word){const w=nrm(word).split(' ').pop();for(const type of Object.keys(U.locks||{})){if((U.locks[type]||[]).some(v=>v===w))return type;}return null;}
const hasKey=row=>row.some(b=>b.role==='key');
function setLocks(U,row,state){row.forEach(b=>{if(b.role==='verb'&&lockType(U,b.t))b.lock=state;else if(b.role!=='verb')b.lock='';});return row;}

/* 한 씬을 '언제 무엇이 일어나는지'로 푼다. 한국어·영어 대사에 대해 따로 계산한다. */
function planScene(U,r,stage,warn){
  const type=r.type,A0=r.A,B0=r.B;
  // steps: {row|op, cues:[글자…], fb:'start'|'end', after:'base'|'prev'}
  const steps=[];const sentences=[];let cur=cp(stage.row),fin={row:null,grid:null};
  const addSent=row=>{if(row.length>1)sentences.push(sent(row));};
  const needRoles=(row,what)=>{const bad=row.filter(b=>!b.role);if(bad.length)throw new Error(what+'의 "'+bad.map(b=>b.t).join('", "')+'" 블록에 역할이 없습니다. 처음 나오는 블록은 '+bad[0].t+'(subj)처럼 역할을 써 주세요.');
    const un=row.filter(b=>ROLES.indexOf(b.role)<0);if(un.length)throw new Error(what+'의 역할 "'+un[0].role+'"을(를) 모릅니다. 쓸 수 있는 역할: '+ROLES.join(', '));};
  const showA=(fb)=>{            // 블록 칸(A)을 무대에 올린다
    if(!A0.length){if(!cur.length)throw new Error('무대에 블록이 없습니다. "블록" 칸에 문장을 써 주세요.');return;}
    const A=inherit(cp(A0),cur);needRoles(A,'"블록" 칸');
    setLocks(U,A,hasKey(A)?'open':'');
    const al=align(cur,A);const pure=cur.length>0&&al.ops.every(e=>e.k==='keep'||e.k==='ins')||cur.length===0;
    addSent(A);
    if(al.ops.every(e=>e.k==='keep')){cur=A;return;}
    if(pure){                    // 새 블록만 더해진다 → 읽힐 때 하나씩 내려온다
      const add=al.ops.filter(e=>e.k==='ins').map(e=>A[e.j]);
      steps.push({group:add.map(b=>({cues:[b.t],blk:b})),all:[sent(A)],final:A,fb:fb||'start',kind:'add'});
    }else steps.push({row:cp(A),cues:[sent(A)],fb:fb||'start',anim:'show',base:true});
    cur=A;};
  if(type==='말만 하기'){ if(A0.length)showA(); }
  else if(type==='무대 비우기'){ steps.push({row:[],cues:[],fb:'start',anim:'show',quiet:true});cur=[]; }
  else if(type==='블록 놓기'){ if(!A0.length)throw new Error('"블록" 칸이 비어 있습니다.');showA();steps.push({op:{op:'snap'},cues:[sent(cur)],fb:'none',after:'last',onlyLater:true}); }
  else if(type==='문장 완성'){ showA();steps.push({op:{op:'snap'},cues:[],fb:'start'});steps.push({op:{op:'echo',text:sent(cur),ms:3000},cues:[sent(cur)],fb:'start'}); addSent(cur); }
  else if(type==='블록 바꾸기'||type==='틀린 예 (흔들림)'||type==='틀린 예 (무너짐)'){
    showA();const A=cp(cur);const wrong=type!=='블록 바꾸기';
    let B;
    if(!B0.length){ if(type==='틀린 예 (무너짐)'){if(A.length<2)throw new Error('블록이 2개 이상 있어야 자리를 바꿀 수 있습니다.');B=null;}else throw new Error('"바뀐 뒤" 칸이 비어 있습니다.'); }
    else{B=inherit(cp(B0),A);needRoles(B,'"바뀐 뒤" 칸');}
    if(B===null){ steps.push({op:{op:'swap'},cues:[],fb:'end'}); }
    else{
      addSent(B);const al=align(A,B);
      const adds=hasKey(B)&&!hasKey(A);
      if(!wrong){ if(adds){const v=A.find(b=>b.role==='verb'&&lockType(U,b.t));if(v){setLocks(U,A,'locked');steps.push({row:cp(A),cues:[v.t],fb:'start',anim:'diff'});}} setLocks(U,B,hasKey(B)?'open':''); }
      else B.forEach(b=>{const s=A.find(x=>same(x,b));b.lock=s?s.lock:'';});
      const edits=al.ops.filter(e=>e.k!=='keep');
      if(!edits.length)throw new Error('"블록"과 "바뀐 뒤"가 같습니다.');
      // 바뀌는 블록마다 그 글자가 읽힐 때 바뀐다. 못 찾으면 바뀐 문장이 읽힐 때, 그것도 없으면 대사가 끝난 뒤.
      steps.push({group:edits.filter(e=>e.k!=='del').map(e=>({cues:[B[e.j].t],edit:e,blk:B[e.j]})),from:cp(A),to:B,al:al,all:[sent(B)],final:B,fb:'end',kind:'edit',needWarn:!wrong,wrong:wrong});
      if(!wrong)steps.push({op:{op:'snap'},cues:[sent(B)],fb:'none',after:'last',onlyLater:true});
    }
    if(type==='틀린 예 (흔들림)'){steps.push({op:{op:'wobble'},cues:[],fb:'end'});steps.push({row:cp(A),cues:[],fb:'end',anim:'show',quiet:true});cur=A;}
    else if(type==='틀린 예 (무너짐)'){steps.push({op:{op:'wobble'},cues:[],fb:'end'});steps.push({op:{op:'collapse'},cues:[],fb:'end'});steps.push({op:{op:'restore',row:pack(A)},cues:[],fb:'end'});cur=A;}
    else cur=B;
  }
  else if(type==='단어 바꿔 끼우기'){
    showA();const base=cp(cur);if(!B0.length)throw new Error('"바꿔 끼울 말" 칸이 비어 있습니다. You(subj) / We / They 처럼 써 주세요.');
    const items=B0;const role0=(items.find(x=>x.role)||{}).role;let slot=-1;
    if(role0){const c=base.map((b,k)=>b.role===role0?k:-1).filter(k=>k>=0);if(c.length===1)slot=c[0];else if(c.length>1){const k=base.findIndex(b=>items.some(it=>same(it,b)));if(k>=0)slot=k;else throw new Error('문장에 '+role0+' 블록이 '+c.length+'개라 어느 자리를 바꿀지 알 수 없습니다.');}
      else throw new Error('문장에 '+role0+' 역할의 블록이 없습니다.');}
    else{slot=base.findIndex(b=>items.some(it=>same(it,b)));if(slot<0)throw new Error('어느 자리를 바꿀지 알 수 없습니다. 첫 단어에 You(subj)처럼 역할을 써 주세요.');}
    let prevRow=base;
    items.forEach((it,k)=>{const R=cp(prevRow);R[slot]={t:it.t,role:it.role||base[slot].role,label:it.label||base[slot].label,lock:''};
      R.forEach((b,q)=>{b.lock=b.role==='verb'&&lockType(U,b.t)?(hasKey(R)?'open':base[q].lock):'';});
      addSent(R);steps.push({row:R,cues:[it.t,sent(R)],fb:'seq',anim:'diff',after:k?'prev':'base',item:it.t});prevRow=R;});
    cur=prevRow;
  }
  else if(type==='표로 정리'){
    if(!r.grid.length)throw new Error('"블록" 칸이 비어 있습니다. 한 줄에 문장 하나씩 써 주세요.');
    const G=r.grid.map(x=>cp(x));G.forEach((row,ri)=>row.forEach((b,ci)=>{if(!b.role){for(let k=ri-1;k>=0;k--){if(G[k][ci]&&G[k][ci].role){b.role=G[k][ci].role;break;}}}}));
    G.forEach((row,ri)=>needRoles(row,'표 '+(ri+1)+'번째 줄'));
    fin.grid=G.map(pack);steps.push({op:{op:'grid',rows:fin.grid},cues:[],fb:'start'});
  }
  else throw new Error('장면 유형 "'+type+'"을(를) 모릅니다. 목록에서 골라 주세요.');
  fin.row=pack(cur);

  /* 시점 계산: 언어마다 */
  const out={};
  ['ko','en'].forEach(lang=>{
    const line=r.say[lang]||'';const F=lang==='ko'?finderKo(line):finderEn(line,sentences);
    const ev=[];let base=0,baseAt=0,prev=0,last=0,ord=0;const miss=[];
    const put=(when,key,op)=>{ev.push({when,key:key==null?0:key,ord:ord++,op});};
    steps.forEach(s=>{
      if(s.group){
        let found=s.group.map(g=>F.find(g.cues,base));
        const allAt=F.find(s.all,base);
        if(found.some(x=>x===null)&&allAt!==null)found=found.map(()=>allAt);     // 문장이 통째로 읽히면 그때 한꺼번에
        const order=s.group.map((g,k)=>({g,at:found[k],k})).sort((a,b)=>(a.at===null)-(b.at===null)||a.at-b.at||a.k-b.k);
        let row=s.kind==='edit'?cp(s.from):null,done=new Set();
        order.forEach(o=>{
          let R;
          if(s.kind==='add'){done.add(o.g.blk);R=cp(s.final.filter(b=>done.has(b)||!s.group.some(g=>g.blk===b)));}
          else{done.add(o.g.edit);R=[];s.al.ops.forEach(e=>{if(e.k==='keep')R.push(Object.assign({},s.to[e.j]));else if(e.k==='rep')R.push(Object.assign({},done.has(e)?s.to[e.j]:s.from[e.i]));else if(e.k==='ins'){if(done.has(e))R.push(Object.assign({},s.to[e.j]));}else if(e.k==='del'){if(!done.size)R.push(Object.assign({},s.from[e.i]));}});
            R.forEach(b=>{const src=s.from.find(x=>same(x,b)&&x.role===b.role);if(hasKey(R)&&!s.wrong)b.lock=b.role==='verb'&&lockType(U,b.t)?'open':'';else b.lock=src?src.lock:'';});}
          const op={op:'row',row:pack(R),anim:'diff'};
          if(o.at===null){miss.push(o.g.blk.t);put(s.fb,null,op);}else{put('cue',o.at,op);last=Math.max(last,o.at);}
        });
        if(s.kind==='edit'&&!s.group.length)put(s.fb,null,{op:'row',row:pack(s.final),anim:'diff'});
        if(miss.length&&s.needWarn&&lang==='ko')warn('대사에서 "'+miss.join('", "')+'"을(를) 찾지 못했습니다. 대사가 끝난 뒤에 바뀝니다.');
      }else if(s.row){
        const from=s.after==='prev'?Math.max(prev,base):(s.item?baseAt:base);const at=s.cues.length?F.find(s.cues,from):null;const op={op:'row',row:pack(s.row),anim:s.anim||'diff'};if(s.quiet)op.quiet=1;
        if(at===null){ if(s.fb==='seq'){put('end',null,Object.assign(op,{gap:1200}));if(lang==='ko')warn('대사에서 "'+s.item+'"을(를) 찾지 못했습니다. 대사가 끝난 뒤에 바뀝니다.');}else put(s.fb,null,op); }
        else{put('cue',at,op);last=Math.max(last,at);if(s.base){base=F.next(at);baseAt=at;}prev=F.next(at);}
      }else{
        const from=s.after==='last'?last:base;const at=s.cues.length?F.find(s.cues,from):null;
        if(at===null){if(s.fb!=='none')put(s.fb,null,s.op);}
        else if(!(s.onlyLater&&at<=last&&ev.some(e=>e.when==='cue'&&e.key===at))){put('cue',at,s.op);}
      }
    });
    const fz=F.finish();const tl={start:[],cues:{},end:[]};
    ev.filter(e=>e.when==='start').forEach(e=>tl.start.push(e.op));ev.filter(e=>e.when==='end').forEach(e=>tl.end.push(e.op));
    ev.filter(e=>e.when==='cue').sort((a,b)=>a.key-b.key||a.ord-b.ord).forEach(e=>{const n=fz.index(e.key);(tl.cues[n]=tl.cues[n]||[]).push(e.op);});
    out[lang]={tl,text:fz.text};
  });
  return {out,fin,cur};
}


/* ---------- 대사 속 표시( {동작: 내용} · [동작: 내용] )로 씬을 푼다 ---------- */
const POS={'중앙':'center','가운데':'center','우측':'right','오른쪽':'right'};
function parseMarks(line){ /* → {cues:[{act,arg}], end:[{act,arg}], text(표시 뗀 것)} */
  line=String(line==null?'':line);const cues=[],end=[];
  const one=(body,where)=>{const m=body.match(/^\s*([^:：]+?)\s*(?:[:：]\s*([\s\S]*))?$/);if(!m)return null;const act=m[1].trim(),arg=(m[2]||'').trim();
    if(ACTS.indexOf(act)<0)throw new Error('"'+body.trim()+'" — 동작 이름을 모릅니다. 쓸 수 있는 동작: '+ACTS.join(' · '));return {act,arg,where};};
  line.replace(CUE_RE,m=>{cues.push(one(m.slice(1,-1),'동시'));return '';});
  line.replace(END_RE,m=>{end.push(one(m.slice(1,-1),'끝'));return '';});
  return {cues,end,text:stripMarks(line)};
}
function planMarked(U,r,stage,warn){
  let cur=cp(stage.row);let grid=null;let lastSlot=-1;
  const needRoles=(row,what)=>{const bad=row.filter(b=>!b.role);if(bad.length)throw new Error(what+'의 "'+bad.map(b=>b.t).join('", "')+'" 블록에 역할이 없습니다. 처음 나오는 블록은 '+bad[0].t+'(subj)처럼 역할을 써 주세요.');
    const un=row.filter(b=>ROLES.indexOf(b.role)<0);if(un.length)throw new Error(what+'의 역할 "'+un[0].role+'"을(를) 모릅니다. 쓸 수 있는 역할: '+ROLES.join(', '));};
  const relock=row=>{setLocks(U,row,hasKey(row)?'open':'locked');return row;};
  const findIdx=(t,role)=>{const q=nrm(t);let k=cur.findIndex(b=>nrm(b.t)===q||nrm(b.t).replace(/[.?!]$/,'')===q.replace(/[.?!]$/,''));if(k<0&&role)k=cur.findIndex(b=>b.role===role);return k;};
  const rowOp=(row,anim,extra)=>Object.assign({op:'row',row:pack(row),anim:anim||'diff'},extra||{});
  const run=(mk)=>{ /* 표시 하나 → 동작 목록 */
    const {act,arg}=mk;const ops=[];
    if(act==='등장'){if(!arg)throw new Error('등장: 블록 문장을 써 주세요. 예 {등장: I(subj) | am(verb) | busy.(comp)}');const A=inherit(parseRow(arg),cur);needRoles(A,'등장');relock(A);cur=A;ops.push(rowOp(A,'diff'));}
    else if(act==='바뀜'){if(!arg)throw new Error('바뀜: "am → was"처럼 써 주세요.');
      arg.split(/\s*,\s*/).forEach(pair=>{const m=pair.match(/^(.+?)\s*(?:→|->|=>)\s*(.+)$/);if(!m)throw new Error('바뀜: "'+pair+'" — "am → was" 모양이어야 합니다.');
        const from=parseBlock(m[1]),to=parseBlock(m[2]);const k=findIdx(from.t,from.role);if(k<0)throw new Error('바뀜: 무대에 "'+from.t+'" 블록이 없습니다. (지금 무대: '+(sent(cur)||'비어 있음')+')');
        cur=cp(cur);cur[k]={t:to.t,role:to.role||cur[k].role,label:to.label||cur[k].label,lock:''};});
      relock(cur);ops.push(rowOp(cur,'diff'));lastSlot=-1;}
    else if(act==='끼움'){if(!arg)throw new Error('끼움: 블록을 써 주세요. 예 {끼움: last night.(time)}');
      let m=arg.match(/^(.+?)\s+(뒤에|앞에)\s+(.+)$/);let at=cur.length,blocksStr=arg;
      if(m){const anchor=parseBlock(m[1]);const k=findIdx(anchor.t,anchor.role);if(k<0)throw new Error('끼움: 무대에 "'+anchor.t+'" 블록이 없습니다.');at=m[2]==='뒤에'?k+1:k;blocksStr=m[3];}
      const add=parseRow(blocksStr);needRoles(add,'끼움');cur=cp(cur);cur.splice(at,0,...add);relock(cur);ops.push(rowOp(cur,'diff'));}
    else if(act==='교체'){if(!arg)throw new Error('교체: 바꿔 끼울 말을 써 주세요. 예 {교체: busy.}');const it=parseBlock(arg);
      let k=-1;if(it.role){const c=cur.map((b,i)=>b.role===it.role?i:-1).filter(i=>i>=0);k=c.length===1?c[0]:(lastSlot>=0&&cur[lastSlot]&&cur[lastSlot].role===it.role?lastSlot:c[0]);}
      else k=lastSlot>=0?lastSlot:-1;
      if(k<0||!cur[k])throw new Error('교체: 어느 자리를 바꿀지 모르겠습니다. 처음 한 번은 busy.(comp)처럼 역할을 써 주세요.');
      cur=cp(cur);cur[k]={t:it.t,role:it.role||cur[k].role,label:it.label||cur[k].label,lock:''};relock(cur);lastSlot=k;ops.push(rowOp(cur,'diff'));}
    else if(act==='강조'){if(!arg)throw new Error('강조: 반짝일 블록을 써 주세요. 예 {강조: was}');const it=parseBlock(arg);const k=findIdx(it.t,it.role);if(k<0)throw new Error('강조: 무대에 "'+it.t+'" 블록이 없습니다.');lastSlot=k;ops.push({op:'flash',index:k});}
    else if(act==='완성'){if(arg){const A=inherit(parseRow(arg),cur);needRoles(A,'완성');relock(A);if(sent(A)!==sent(cur)){cur=A;ops.push(rowOp(A,'diff'));}}
      if(!cur.length)throw new Error('완성: 무대에 블록이 없습니다.');ops.push({op:'snap'});ops.push({op:'echo',text:sent(cur),ms:2500});}
    else if(act==='지움'){cur=[];grid=null;ops.push(Object.assign(rowOp([],'show'),{quiet:1}));}
    else if(act==='표'){if(!arg)throw new Error('표: 문장을 // 로 나눠 써 주세요. 예 {표: I(subj) | was(verb) // You | were}');
      const G=arg.split(/\s*(?:\/\/|\n)\s*/).map(x=>x.trim()).filter(Boolean).map(parseRow);
      G.forEach((row,ri)=>row.forEach((b,ci)=>{if(!b.role){for(let q=ri-1;q>=0;q--){if(G[q][ci]&&G[q][ci].role){b.role=G[q][ci].role;break;}}}}));G.forEach((row,ri)=>needRoles(row,'표 '+(ri+1)+'번째 줄'));
      grid=G.map(pack);ops.push({op:'grid',rows:grid});}
    else if(act==='무너짐'){if(cur.length<2)throw new Error('무너짐: 무대에 블록이 2개 이상 있어야 합니다.');let W;
      if(!arg){W=cp(cur).reverse();}   // 비우면 순서를 거꾸로
      else{const want=parseRow(arg.replace(/→\s*복구\s*$/,''));if(want.length!==cur.length)throw new Error('무너짐: 무대의 블록 '+cur.length+'개를 모두 섞어서 써 주세요. (지금 무대: '+sent(cur)+')');
        const used=new Set();W=want.map(w=>{const k=cur.findIndex((b,i)=>!used.has(i)&&same(b,w));if(k<0)throw new Error('무너짐: 무대에 "'+w.t+'" 블록이 없습니다. (지금 무대: '+sent(cur)+')');used.add(k);return Object.assign({},cur[k]);});
        if(sent(W)===sent(cur))throw new Error('무너짐: 섞인 순서가 지금 문장과 같습니다.');}
      ops.push(rowOp(W,'diff'));ops.push({op:'wobble'});ops.push({op:'collapse'});ops.push({op:'restore',row:pack(cur)});}
    else if(act==='흔들림'){if(!arg)throw new Error('흔들림: 틀린 문장을 써 주세요. 예 [흔들림: I | enjoy | read(verb) | books.]');const W=inherit(parseRow(arg),cur);needRoles(W,'흔들림');W.forEach(b=>{const s=cur.find(x=>same(x,b));b.lock=s?s.lock:'';});
      ops.push(rowOp(W,'diff'));ops.push({op:'wobble'});ops.push(Object.assign(rowOp(cur,'show'),{quiet:1}));}
    return ops;};
  const ko=parseMarks(r.say.ko),en=parseMarks(r.say.en);
  const tlKo={start:[],cues:{},end:[]};ko.cues.forEach((mk,k)=>{tlKo.cues[k]=run(mk);});ko.end.forEach(mk=>{tlKo.end.push(...run(mk));});
  let tlEn;
  if(en.cues.length===ko.cues.length&&en.end.length===ko.end.length){tlEn={start:[],cues:Object.assign({},tlKo.cues),end:tlKo.end.slice()};
    en.cues.forEach((mk,k)=>{const a=ko.cues[k];if(mk.act!==a.act)warn('영어 대사 '+(k+1)+'번째 표시가 한국어와 다릅니다 ('+a.act+' / '+mk.act+'). 한국어 표시대로 움직입니다.');});}
  else{if(en.cues.length||en.end.length)warn('영어 대사의 표시 개수가 한국어와 다릅니다. 영어에서는 말 시작과 동시에 차례로 움직입니다.');
    tlEn={start:[].concat(...Object.keys(tlKo.cues).map(k=>tlKo.cues[k])),cues:{},end:tlKo.end.slice()};}
  return {out:{ko:{tl:tlKo,text:r.say.ko.replace(END_RE,'')},en:{tl:tlEn,text:(en.cues.length===ko.cues.length?r.say.en:en.text).replace(END_RE,'')}},fin:{row:pack(cur),grid},cur};
}

/* ---------- ② 엑셀 → 앱 데이터 ---------- */
const ke=(ko,en)=>({ko:ko==null?'':String(ko),en:en==null||en===''?(ko==null?'':String(ko)):String(en)});
const str=v=>v==null?'':String(v).trim();
/* sheets: {탭이름: [[행의 칸들]…]} (첫 행은 머리글) */
function convertBook(sheets,fileName){
  const report=[];const units={};
  const say=(level,where,msg)=>report.push({level,file:fileName||'',where,msg});
  const need=['0_Unit','1_WarmUp','2_BlockyTime','3_BlockBuild','4_SpeakStack','5_TalkToBlocky','6_Feedback'];
  const lacking=need.filter(n=>!sheets[n]);if(lacking.length){say('오류','파일','탭이 없습니다: '+lacking.join(', '));return {units,report};}
  const rowsOf=name=>{const a=sheets[name],hd=(a[0]||[]).map(str);return a.slice(1).filter(r=>r&&r.some(v=>v!=null&&v!=='')).map(r=>{const o={};hd.forEach((h,i)=>o[h]=r[i]==null?null:r[i]);return o;});};
  const col=(row,...names)=>{for(const k of Object.keys(row)){if(names.some(n=>k===n||k.indexOf(n)===0))return row[k];}return null;};
  const u0=sheets['0_Unit'],hd=(u0[0]||[]).map(str),meta={};hd.slice(1).forEach(h=>meta[h]={});
  u0.slice(1).forEach(r=>{if(!r||r[0]==null)return;hd.slice(1).forEach((h,i)=>{const v=r[i+1];if(v!=null&&v!=='')meta[h][str(r[0])]=v;});});
  const fb=rowsOf('6_Feedback');
  Object.keys(meta).forEach(c=>{const m=meta[c];if(!m['title.ko'])return;
    const n=+m.unit;const U={id:str(m.id),level:+m.level,book:+m.book,unit:n,title:ke(m['title.ko'],m['title.en']),labels:{},locks:{},known:[]};
    Object.keys(m).forEach(k=>{if(k.indexOf('role_label.')===0)U.labels[k.split('.')[1]]=str(m[k]);else if(k.indexOf('locks.')===0)U.locks[k.split('.')[1]]=str(m[k]).split(',').map(x=>x.trim()).filter(Boolean);else if(k.indexOf('vocab.')===0)str(m[k]).split(',').forEach(x=>U.known.push(x.trim().toLowerCase()));});
    if(!Object.keys(U.labels).length&&U.level===1)U.labels={subj:'주인공',verb:'동작',obj:'대상'};
    const mine=name=>rowsOf(name).filter(r=>+r.unit===n);const W=t=>'U'+n+' · '+t;
    U.warmup=mine('1_WarmUp').map(r=>({en:str(r.en),ko:str(r.ko),blocks:blocksLegacy(r.blocks),say:ke(r['블로키 ko'],r['블로키 en'])}));
    /* Blocky Time */
    const T=[];let stage={row:[]};let first=true;
    mine('2_BlockyTime').forEach(r=>{
      const id=r['씬'],type=str(col(r,'장면 유형','유형')),where=W('Blocky Time 씬 '+id);
      const line=ke(r['대사 ko'],r['대사 en']);
      if(!line.ko){say('오류',where,'대사가 비어 있습니다.');}
      if(type==='확인 문제'||type==='문제'){
        const opts=str(col(r,'보기')).split(/\s+\/\s+/).filter(Boolean).map(blocksLegacy);const ansRaw=col(r,'정답');let ans=1;
        if(ansRaw!=null&&ansRaw!==''){ans=parseInt(ansRaw,10);if(!(ans>=1&&ans<=opts.length)){say('오류',where,'"정답 번호"는 1~'+opts.length+' 사이 숫자여야 합니다.');ans=1;}}
        if(opts.length<2)say('오류',where,'"보기" 칸에 보기를 2개 이상, " / "로 나눠 써 주세요. 정답은 맨 앞에 씁니다(보일 때는 섞임).');
        T.push({id,type:'tap_check',say:line,options:opts,answer:ans-1,wrong:ke(r['오답 피드백 ko'],r['오답 피드백 en'])});return;}
      const posRaw=str(col(r,'블로키 위치'));const pos=posRaw?POS[posRaw]:null;if(posRaw&&!pos)say('주의',where,'블로키 위치 "'+posRaw+'"을(를) 모릅니다. 중앙 또는 우측으로 써 주세요.');
      const marked=!type||type==='장면'||/\{[^}]*\}/.test(line.ko)||END_RE.test(line.ko);END_RE.lastIndex=0;
      const cellA=r['블록']==null?'':String(r['블록']),cellB=str(col(r,'바뀐 뒤'));
      const sc={id,type:'scene',say:{ko:line.ko,en:line.en},motion:'talk',pos:pos||null,tl:{ko:{start:[],cues:{},end:[]},en:{start:[],cues:{},end:[]}},final:{row:pack(stage.row),grid:null}};
      const mo=str(col(r,'블로키 모션'));
      if(mo&&MOTIONS.indexOf(mo)<0)say('주의',where,'블로키 모션 "'+mo+'"을(를) 모릅니다. 자동으로 정합니다. ('+MOTIONS.join(', ')+')');
      sc.motion=mo&&MOTIONS.indexOf(mo)>=0?mo:(first&&(marked||type==='말만 하기'||type==='무대 비우기')?'wave':(AUTO_MOTION[type]||'talk'));first=false;
      try{
        if(marked){const p=planMarked(U,{say:line},stage,msg=>say('주의',where,msg));['ko','en'].forEach(l=>{sc.tl[l]=p.out[l].tl;sc.say[l]=p.out[l].text;});sc.final=p.fin;stage={row:p.cur};
          if(/무너짐|흔들림/.test(line.ko)&&!sc.motion.includes('tilt')&&!mo)sc.motion='tilt→jump';else if(/완성/.test(line.ko)&&!mo)sc.motion='jump';
          T.push(sc);return;}
        if(TYPES.indexOf(type)<0)throw new Error(type?'장면 유형 "'+type+'"을(를) 모릅니다. 목록에서 골라 주세요.':'장면 유형이 비어 있습니다.');
        const rr={type,say:line,A:[],B:[],grid:[]};
        if(type==='표로 정리')rr.grid=cellA.split(/\r?\n|\s*\/\/\s*/).map(x=>x.trim()).filter(Boolean).map(parseRow);
        else{rr.A=parseRow(cellA);rr.B=type==='단어 바꿔 끼우기'?cellB.split(/\s+\/\s+/).filter(Boolean).map(parseBlock):parseRow(cellB);}
        if(type==='말만 하기'&&cellB)say('주의',where,'"말만 하기"에서는 "바뀐 뒤" 칸을 쓰지 않습니다.');
        const p=planScene(U,rr,stage,msg=>say('주의',where,msg));
        ['ko','en'].forEach(l=>{sc.tl[l]=p.out[l].tl;sc.say[l]=p.out[l].text;});sc.final=p.fin;stage={row:p.cur};
      }catch(e){say('오류',where,e.message+' → 이 씬은 블록 없이 말만 나옵니다.');}
      T.push(sc);});
    U.time=T;
    if(!T.length)say('주의',W('Blocky Time'),'씬이 없습니다.');
    /* Block Build */
    U.build=mine('3_BlockBuild').map((r,qi)=>{const bl=[];let hole=null;str(col(r,'블록')).split(/\s*\|\s*/).forEach((x,k)=>{const b=blkLegacy(x);if(b[0]==='___'){hole={index:k,role:b[1]};bl.push(null);}else bl.push(b);});
      const answers=str(col(r,'빈 자리 정답')).split(/\s*\|\s*/).filter(Boolean).map(x=>blkLegacy(x)[0]),options=str(col(r,'보기')).split(/\s+\/\s+/).filter(Boolean).map(blkLegacy);
      const where=W('Block Build '+(qi+1)+'번');if(!hole)say('오류',where,'빈 자리(___)가 없습니다.');if(!answers.some(a=>options.some(o=>o[0]===a)))say('오류',where,'정답이 보기 3개 안에 없습니다.');
      return {ko:str(r.ko),blocks:bl,hole:hole||{index:0,role:'verb'},answers,options};});
    U.speak=mine('4_SpeakStack').map(r=>({ko:str(r.ko),en:str(r.en),alt:col(r,'en (또 다른 정답)')||null,blocks:blocksLegacy(r.blocks)}));
    U.speak.forEach((s,k)=>{if(nrm(s.blocks.map(b=>b[0]).join(' '))!==nrm(s.en))say('주의',W('Speak & Stack '+(k+1)+'번'),'en 문장과 blocks의 글자가 다릅니다.');});
    U.talk=mine('5_TalkToBlocky').map(r=>({say:ke(r['블로키 ko'],r['블로키 en']),preset:blocksLegacy(col(r,'미리 놓인 블록')),pattern:str(col(r,'허용 패턴')),hint:ke(r['힌트 ko'],r['힌트 en'])}));
    const F={};fb.forEach(r=>{if(str(r.unit)==='공통')F[str(r['단계'])+'|'+str(r['상황'])]=ke(r.ko,r.en);});fb.forEach(r=>{if(+r.unit===n)F[str(r['단계'])+'|'+str(r['상황'])]=ke(r.ko,r.en);});
    if(!U.known.length){const seen=new Set();[].concat(U.warmup.map(x=>x.blocks),U.speak.map(x=>x.blocks)).forEach(bls=>bls.forEach(b=>{if(b&&b[1]!=='subj'){const w=String(b[0]).replace(/[.?!,]+$/,'').toLowerCase();if(w&&!seen.has(w)){seen.add(w);U.known.push(w);}}}));}   // vocab.known_words가 없으면 이 과의 문장에서 모은다
    U.fb=F;units[U.id]=U;});
  if(!Object.keys(units).length)say('주의','0_Unit','내용이 입력된 유닛이 없습니다. (title.ko가 있는 유닛만 읽습니다.)');
  return {units,report};
}
/* SheetJS 워크북 → sheets */
function sheetsOf(XLSX,wb){const o={};wb.SheetNames.forEach(n=>{o[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:null,raw:true,blankrows:true});});return o;}
function convertTerms(sheets){const a=sheets['용어'];if(!a)return [];const hd=a[0].map(str);return a.slice(1).filter(r=>r&&r.some(v=>v!=null)).map(r=>{const o={};hd.forEach((h,i)=>o[h]=r[i]);return o;}).filter(r=>r['퀴즈 사용 (O/X)']==='O').map(r=>{const pair=r['짝 용어'];return {level:parseInt(String(r['레벨']).charAt(0),10),book:r['처음 등장 권'],term:r['용어'],pair:(pair==null||pair==='—'||pair==='-')?null:pair,desc:r['블로키 한 줄 설명 (음성)'],ex:[r['예문 1 (강조 부분 ** **)'],r['예문 2 (강조 부분 ** **)']].filter(Boolean)};});}

const api={ROLES,TYPES,ACTS,MOTIONS,autoBold,segs,stripMarks,parseMarks,isEn,nrm,convertBook,convertTerms,sheetsOf,parseRow,align};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BBLib=api;
})(typeof window!=='undefined'?window:globalThis);
