
const D=DATA,W=320,H=200,TPS=70,WX=1,WY=1,AIRX=2,AI_RANGE=50,AI_SPD=.88,DASH_GAP=14;/* 적 AI(ena-1): 사거리 50(ai_table), 속도 0.88px/틱(영상·speed_idx 2) *//* 대쉬: 같은 방향키 2번, 간격 14틱 이내 (영상 관측: 12~14 성공, 15 이상 실패) */
let lastDash={d:0,t:-99};/* 걷기 속도는 임시값(영상으로 보정 예정) */
const cv=document.getElementById('c'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
const K={},P={};let dbg=1,zb=1;/* zb: 판정박스에 점프 높이를 반영할지(J 키로 전환) — 원작이 어느 쪽인지 아직 미확인 */
addEventListener('keydown',e=>{initAudio();const k=e.key.toLowerCase();if(k=='m')mute^=1;if(k>='1'&&k<='7')spawn(NAMES[k-1]);if(k=='n')auto^=1;if(k=='g')stageStart();if(k=='l'){LVL=(LVL+1)%5;p.lv=LVL;log.unshift('테크니컬 레벨 '+LVL)}if(k.startsWith('arrow'))e.preventDefault();if(!K[k])P[k]=1;K[k]=1;if(k=='h')dbg^=1;if(k=='j')zb^=1;if(k=='r')reset()});
addEventListener('keyup',e=>K[e.key.toLowerCase()]=0);
const im=s=>{const i=new Image();i.src=s;return i},pad=i=>String(i).padStart(3,'0');
const IM={gun:D.gun.sp.map((_,i)=>im('assets/gun/'+pad(i)+'.webp')),mark:D.mark.sp.map((_,i)=>im('assets/mark/'+pad(i)+'.webp')),bg:im('assets/stage1_seg0.webp')};
const SET={mark:{A:D.mark.acts,S:D.mark.sp,I:IM.mark},gun:{A:D.gun.acts,S:D.gun.sp,I:IM.gun},};
const SK={'ena-1':.9,'ena-2':.85,'enb-1':.85,'enb-2':.85,'enc-1':.6,'enc-2':.6,'end-1':.8};/* 데이터 사거리 대비 실제 멈추는 거리 비율(영상 측정, 표본 적음) */
const EN=D.en,NAMES=['ena-1','ena-2','enb-1','enb-2','enc-1','enc-2','end-1'],SPD=[0.5,0.75,0.88,1,1.25,1.5,1.75,2,2.5,3,4];
for(const n of NAMES){IM[n]=EN[n].sp.map((_,i)=>im('assets/en/'+n+'/'+pad(i)+'.webp'));SET[n]={A:EN[n].acts,S:EN[n].sp,I:IM[n]}}
let p,E=[],tgt=null,cam,log=[],stopT=0,FX=[],auto=0,EID=0;
let LVL=4;/* 테크니컬 레벨(L 키로 변경, 기본 4) */
/* 효과음: 원작 VOC(리마스터 original/sounds) + 볼륨 보정표(sfx_gain). 첫 키 입력 때 켜짐, M 키로 음소거 */
let AC=null,mute=0;const BUF={};
function initAudio(){if(AC||!window.SND)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();for(const id in SND){const bin=atob(SND[id]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);AC.decodeAudioData(u.buffer,b=>{BUF[id]=b},()=>{})}}catch(x){AC=null}}
function snd(id){if(mute||!AC||!BUF[id])return;if(AC.state=='suspended')AC.resume();const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[id];g.gain.value=Math.min(2,Math.pow(10,((GAIN[id]||0))/20))*.7;s.connect(g);g.connect(AC.destination);s.start()}
function mk(set,x,y,f,act){return{set,x,y,f,act,t:0,z:0,hit:{},buf:'',hp:35,flash:0,ko:0,ai:{st:'walk',wait:0}}}
const CUM={};function zOf(o){const a=SET[o.set].A[o.act];if(!a.dy||a.dy.every(v=>!v))return 0;const k=o.set+o.act;if(!CUM[k]){let c=0;CUM[k]=a.dy.map(v=>c+=v)}return CUM[k][Math.min(o.t,a.dy.length-1)]}
function pickRow(R){return R.rows[Math.floor(Math.random()*R.rows.length)]}
function mkE(name,x,y){const R=EN[name].rec,o=mk(name,x,y,-1,2);o.hp=R.hp;o.mh=R.hp;o.gt=R.guts;o.id=++EID;o.P=R;o.name=name;o.ai={st:'walk',wait:0,row:pickRow(R)};return o}
function spawn(name){const side=Math.random()<.5?-1:1;E.push(mkE(name,cam+(side>0?W+25:-25),145+Math.random()*45))}
/* 스테이지 모드(G 키): 영상(night_000)에서 관찰한 스테이지 1 시작 순서 — ena-1 4명을 한 명씩 → 카메라 해제 → 카메라 x≥134에서 enb-1 2명(좌·우).
   발동 조건 세부(데이터 x 의 의미)는 미확인이라 근사임 */
