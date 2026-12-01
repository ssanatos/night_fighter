
const D=DATA,W=320,H=200,TPS=70,WX=1,WY=1,AIRX=2,DASH_GAP=14;/* 대쉬: 같은 방향키 2번, 간격 14틱 이내 (영상 관측: 12~14 성공, 15 이상 실패) */
let lastDash={d:0,t:-99};/* 걷기 속도는 임시값(영상으로 보정 예정) */
const cv=document.getElementById('c'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
const K={},P={};let dbg=1,zb=1;/* zb: 판정박스에 점프 높이를 반영할지(J 키로 전환) — 원작이 어느 쪽인지 아직 미확인 */
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k.startsWith('arrow'))e.preventDefault();if(!K[k])P[k]=1;K[k]=1;if(k=='h')dbg^=1;if(k=='j')zb^=1;if(k=='r')reset()});
addEventListener('keyup',e=>K[e.key.toLowerCase()]=0);
const im=s=>{const i=new Image();i.src=s;return i},pad=i=>String(i).padStart(3,'0');
const IM={gun:D.gun.sp.map((_,i)=>im('assets/gun/'+pad(i)+'.webp')),ena:D.ena.sp.map((_,i)=>im('assets/ena/'+pad(i)+'.webp')),bg:im('assets/stage1_seg0.webp')};
const SET={gun:{A:D.gun.acts,S:D.gun.sp,I:IM.gun},ena:{A:D.ena.acts,S:D.ena.sp,I:IM.ena}};
let p,e,cam,log=[],stopT=0;
function mk(set,x,y,f,act){return{set,x,y,f,act,t:0,z:0,hit:{},buf:'',hp:35,flash:0,ko:0}}
const CUM={};function zOf(o){const a=SET[o.set].A[o.act];if(!a.dy||a.dy.every(v=>!v))return 0;const k=o.set+o.act;if(!CUM[k]){let c=0;CUM[k]=a.dy.map(v=>c+=v)}return CUM[k][Math.min(o.t,a.dy.length-1)]}
function reset(){p=mk('gun',160,165,1,1);e=mk('ena',330,168,-1,2);cam=0;log=[]}
reset();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function setAct(o,i){o.act=i;o.t=0;o.hit={};o.buf='';o.ov=null}
function fid(o){if(o.ov&&o.t<57){const b=SET[o.set].A[o.ov.act];return b.frames[Math.min(o.ov.t,b.frames.length-1)]}
 const a=SET[o.set].A[o.act];return a.frames[Math.min(o.t,a.frames.length-1)]}
