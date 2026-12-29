module.exports=async(p,ev,w,S)=>{ await p.addStyleTag({content:'body>*:not(canvas):not(#game){opacity:0!important}'});
 const L=(process.env.K||'wolf').split(',');
 await ev(()=>{const f=__fb; f.G.tut=99; f.dev.devHin(-1500,1500+0,'')}); await w(6000);
 for(const k of L){ const r=await ev(([k,nacht])=>{const f=__fb,P=f.player; if(nacht){const t0=f.G.clock;for(let i=0;i<4000;i++){f.G.clock=t0+i;if(Math.abs(f.hourOf(f.G.clock)-23)<.1)break}} for(const e of [...f.enemies]) e.remove(); P.safe=null; const q=new f.Enemy(k,8,P.pos.x+1.9,P.pos.z,{tier:0,x:P.pos.x,z:P.pos.z,leash:60,comp:[],list:[]}); q.hp=q.maxHp=9999;q.dmg=0;q.speed=0;q.state='recover';q.t=99;P.face.set(1,0,0);P.combo=2;P.comboWin=2;P.atk=0; window.__q=q; window.__camLook=[1.2,3.2,5.2,1.2,-.3,0];return [P.pos.x|0,P.pos.z|0,f.inTown?1:0]},[k,+process.env.NACHT]); await w(1500);
  // Bild genau beim Treffer anhalten
  await ev(()=>{const f=__fb,q=window.__q,P=f.player;P.face.set(1,0,0);P.aim=9;P.combo=2;P.comboWin=2;P.atk=0;const d=new THREE.Vector3(9,0,0);q.hit(20,true,d,0,'klinge');f.WUCHT.frost=3;}); await w(900); await p.screenshot({path:S+'/w_'+k+'_a.png'});
  await ev(()=>{const f=__fb;f.WUCHT.frost=0.0001;}); 
  await ev(()=>new Promise(r=>{let n=0;const g=()=>{ if(++n>=(3)){__fb.WUCHT.frost=3;r()} else requestAnimationFrame(g)};requestAnimationFrame(g)})); await w(900); await p.screenshot({path:S+'/w_'+k+'_b.png'}); await ev(()=>{__fb.WUCHT.frost=0;window.__q.remove()}); }
};