let stg=0,stgW=0,stgQ=[],stgT=0,camMax=1600-W;
function spawnAt(name,side){E.push(mkE(name,cam+(side?W+25:-25),150+Math.random()*45))}
function stageStart(){reset();E=[];stg=1;stgW=0;stgQ=['ena-1','ena-1','ena-1','ena-1'];stgT=30;camMax=0;log.unshift('스테이지 모드 시작(G)')}
function stageStep(){if(!stg)return;
 if(stgW==0){if(stgQ.length&&E.length==0&&--stgT<=0){spawnAt(stgQ.shift(),1);stgT=40}
  if(!stgQ.length&&E.length==0){stgW=1;camMax=1600-W;log.unshift('카메라 해제 → 오른쪽으로 이동')}}
 else if(stgW==1&&cam>=134){spawnAt('enb-1',0);spawnAt('enb-1',1);stgW=2;log.unshift('enb-1 2명 등장(좌·우)')}}
function reset(){stg=0;camMax=1600-W;p=mk('gun',160,165,1,1);p.lv=LVL;p.hp=100;p.dead=0;E=[mkE('ena-1',330,168)];tgt=null;cam=0;log=[];FX=[]}
reset();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function setAct(o,i){o.act=i;o.t=0;o.hit={};o.buf='';o.ov=null;o.qm=null}
function fid(o){if(o.ov&&o.t<57){const b=SET[o.set].A[o.ov.act];return b.frames[Math.min(o.ov.t,b.frames.length-1)]}
 const a=SET[o.set].A[o.act];return a.frames[Math.min(o.t,a.frames.length-1)]}
function box(o,key){const s=SET[o.set].S[fid(o)];if(!s||!s[key])return null;const[x1,y1,x2,y2]=s[key];const z=zb?(o.z||0):0;return o.f>0?[o.x+x1,o.y+y1+z,o.x+x2,o.y+y2+z]:[o.x-x2,o.y+y1+z,o.x-x1,o.y+y2+z]}
const ov=(a,b)=>a&&b&&a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
/* ===== 레벨별 기술 엔진: keys/gun*.json 의 입력 순서·허용 간격(gaps)으로 매칭. 새 기술은 데이터 기반이며 영상으로는 미확인 ===== */
const KF=.78;/* gaps(틱)를 영상 관측(대쉬 14틱 vs 표 18)에 맞춰 0.78배 */
const IMPLEMENTED=new Set([51,52,53,54,61,62,63,64,3,71,72,81]),EXCL=new Set([47,44,48,68,101]);/* 47·167·44·48·68: 리마스터 추가로 보이는 입력, 101=잡기는 다음 단계 */
const EXTRA=(()=>{const seen={},out=[];for(const lv of [4,3,2,1]){for(const k of D.keys[lv]){if(IMPLEMENTED.has(k.move_id)||EXCL.has(k.move_id)||seen[k.move_id])continue;seen[k.move_id]=1;out.push({id:k.move_id,inputs:k.inputs,gaps:k.gaps,req:k.req_level,keep:k.keep_history,name:D.mname[k.move_id]||('기술 '+k.move_id)})}}
 out.sort((a,b)=>b.inputs.length-a.inputs.length||b.req-a.req);return out})();
