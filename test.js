const assert=require('node:assert/strict')
const {createGame,tick,use,land,dt,height,lifetime}=require('./physics')
for(const d of [-1,1]){
  const s=createGame()
  for(let i=0;i<30;i++)tick(s,d)
  assert.equal(Math.sign(s.x-200),d)
}
for(let n=0;n<100;n++){
  const s=createGame()
  for(let i=1;i<s.islands.length;i++){
    const a=s.islands[i-1],b=s.islands[i]
    assert(b.y-a.y<height && Math.abs(a.x-b.x)<130)
    assert(b.w>=32 && b.x>=b.w/2 && b.x<=400-b.w/2)
  }
}
for(const [i,m] of [[-1,1],[0,2],[5,5]]){
  const s=createGame()
  land(s,{y:0,item:i,color:0})
  if(i===0){assert(use(s,0));assert(!use(s,0))}
  while(s.v>0)tick(s,0)
  assert(Math.abs(s.top-height*m)<.02)
}
for(const i of [1,2]){
  const s=createGame()
  land(s,{y:0,item:i,color:0})
  assert(use(s,i))
  for(let t=0;t<(i===1?3:.3)/dt;t++)tick(s,0)
  assert(Math.abs(s.y-(i===1?780:396))<.01)
  assert(!s.flight&&!s.dash)
}
for(let color=0;color<7;color++){
  const s=createGame(), p=s.islands[0]
  p.color=color;p.life=null
  land(s,p)
  for(let t=0;t<lifetime[color]/dt+1;t++)tick(s,0)
  assert(!s.islands.includes(p))
}
const s=createGame(),p=s.islands[0]
p.item=3;land(s,p)
assert.equal(p.life,Infinity)
p.item=4;land(s,p);tick(s,1)
assert.equal(s.x,203)
console.log('Physics, movement, island life and six pickups passed')
