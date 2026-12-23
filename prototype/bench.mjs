import {makeRace,step,whip,ai,TRACK,STYLES} from './race.js';
const S=['leader','leader','stalker','stalker','stalker','leader','closer','closer','closer','stalker'];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const N=+process.argv[2]||600;
// AI only
for(const mix of [[2,5,3],[3,4,3],[1,5,4],[5,3,2]]){const win={leader:0,stalker:0,closer:0},n={leader:mix[0],stalker:mix[1],closer:mix[2]};let T=0,spr=0,st={leader:0,stalker:0,closer:0},ht={leader:0,stalker:0,closer:0};
for(let k=0;k<N;k++){const e=shuffle([].concat(...Object.keys(n).map(s=>Array(n[s]).fill(s)))).map(s=>({style:s}));const R=makeRace(e);let snap=0;
 while(R.finished<10&&R.t<120){step(R,1/30);if(!snap&&TRACK.len-R.order[0].s<TRACK.sprint){snap=1;for(const h of R.horses){st[h.style]+=h.stamina/n[h.style];ht[h.style]+=h.heart/n[h.style]}}}
 const o=R.horses.slice().sort((a,b)=>a.done-b.done);win[o[0].style]++;T+=o[0].done;spr+=o[9].done-o[0].done}
console.log('mix',mix.join('/'),'time',(T/N).toFixed(1),'spread',(spr/N).toFixed(1),Object.keys(win).map(s=>s+' win/horse '+(100*win[s]/N/n[s]).toFixed(1)+'% stam@sp '+(st[s]/N).toFixed(0)+' heart '+(ht[s]/N).toFixed(0)).join(' | '))}
// human bots
const bots={
 'good rider':null,
 'drive all way':(R,h)=>{h.effort=3},
 'settle then drive':(R,h,l)=>{h.effort=l<330?3:1},
 'press then drive':(R,h,l)=>{h.effort=l<330?3:2},
 'never moves':(R,h,l)=>{h.effort=1},
 'rides the style':(R,h,l)=>{const[a,b]=h.st.zone;const sp=h.stamina/Math.max(1,l/18.5);h.effort=l<350?(sp>3.9||l<160?3:2):R.t<4?(a<3?3:a<5?2:1):h.rank>b?2:h.rank<a?0:1;if(a>=5&&l>330)h.effort=h.cover?1:h.rank<5?0:2},
};
function line(R,h,l){let bx=h.x,b=-1e9;for(let x=.9;x<10;x+=.6){if(Math.abs(x-h.x)>4)continue;let g=30;for(const o of R.horses)if(o!==h){const d=o.s-h.s;if(d>-2.4&&d<g&&Math.abs(o.x-x)<1.15)g=Math.max(0,d)}const c=Math.min(g,12)*1.2-x*.6-Math.abs(x-h.x)*.5;if(c>b){b=c;bx=x}}h.steer=Math.max(-1,Math.min(1,(bx-h.x)*1.4))}
for(const style of ['leader','stalker','closer']){let out=style.padEnd(8);for(const [nm,f] of Object.entries(bots)){let w=0,rk=0;const M=N/2;for(let k=0;k<M;k++){const e=shuffle(['leader','leader','stalker','stalker','stalker','stalker','closer','closer','closer']).map(s=>({style:s}));e.splice(Math.random()*10|0,0,{style,human:true});const R=makeRace(e),h=R.horses.find(q=>q.human);let nx=0;
 while(!h.done&&R.t<120){const l=TRACK.len-h.s;if(!f){ai(R,h,1/30);h.steer=Math.max(-1,Math.min(1,(h.goalX-h.x)*1.4))}else if(R.t>nx){f(R,h,l);line(R,h,l);nx=R.t+.3;if(l<240&&h.whips&&h.burst<=0&&nm!='never moves')whip(h)}step(R,1/30)}
 const r=R.horses.filter(q=>q.done&&q.done<h.done).length+1;rk+=r;w+=r===1}out+=` | ${nm}: win ${(100*w/M).toFixed(0)}% avg ${(rk/M).toFixed(1)}`}console.log(out)}