const TECH=new Set(EXTRA.map(m=>m.id));
const CATCH=new Set([103,104,111,112,113,114,115,181]);
const SPEC=a=>a==72||a==81||a==163||TECH.has(a)||CATCH.has(a);/* 대쉬Z=72, 대쉬X=81, 러쉬Z/X=163 (영상으로 확인) */
const GAP={z:[30,30,45],x:[30,27,50]};let ch={type:'',n:0,t:-99};/* 연타: 앞 입력에서 gaps(틱) 이내면 다음 단계 (keys/gun.json) */
function startCh(k){let n=1;if(ch.type==k&&ch.n<4&&TK-ch.t<=GAP[k][ch.n-1])n=ch.n+1;setAct(p,(k=='z'?50:60)+n);ch={type:k,n,t:TK}}
const isAtk=a=>(a>=51&&a<=54)||(a>=61&&a<=64)||SPEC(a);
let TK=0;const dh=[],lastT={1:-99,'-1':-99};
function hurtE(e,h,hn,ht){tgt=e;e.flash=8;e.f=p.x<e.x?-1:1;
 if(e.hp>0)e.hp-=h.damage;else e.gt-=h.damage;const dead=e.hp<=0&&e.gt<=0,kd=h.hit_type>=11||dead;
 if(kd||e.P.guts==0){setAct(e,kd?(h.knock>=70?22:21):12);e.ai.st='walk';e.ai.row=pickRow(e.P)}/* 근성(guts)이 있는 적은 약타에 반응 없음(추정) */
 snd(h.hit_snd);FX.push({set:'mark',x:p.x+p.f*h.spark_dx,y:e.y,z:-h.spark_h,f:p.f,act:h.spark_act,t:0});
 log.unshift(hn+' t'+ht+' 피해 '+h.damage+' → '+e.name+' HP '+Math.max(0,e.hp)+(e.P.guts?'(근성 '+Math.max(0,e.gt)+')':''));log.length=Math.min(log.length,5);if(dead)e.ko=140}
let hist=[],pj=0,lastExec=null;
function ev(tok){hist.push({tok,t:TK,f:p.f});if(hist.length>12)hist.shift()}
function tokOK(e,f0,want){let t=e.tok;if(t=='R'||t=='L'){const d=t=='R'?1:-1;return want==(d==e.f?'FWD':'BACK')||want==(d==f0?'FWD':'BACK')}if(t=='U')return want=='UP';if(t=='D')return want=='DOWN';return t==want}
function normTok(e,f0){let t=e.tok;if(t=='R'||t=='L')t=((t=='R'?1:-1)==f0)?'FWD':'BACK';else if(t=='U')t='UP';else if(t=='D')t='DOWN';return t}
function findMove(){for(const m of EXTRA){if(m.req>p.lv)continue;const n=m.inputs.length;if(hist.length<n)continue;const seg=hist.slice(-n),f0=seg[0].f;let ok=true;
  for(let i=0;i<n&&ok;i++){if(!tokOK(seg[i],f0,m.inputs[i]))ok=false;else if(i>0&&seg[i].t-seg[i-1].t>Math.round(m.gaps[i-1]*KF))ok=false}
  if(ok)return{m,f0}}return null}
D.gun.acts[1000]={index:1000,nticks:1,frames:[190],dx:[0],dy:[0],hits:[],chain_tick:0,airborne:0};/* 잡은 상태 자세(그림 190: 잡기 기술들의 시작·끝 자세) */
/* ===== 잡기(Z+X)와 잡은 상태의 기술: keys/catch*.json. 잡힌 적의 자세·위치·반응은 데이터에 없어 추정 ===== */
function findCatch(){const L=D.ckeys[p.lv].slice().sort((a,b)=>b.inputs.length-a.inputs.length);
 for(const m of L){if(m.req_level>p.lv||(m.move_id==115&&p.lv<3))continue;const n=m.inputs.length;if(hist.length<n)continue;const seg=hist.slice(-n),f0=seg[0].f;let ok=true;
  for(let i=0;i<n&&ok;i++){if(!tokOK(seg[i],f0,m.inputs[i]))ok=false;else if(i>0&&seg[i].t-seg[i-1].t>Math.round(m.gaps[i-1]*KF))ok=false}
  if(ok)return{catch:1,m:{id:m.move_id,keep:m.keep_history,name:D.mname[m.move_id]||('잡기 기술 '+m.move_id),req:m.req_level},f0}}return null}