function box(o,key){const s=SET[o.set].S[fid(o)];if(!s||!s[key])return null;const[x1,y1,x2,y2]=s[key];const z=zb?(o.z||0):0;return o.f>0?[o.x+x1,o.y+y1+z,o.x+x2,o.y+y2+z]:[o.x-x2,o.y+y1+z,o.x-x1,o.y+y2+z]}
const ov=(a,b)=>a&&b&&a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
const SPEC=a=>a==72||a==81||a==163;/* 대쉬Z=72, 대쉬X=81, 러쉬Z/X=163 (영상으로 확인) */
const GAP={z:[30,30,45],x:[30,27,50]};let ch={type:'',n:0,t:-99};/* 연타: 앞 입력에서 gaps(틱) 이내면 다음 단계 (keys/gun.json) */
function startCh(k){let n=1;if(ch.type==k&&ch.n<4&&TK-ch.t<=GAP[k][ch.n-1])n=ch.n+1;setAct(p,(k=='z'?50:60)+n);ch={type:k,n,t:TK}}
const isAtk=a=>(a>=51&&a<=54)||(a>=61&&a<=64)||SPEC(a);
let TK=0;const dh=[],lastT={1:-99,'-1':-99};
function tickP(){
 TK++;if(p.ov)p.ov.t++;
 if(P.arrowright){dh.push({d:1,t:TK});lastT[1]=TK}if(P.arrowleft){dh.push({d:-1,t:TK});lastT['-1']=TK}if(dh.length>4)dh.shift();
 const a=D.gun.acts[p.act];
 if(p.act==131){const ax=(K.arrowright?1:0)-(K.arrowleft?1:0);p.x+=ax*AIRX;/* 공중 이동: 영상에서 약 2px/틱(잠정) */
  /* 점프 중: Z=액션136, X=액션137 (영상으로 확인). 높이는 131의 dy 가 계속 담당 */
  if((P.z||P.x)&&!p.ov&&p.t>=3&&p.t<50)p.ov={act:P.z?136:137,t:0,hit:{}}}
 else if(p.act==71){/* 대쉬(액션 71, 이동합 62px): 같은 방향 세 번째 입력이 25틱 안에 오면 러쉬 */
  if(P.z)setAct(p,72);else if(P.x)setAct(p,81);
   else if((P.arrowright||P.arrowleft)&&(P.arrowright?1:-1)==lastDash.d&&TK-lastDash.t<=25){p.f=lastDash.d;setAct(p,3)}}
 else if(p.act==3){/* 러쉬(액션 3): Z/X 는 러쉬 공격(163) */
   if(P.z||P.x)setAct(p,163)}
 else if(!isAtk(p.act)){
  const mx=(K.arrowright?1:0)-(K.arrowleft?1:0),my=(K.arrowdown?1:0)-(K.arrowup?1:0);
  if(mx)p.f=mx;p.x+=mx*WX;p.y=clamp(p.y+my*WY,139,195);
  const w=(mx||my)?2:1;if(p.act!=w)setAct(p,w);
  const d2=dh.length>=2?dh.slice(-2):null;
  if((P.arrowright||P.arrowleft)&&d2&&d2[0].d==d2[1].d&&d2[1].t==TK&&d2[1].t-d2[0].t<=DASH_GAP){p.f=d2[1].d;setAct(p,71);lastDash={d:d2[1].d,t:TK}}
  else if(P.c)setAct(p,131);else if(P.z)startCh('z');else if(P.x)startCh('x');/* 패스트 킥(→+X)은 원작에 없어 제외 */
 }else{
  if(P.z){p.buf='z';ch.t=TK}if(P.x){p.buf='x';ch.t=TK}
  if(!SPEC(p.act)&&p.t>=a.chain_tick&&p.buf){const z=p.buf=='z',cz=p.act<60,nx=(z==cz&&p.act%10<4)?p.act+1:(z?51:61);setAct(p,nx);ch={type:nx<60?'z':'x',n:nx%10,t:TK}}
 }
 const a2=D.gun.acts[p.act];
 if(++p.t>=a2.nticks){if(p.act==3&&((p.f>0&&K.arrowright)||(p.f<0&&K.arrowleft))){setAct(p,3)}else if(isAtk(p.act)||p.act==131||p.act==71||p.act==3){setAct(p,1)}else p.t=0}
 p.z=zOf(p);
 {const a3=D.gun.acts[p.act];p.x+=(a3.dx[p.t]||0)*p.f}/* 동작 데이터의 틱별 이동량(dx): 영상으로 확인(킥 4타 +33px) */
 if(p.ov&&(p.t>=57||p.ov.t>=D.gun.acts[p.ov.act].nticks))p.ov=null;
 // 판정(현재 틱)
 const HA=p.ov?D.gun.acts[p.ov.act]:((isAtk(p.act)||p.act==71)?D.gun.acts[p.act]:null),ht=p.ov?p.ov.t:p.t,hs=p.ov?p.ov.hit:p.hit,hn=p.ov?('air'+p.ov.act):('act'+p.act);
 if(HA&&e.ko==0&&!(e.act>=21&&e.act<=32))HA.hits.forEach((h,k)=>{
  if(h.damage>0&&!hs[k]&&h.win[0]<=ht&&ht<=h.win[1]&&Math.abs(p.y-e.y)<=h.depth&&ov(box(p,'atk'),box(e,'hurt'))){
   hs[k]=1;e.hp-=h.damage;e.flash=8;e.f=p.x<e.x?-1:1;setAct(e,(h.hit_type==11||e.hp<=0)?(h.knock>=70?22:21):12);/* 적 반응(추정): 약타=액션12(뒤로 9px), 강타(hit_type 11)=날아감 21/22 — 영상으로 약타 확인 */
   log.unshift(hn+' t'+ht+' 피해 '+h.damage+' → 적 HP '+Math.max(0,e.hp));log.length=Math.min(log.length,5);
   if(e.hp<=0)e.ko=140}});
 // 카메라(주인공 화면 x 가 190/130 을 넘으면 틱당 1px)
 const sx=p.x-cam;if(sx>190)cam++;else if(sx<130)cam--;cam=clamp(cam,0,1600-W);
}
function tickE(){
 if(e.flash>0)e.flash--;
 if(e.ko>0&&--e.ko==0){e=mk('ena',330,168,-1,2);return}
 const kd=e.act>=21&&e.act<=32,react=e.act==12||kd;
 if(!react&&e.ko==0)e.f=p.x<e.x?-1:1;
 const a=D.ena.acts[e.act];
 if(++e.t>=a.nticks){if(react){if(e.ko>0)e.t=a.nticks-1;else setAct(e,2)}else e.t=0}
 e.x+=(D.ena.acts[e.act].dx[e.t]||0)*e.f;
}
function drawO(o){
 const S=SET[o.set],f=fid(o),s=S.S[f],i=S.I[f];if(!s||!i.complete||!i.naturalWidth)return;
 if(o.set=='ena'&&o.ko>0&&((o.ko>>2)&1))return;
 if(o.z<0){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(Math.round(o.x-cam),Math.round(o.y),14,4,0,0,7);g.fill()}
 g.save();g.translate(Math.round(o.x-cam),Math.round(o.y+(o.z||0)));if(o.f<0)g.scale(-1,1);
 if(o.flash>0)g.globalAlpha=.55;g.drawImage(i,-s.hot[0],-s.hot[1]);g.restore();
}
function rect(b,c){if(!b)return;g.strokeStyle=c;g.strokeRect(Math.round(b[0]-cam)+.5,b[1]+.5,b[2]-b[0],b[3]-b[1])}
function draw(){
 g.fillStyle='#000';g.fillRect(0,0,W,H);if(IM.bg.complete)g.drawImage(IM.bg,-Math.round(cam),0);
 [p,e].sort((a,b)=>a.y-b.y).forEach(drawO);
 if(dbg){[p,e].forEach(o=>{rect(box(o,'hurt'),'#3f3');rect(box(o,'atk'),'#f33')})}
 g.font='8px monospace';g.fillStyle='#fff';g.fillText('act '+p.act+(p.ov?'+'+p.ov.act:'')+' tick '+p.t+' sprite '+fid(p)+' z '+p.z+(zb?'':'(판정에 반영 안 함)')+'  x '+Math.round(p.x)+' y '+Math.round(p.y)+' cam '+cam,4,9);
 g.fillStyle='#f66';g.fillRect(4,13,e.hp*2,3);g.fillStyle='#fff';log.forEach((l,i)=>g.fillText(l,4,H-4-i*9));
}
let last=performance.now(),acc=0;
function loop(t){acc=Math.min(200,acc+t-last);last=t;
 while(acc>=1000/TPS){tickP();tickE();for(const k in P)P[k]=0;acc-=1000/TPS}
 draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