function execCatch(r){const m=r.m;p.f=r.f0;setAct(p,m.id);if(!m.keep)hist=[];log.unshift('◎ '+m.name+' (잡기, LV'+m.req+')');log.length=Math.min(log.length,5)}
function execQ(r){r.catch?execCatch(r):execMove(r)}
function releaseCatch(){const c=p.cp;if(c){c.held=false;c.ai.st='walk';c.ai.close=0;if(c.ko==0&&!(c.act>=21&&c.act<=32))setAct(c,2);p.cp=null}}
function tryGrab(){if(p.lv<1||p.z<-8)return false;let best=null,bd=99;
 for(const e of E){if(e.ko>0||e.held||(e.act>=21&&e.act<=32))continue;const dx=(e.x-p.x)*p.f,dy=Math.abs(e.y-p.y);if(dx>=-6&&dx<=40&&dy<=10&&Math.abs(e.z||0)<8&&dx<bd){best=e;bd=dx}}
 if(!best)return false;best.held=true;best.ai.st='walk';setAct(best,12);best.t=10;p.cp=best;setAct(p,101);p.hold=90;hist=[];log.unshift('◎ 잡기');log.length=Math.min(log.length,5);return true}
function heldHit(e,h,hn,ht){tgt=e;e.flash=8;if(e.hp>0)e.hp-=h.damage;else e.gt-=h.damage;const dead=e.hp<=0&&e.gt<=0,kd=([11,16,19].includes(h.hit_type)||dead);/* hit_type 20(넥드롭 1타)은 들어 올림: 놓지 않음 */
 snd(h.hit_snd);if(h.spark_h||h.spark_dx||h.spark_act)FX.push({set:'mark',x:p.x+p.f*h.spark_dx,y:e.y,z:-h.spark_h+(e.z||0),f:p.f,act:h.spark_act,t:0});
 log.unshift(hn+' t'+ht+' 피해 '+h.damage+' → '+e.name+' HP '+Math.max(0,e.hp));log.length=Math.min(log.length,5);
 if(kd){e.held=false;if(p.cp===e)p.cp=null;e.ai.st='walk';if(h.hit_type==19){e.x=p.x+p.f*10;e.f=p.f}else e.f=-p.f;setAct(e,h.knock>=70?22:21);if(dead)e.ko=140}}
function execMove(r){const m=r.m;p.f=r.f0;setAct(p,m.id);lastExec={t:TK,hb:hist.slice()};if(!m.keep)hist=[];log.unshift('◎ '+m.name+' (LV'+m.req+')');log.length=Math.min(log.length,5)}
function tickP(){
 if(p.hp<=0){if(++p.dead>150)reset();return}
 TK++;if(p.ov)p.ov.t++;
 if(P.arrowright){dh.push({d:1,t:TK});lastT[1]=TK}if(P.arrowleft){dh.push({d:-1,t:TK});lastT['-1']=TK}if(dh.length>4)dh.shift();
 const a=D.gun.acts[p.act];
 {/* 입력 이벤트 기록 → 기술 매칭 */
  if(P.arrowright)ev('R');if(P.arrowleft)ev('L');if(P.arrowup)ev('U');if(P.arrowdown)ev('D');
  const busy=p.act==131||p.act==11||p.act==12||(p.act>=21&&p.act<=23);
  const catching=p.cp&&(p.act==1000||p.act==101||CATCH.has(p.act));
  for(const k of [P.z&&'P',P.x&&'K',P.c&&'J']){if(!k)continue;
   const last=hist[hist.length-1];
   if(last&&/^[PKJ]$/.test(last.tok)&&last.tok!=k&&TK-last.t<=2){const pr={JK:'J+K',KJ:'J+K',JP:'J+P',PJ:'J+P',KP:'P+K',PK:'P+K'}[last.tok+k];hist.pop();ev(pr);pj=0}
   else if(k=='J'&&lastExec&&TK-lastExec.t<=2&&lastExec.hb.length&&/^[PK]$/.test(lastExec.hb[lastExec.hb.length-1].tok)){hist=lastExec.hb.slice();const lt=hist.pop();ev({KJ:'J+K',PJ:'J+P'}[lt.tok+'J']);hist[hist.length-1].t=lt.t;pj=0;lastExec=null}
   else ev(k);
   const lt=hist[hist.length-1];if(lt&&lt.tok=='P+K'&&lt.t==TK&&!catching&&!busy&&!p.cp&&tryGrab()){P.z=P.x=P.c=0;continue}
   const r=catching?findCatch():(busy?null:findMove());
   if(r){P.z=P.x=P.c=0;pj=0;if(isAtk(p.act)&&p.t<a.chain_tick&&p.act!=71)p.qm=r;else{execQ(r);continue}}}
  if(P.c&&!busy&&p.act<=2){pj=TK;P.c=0}/* 점프는 2틱 지연: 점프 키와 공격 키를 동시에 누르는 기술(J+K 등)을 구분 */
  if(pj&&TK-pj>=2){pj=0;if(p.act<=2&&!busy)setAct(p,131)}
 }
 if(p.act==131){const ax=(K.arrowright?1:0)-(K.arrowleft?1:0);p.x+=ax*AIRX;/* 공중 이동: 영상에서 약 2px/틱(잠정) */
  /* 점프 중: Z=액션136, X=액션137 (영상으로 확인). 높이는 131의 dy 가 계속 담당 */
  if((P.z||P.x)&&!p.ov&&p.t>=3&&p.t<50)p.ov={act:P.z?136:137,t:0,hit:{}}}

 else if(p.cp&&(p.act==1000||p.act==101)){/* 잡은 상태: 적을 앞에 붙잡고 입력 대기(약 90틱 뒤 놓음, 추정) */
  if(p.act==1000&&--p.hold<=0){releaseCatch();setAct(p,1)}}
 else if(p.act==71){/* 대쉬(액션 71, 이동합 62px): 같은 방향 세 번째 입력이 25틱 안에 오면 러쉬 */
  if(P.z&&p.lv>=2)setAct(p,72);else if(P.x&&p.lv>=2)setAct(p,81);
   else if((P.arrowright||P.arrowleft)&&(P.arrowright?1:-1)==lastDash.d&&TK-lastDash.t<=25){p.f=lastDash.d;setAct(p,3)}}
 else if(p.act==3){/* 러쉬(액션 3): Z/X 는 러쉬 공격(163) */
   if(P.z||P.x)setAct(p,163)}
 else if(p.act==11||p.act==12||(p.act>=21&&p.act<=23)){/* 피격(적 공격): 입력 무시. 약타=11(26틱), 강타=12(44틱) — 영상 미확인 */}
 else if(!isAtk(p.act)){
  const mx=(K.arrowright?1:0)-(K.arrowleft?1:0),my=(K.arrowdown?1:0)-(K.arrowup?1:0);
  if(mx)p.f=mx;p.x+=mx*WX;p.y=clamp(p.y+my*WY,139,195);
  const w=(mx||my)?2:1;if(p.act!=w)setAct(p,w);
  const d2=dh.length>=2?dh.slice(-2):null;
  if(p.lv>=1&&(P.arrowright||P.arrowleft)&&d2&&d2[0].d==d2[1].d&&d2[1].t==TK&&d2[1].t-d2[0].t<=DASH_GAP){p.f=d2[1].d;setAct(p,71);lastDash={d:d2[1].d,t:TK}}
  else if(P.z)startCh('z');else if(P.x)startCh('x');/* 패스트 킥(→+X)은 원작에 없어 제외 */
 }else{
  if(p.act==165&&!K.z&&p.t>=4){setAct(p,55);p.t=21}/* 피스톤 스트레이트(165)는 모으는 동작: Z 를 떼면 55의 타격 부분으로(추정) */
  else if(p.qm&&p.t>=a.chain_tick){execQ(p.qm)}else{
   if(P.z){p.buf='z';ch.t=TK}if(P.x){p.buf='x';ch.t=TK}
   if(!SPEC(p.act)&&p.t>=a.chain_tick&&p.buf){const z=p.buf=='z',cz=p.act<60,nx=(z==cz&&p.act%10<4)?p.act+1:(z?51:61);setAct(p,nx);ch={type:nx<60?'z':'x',n:nx%10,t:TK}}}
 }
 const a2=D.gun.acts[p.act];
 if(++p.t>=a2.nticks){if(p.act==101&&p.cp){setAct(p,1000);p.hold=90}else if(CATCH.has(p.act)){if(p.cp&&p.cp.held&&p.act==112){setAct(p,1000);p.hold=90}else{releaseCatch();setAct(p,1)}}else if(p.act==3&&((p.f>0&&K.arrowright)||(p.f<0&&K.arrowleft))){setAct(p,3)}else if(isAtk(p.act)||p.act==131||p.act==71||p.act==3||p.act==11||p.act==12||(p.act>=21&&p.act<=23)){setAct(p,1)}else p.t=0}
 p.z=zOf(p);
 {const a3=D.gun.acts[p.act];p.x+=(a3.dx[p.t]||0)*p.f}/* 동작 데이터의 틱별 이동량(dx): 영상으로 확인(킥 4타 +33px) */
 if(p.cp){const c=p.cp;if(c.rm||c.ko>0||!c.held)p.cp=null;else{c.x=p.x+p.f*26;c.y=p.y;c.z=p.z;c.f=-p.f}}
 if(p.ov&&(p.t>=57||p.ov.t>=D.gun.acts[p.ov.act].nticks))p.ov=null;
 // 판정(현재 틱)
 const HA=p.ov?D.gun.acts[p.ov.act]:((isAtk(p.act)||p.act==71)?D.gun.acts[p.act]:null),ht=p.ov?p.ov.t:p.t,hs=p.ov?p.ov.hit:p.hit,hn=p.ov?('air'+p.ov.act):('act'+p.act);
 if(HA)E.forEach(e=>{if(e.held){HA.hits.forEach((h,k)=>{const hk=k+':'+e.id;if(h.damage>0&&!hs[hk]&&h.win[0]<=ht&&ht<=h.win[1]){hs[hk]=1;heldHit(e,h,hn,ht)}});return}
   if(e.ko>0||(e.act>=21&&e.act<=32))return;HA.hits.forEach((h,k)=>{const hk=k+':'+e.id;
   if(h.damage>0&&!hs[hk]&&h.win[0]<=ht&&ht<=h.win[1]&&Math.abs(p.y-e.y)<=h.depth&&ov(box(p,'atk'),box(e,'hurt'))){hs[hk]=1;hurtE(e,h,hn,ht)}})});
 // 카메라(주인공 화면 x 가 190/130 을 넘으면 틱당 1px)
 const sx=p.x-cam;if(sx>190)cam++;else if(sx<130)cam--;cam=clamp(cam,0,camMax);
}
function tickE(){stageStep();E.forEach(tickOne);E=E.filter(e=>!e.rm);if(auto&&TK%260==1&&E.length<3)spawn(NAMES[Math.floor(Math.random()*5)]);
 FX.forEach(f=>f.t++);FX=FX.filter(f=>f.t<D.mark.acts[f.act].nticks)}
function tickOne(e){
 if(e.flash>0)e.flash--;
 if(e.held){e.act=12;e.t=10;return}
 if(e.ko>0&&--e.ko==0){e.rm=1;return}
 const kd=e.act>=21&&e.act<=32,react=e.act==12||kd,A=e.ai,R=e.P,rng=A.close?A.row[0]*.5:A.row[0]*SK[e.name],aact=A.row[1];/* AI 4(ena-2, enb-1): 사거리 안에서 길게 대기한 뒤 한 번 더 가까이(사거리의 절반) 다가와 짧게 대기하고 공격 — 영상 3~4건 기반 가설 */
 if(!react&&e.ko==0&&p.hp>0){const dx=p.x-e.x,dy=p.y-e.y,adx=Math.abs(dx),ady=Math.abs(dy),sp=SPD[R.spd];e.f=dx<0?-1:1;
  if(A.st=='atk'){/* 공격 중 */}
  else if(A.st=='walk'){if(adx>rng)e.x+=Math.sign(dx)*sp;if(ady>3)e.y=clamp(e.y+Math.sign(dy)*sp,139,195);
   if(adx<=rng&&ady<=4){A.st='wait';A.wait=A.quick?24:(A.close?45+Math.floor(Math.random()*15):50+Math.floor(Math.random()*80));A.quick=0;setAct(e,1)}else if(e.act!=2)setAct(e,2)}
  else if(A.st=='wait'){if(adx>rng+14||ady>8){A.st='walk';setAct(e,2)}else if(--A.wait<=0){if(R.ai==4&&!A.close){A.close=1;A.st='walk';setAct(e,2)}else{A.st='atk';A.close=0;setAct(e,aact)}}}
 }
 const a=SET[e.set].A[e.act];
 if(++e.t>=a.nticks){if(react){if(e.ko>0)e.t=a.nticks-1;else{A.st='walk';A.row=pickRow(R);setAct(e,2)}}else if(A.st=='atk'){A.st='walk';A.close=0;A.quick=(p.act==11||p.act==12||(p.act>=21&&p.act<=23))?1:0;A.row=pickRow(R);setAct(e,2)}else e.t=0}
 e.x+=(SET[e.set].A[e.act].dx[e.t]||0)*e.f;e.z=zOf(e);
 if(A.st=='atk'&&e.act==aact&&e.ko==0&&p.hp>0&&!(p.act>=21&&p.act<=23))SET[e.set].A[e.act].hits.forEach((h,k)=>{
  if(h.damage>0&&!e.hit[k]&&h.win[0]<=e.t&&e.t<=h.win[1]&&Math.abs(e.y-p.y)<=h.depth&&p.z>-8&&ov(box(e,'atk'),box(p,'hurt'))){
   e.hit[k]=1;p.hp-=h.damage;p.f=e.x>p.x?1:-1;p.ov=null;releaseCatch();setAct(p,h.hit_type>=11?(h.hit_type==12?22:21):(h.hit_type>=2?12:11));
   log.unshift(e.name+' act'+e.act+' t'+e.t+' 피해 '+h.damage+' → 내 HP '+Math.max(0,p.hp));log.length=Math.min(log.length,5);
   FX.push({set:'mark',x:e.x+e.f*h.spark_dx,y:p.y,z:-h.spark_h,f:e.f,act:h.spark_act,t:0});snd(h.hit_snd)}});
}
function drawO(o){
 const S=SET[o.set],f=fid(o),s=S.S[f],i=S.I[f];if(!s||!i.complete||!i.naturalWidth)return;
 if(o.ko>0&&((o.ko>>2)&1))return;
 if(o.z<0){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(Math.round(o.x-cam),Math.round(o.y),14,4,0,0,7);g.fill()}
 g.save();g.translate(Math.round(o.x-cam),Math.round(o.y+(o.z||0)));if(o.f<0)g.scale(-1,1);
 if(o.flash>0)g.globalAlpha=.55;g.drawImage(i,-s.hot[0],-s.hot[1]);g.restore();
}
function drawFX(o){const S=SET.mark,a=S.A[o.act],f=a.frames[Math.min(o.t,a.frames.length-1)],s=S.S[f],i=S.I[f];if(!s||!i.complete||!i.naturalWidth)return;g.save();g.translate(Math.round(o.x-cam),Math.round(o.y+o.z));if(o.f<0)g.scale(-1,1);g.drawImage(i,-s.hot[0],-s.hot[1]);g.restore()}
function rect(b,c){if(!b)return;g.strokeStyle=c;g.strokeRect(Math.round(b[0]-cam)+.5,b[1]+.5,b[2]-b[0],b[3]-b[1])}
function draw(){
 g.fillStyle='#000';g.fillRect(0,0,W,H);if(IM.bg.complete)g.drawImage(IM.bg,-Math.round(cam),0);
 [p].concat(E).sort((a,b)=>a.y-b.y).forEach(drawO);FX.forEach(drawFX);
 if(dbg){[p].concat(E).forEach(o=>{rect(box(o,'hurt'),'#3f3');rect(box(o,'atk'),'#f33')})}
 g.font='8px monospace';g.fillStyle='#fff';g.fillText('LV'+p.lv+' act '+p.act+(p.ov?'+'+p.ov.act:'')+' tick '+p.t+' sprite '+fid(p)+' z '+p.z+(zb?'':'(판정에 반영 안 함)')+'  x '+Math.round(p.x)+' y '+Math.round(p.y)+' cam '+cam,4,9);
 if(tgt&&(tgt.hp>0||tgt.gt>0)&&!tgt.rm){g.fillStyle='#f66';g.fillRect(4,13,Math.max(0,tgt.hp)/tgt.mh*70,3);g.fillStyle='#fc8';g.fillText(tgt.name,78,16)}g.fillStyle='#4af';g.fillRect(4,19,Math.max(0,p.hp)*1.2,3);if(p.hp<=0){g.fillStyle='#fff';g.fillText('GAME OVER (잠시 후 다시 시작)',90,100)}g.fillStyle='#fff';log.forEach((l,i)=>g.fillText(l,4,H-4-i*9));
}
let last=performance.now(),acc=0;
function loop(t){acc=Math.min(200,acc+t-last);last=t;
 while(acc>=1000/TPS){tickP();tickE();for(const k in P)P[k]=0;acc-=1000/TPS}
 draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
