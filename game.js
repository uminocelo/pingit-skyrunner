const $=sel=>document.querySelector(sel)
const ctx=$('canvas').getContext('2d')
ctx.scale(2,2)
const controls=[...document.querySelectorAll('[data-item]')]
const icon=['⇈','♢','↑','❄','»','★']
const names=['DOUBLE STORED','FLIGHT STORED','DASH STORED','ISLAND FROZEN','SPEED UP','SUPER JUMP']
const keys=new Set(), touches=new Map()
const compact=matchMedia('(max-width:760px),(max-height:600px)')
$('details').open=!compact.matches
$('#life').innerHTML=palette.map((color,i)=>'<span><i style="background:'+color+'"></i>'+lifetime[i]+'s</span>').join('')
let state=createGame(), mode='ready', best=0, clock=0, elapsed=0, previous=0, notice='', until=0
const bestKey=window.pingitProfile?"pingoBest:"+window.pingitProfile.saveKey:"pingoBest"
try{best=Number(localStorage[bestKey])||0}catch{}
const score=()=>Math.floor(state.top/10)
function change(next){
  keys.clear()
  touches.clear()
  mode=next
  $('#route').hidden=!routes||!['over','ready'].includes(next)
  $('#spark').hidden=!sparks||!['over','ready'].includes(next)
  if(next==='over'){
    best=Math.max(best,score())
    try{localStorage[bestKey]=best}catch{}
  }
  $('#overlay').hidden=next==='play'
  $('#message').textContent=next==='over'?'Climb ended · '+score()+' m':next==='paused'?'Paused':''
  $('#start').textContent=next==='paused'?'Resume ▸':next==='over'?'Retry ↻':'Start climb ▸'
  $('#pause').disabled=next!=='play'
  if(next==='play' && compact.matches) $('details').open=false
}
function start(){
  if(mode==='over')resetClimb()
  change('play')
  $('#start').blur()
}
$('#start').onclick=start
// Pingit counts Sparks and levels. A Spark climb gives levels and a golden
// trail. It never helps the score.
let sparks=null, takeSpark=null, taking=false
if(window.pingitProfile)window.setSparks=(view,take)=>{
  sparks=view
  takeSpark=take
  $('#spark').hidden=!['ready','over'].includes(mode)
  const left=view.balance+view.free, focused=document.activeElement===$('#spark')
  $('#spark').textContent=left?'✦ Spark climb · '+left+' left':'✦ No Sparks left'
  $('#spark').disabled=!left
  if(focused&&!left)$('#start').focus()
}
$('#spark').onclick=async()=>{
  if(taking)return
  taking=true
  const from=mode
  $('#message').textContent='Lighting a Spark…'
  try{
    const result=await takeSpark()
    if(!result)$('#message').textContent='No Sparks left for now.'
    else{
      // The player may have started a climb while waiting.
      if(mode===from){
        if(from==='over')resetClimb()
        start()
      }
      golden=true
      notice=result.gained?'LEVEL '+result.level+'!':'SPARK CLIMB'
      until=clock+1.6
    }
  }catch{$('#message').textContent='Could not reach Pingit. No Spark is lost.'}
  finally{taking=false}
}
$('#pause').onclick=()=>change('paused')
function activate(i){
  if(mode==='play' && use(state,i)){
    notice=['DOUBLE','FLIGHT','DASH'][i]
    until=clock+.65
  }
}
controls.forEach((b,i)=>b.onclick=()=>activate(i))
for(const b of document.querySelectorAll('[data-dir]')){
  b.onpointerdown=e=>{
    b.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,Number(b.dataset.dir))
  }
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId)
}
addEventListener('keydown',e=>{
  if(mode==='stop')return
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.code
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){
    e.preventDefault()
    keys.add(k)
  }
  if(e.repeat)return
  if(k==='Space' && ![$('#route'),$('#spark')].includes(e.target)){
    e.preventDefault()
    if(mode!=='play')start()
  }
  if(k==='KeyP'||k==='Escape'){
    if(mode==='play')change('paused')
    else if(mode==='paused')start()
  }
  if(/^Digit[123]$/.test(k))activate(Number(k.at(-1))-1)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{if(mode==='play')change('paused')})
function direction(){
  const t=[...touches.values()]
  return steering||Number(keys.has('KeyD')||keys.has('ArrowRight')||t.includes(1))-
    Number(keys.has('KeyA')||keys.has('ArrowLeft')||t.includes(-1))
}
if(location.search.includes('test'))window.__controlsTest={
  get state(){return state},direction,get mode(){return mode}
}
const sky=ctx.createLinearGradient(0,0,0,600)
sky.addColorStop(0,'#06091c')
sky.addColorStop(.58,'#142451')
sky.addColorStop(1,'#3b3667')
const stars=Array.from({length:135},()=>[Math.random()*400,Math.random()*600,Math.random()*3])
const body=new Path2D('M5 4h3v3h3v3h10V7h3V4h3v10h2v6h-3v2h-3v2h-4v-2h-6v2H9v-2H6v-2H3v-6h2z')
function rect(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
}
function label(text,x,y,color='#fff',size=14){
  ctx.fillStyle=color
  ctx.font='bold '+size+'px monospace'
  ctx.textAlign='center'
  ctx.fillText(text,Math.round(x),Math.round(y))
}
// The planet takes on the decade of the next language.
const skies={
  '1960s':['#e6b566','#a5673f'],
  '1970s':['#e0884e','#8a4a2f'],
  '1980s':['#ffa774','#da5890'],
  '1990s':['#58b8b0','#2f6f8f'],
  '2000s':['#7fa6ff','#4a5fc0'],
  '2010s':['#b48cff','#6a48b8']
}
function background(camera){
  rect(0,0,400,600,sky)
  for(const [x,y,z] of stars){
    const py=(y+camera*(.04+z*.04))%600
    ctx.globalAlpha=.6+.36*Math.sin(clock*2+x)
    rect(x,py,2,2,'#cdeaff')
    if(z>2.85){rect(x-2,py,6,2,'white');rect(x,py-2,2,6,'white')}
  }
  ctx.globalAlpha=1
  // A striped, slowly orbiting pixel planet.
  const [day,night]=skies[trip?.route.stops[trip.answers.length]?.scenery]??['#494180','#35346a']
  const cy=90+40*Math.sin(camera/800)
  for(let i=-10;i<=10;i++){
    const r=4*Math.round(Math.sqrt(105-i*i))
    rect(320-r,cy+4*i,2*r,4,i<0?day:night)
  }
  for(let i=0;i<18;i++)rect(251+i*8,cy+22-i*3,9,5,'#71669d')
  for(let i=0;i<12;i++){
    const x=(i*137+clock*(4+i%3))%560-100
    const y=(i*97+camera*.24)%680-40
    rect(x,y,96,6,'#809ada20');rect(x+18,y-7,58,7,'#809ada20')
    rect(x+32,y-15,26,8,'#809ada20')
  }
}
function island(p,y){
  const x=p.x-p.w/2,c=palette[p.color]
  const frozen=p.life===Infinity
  ctx.globalAlpha=p.life!==null&&p.life<.55?.65+.3*Math.sin(clock*34):1
  for(let i=0;i<p.w;i+=4){
    const depth=8+4*Math.floor(Math.sin(Math.PI*i/p.w)*4+Math.sin(i+p.y)*1.6)
    rect(x+i,y+5,4,depth,'#0a1125')
    rect(x+i,y+6,4,depth*.58,i%12?'#263351':'#354362')
    rect(x+i,y+6,4,depth*.3,c+'88')
  }
  rect(x,y,p.w,7,c)
  rect(x,y,p.w,2,'#ffffff85')
  if(frozen){
    rect(x,y,p.w,7,'#acfbff')
    label('❄',p.x,y+18)
  }else if(p.life!==null){
    rect(x,y+3,p.w,3,'#07090c')
    rect(x,y+3,p.w*p.life/lifetime[p.color],3,'white')
  }
  ctx.globalAlpha=1
  if(p.item>=0){
    const b=y-25+Math.sin(clock*4+p.y)*3
    const tint=p.item<3?'#6afffa':'#ffdf63'
    rect(p.x-13,b-13,26,26,tint)
    rect(p.x-11,b-11,22,22,'#080d20')
    label(icon[p.item],p.x,b+6,tint,18)
  }
}
let costume
if(window.pingitProfile)window.setPinmon=appearance=>{
  if(appearance.version!==1)return
  echo=appearance.echo||0
  ripple=appearance.ripple||0
  if(costume?.image.src===appearance.image)return
  const image=new Image()
  image.src=appearance.image
  costume={image,feet:appearance.feet}
}
function player(x,y){
  if(state.flight||state.dash||state.v>650){
    for(let i=0;i<9;i++)rect(x-9+i%3*7,y+i*6,5,7,palette[i%7])
  }else if(golden){
    for(let i=0;i<6;i++){
      const age=(clock*1.6+i/6)%1
      ctx.globalAlpha=1-age
      rect(x-12+(i*37)%25,y+age*46,4,4,i%2?'#ffdf63':'#fff6c9')
    }
    ctx.globalAlpha=1
  }
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.rotate(direction()*.1)
  if(costume?.image.naturalWidth){
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(costume.image,-24,-costume.feet,48,48)
    ctx.restore()
    return
  }
  ctx.scale(1.2,1.2)
  ctx.translate(-16,-24)
  ctx.fillStyle='#22c7c7'
  ctx.strokeStyle='#04101b'
  ctx.lineWidth=2
  ctx.stroke(body);ctx.fill(body)
  rect(8,13,16,6,'#07090c')
  for(const eye of [11,19])rect(eye+direction(),14,2,3,'white')
  ctx.restore()
}
function draw(){
  const camera=Math.max(0,state.top-160)
  const screen=y=>524+camera-y
  background(camera)
  for(const p of state.islands) island(p,screen(p.y))
  drawEffects(screen)
  for(const offset of [-400,0,400])player(state.x+offset,screen(state.y))
  if(mode==='play' && trip && trip.answers.length<trip.route.stops.length){
    const stop=trip.route.stops[trip.answers.length]
    rect(34,45,332,30,'#0a112de8')
    label((trip.answers.length+1)+'/'+trip.route.stops.length+' · '+stop.name+' · Land higher',200,65,'#fff1b5',15)
  }
  if(mode!=='stop' && clock<until)label(notice,200,32,'#ffdf63')
  if(state.speed)label('» '+Math.ceil(state.speed*dt)+'s',34,32)
  if(state.flight)label('♢ '+(state.flight*dt).toFixed(1)+'s',355,32)
  $('#score').textContent=score()+' m'
  $('#best').textContent='BEST '+Math.max(best,score())+' m'
  controls.forEach((b,i)=>{
    b.disabled=mode!=='play'||!state.bag[i]||!!(state.flight||state.dash)
    b.querySelector('span').textContent=state.bag[i]
  })
}
// When hosted, the hub's window already has access to the controller.
// Reading it there lets the launch press be ignored until it is released.
const hosted=!!window.pingitProfile
const pads=(hosted?parent:window).navigator
const controller=createPad(!hosted)
let steering=0, activePad=null
$('#pad-keys').textContent='Ⓐ Select'+(hosted?' · Ⓑ Home':'')
function readPad(now){
  if(!pads.getGamepads)return
  const {pad,lost,x,y,steer,press}=controller.poll(pads.getGamepads(),now)
  document.body.classList.toggle('pad',!!pad)
  steering=steer
  activePad=pad
  if(lost&&mode==='play')return change('paused')
  if(!pad)return
  if(mode==='play'){
    if(press.start)return change('paused')
    ;['x','y','rb'].forEach((name,i)=>{if(press[name])activate(i)})
    return
  }
  if(press.b&&closePicker)return closePicker()
  if(press.b&&hosted&&mode!=='stop'){
    parent.location.hash=''
    return
  }
  // Paused, ready and finished screens list actions down, puzzles across.
  const choices=[...document.querySelectorAll(mode==='stop'?'#answers button':'#start,#spark,#route')].filter(b=>!b.hidden&&!b.disabled)
  const at=choices.indexOf(document.activeElement)
  if(press.start&&mode==='paused')start()
  else if(press.a)(choices[at]??choices[0])?.click()
  else if((x||y)&&choices.length)choices[at<0?0:(at+(x||y)+choices.length)%choices.length].focus()
}
function frame(time){
  readPad(time)
  elapsed+=Math.min((time-previous)/1000,.1)
  previous=time
  while(elapsed>=dt){
    elapsed-=dt
    if(mode==='play'){
      clock+=dt
      tick(state,direction())
      if(state.hit>=0 && state.hit!==null){notice=names[state.hit];until=clock+1;rumble(activePad,90,.5)}
      if(state.dead)change('over')
      else trackClimb()
    }
  }
  draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// The route observes completed physics steps. Its puzzles stop the simulation.
let routes,award,trip,closePicker,echo=0,ripple=0,landing,golden=false
const trail=[]
if(window.pingitProfile)window.setRoutes=(available,save)=>{
  routes=available
  award=save
  $('#route').hidden=!['ready','over'].includes(mode)
}
function resetClimb(){
  state=createGame()
  until=0
  golden=false
  trip=null
  landing=null
  trail.length=0
}
$('#route').onclick=()=>{
  const previous=mode
  change('stop')
  controller.reset()
  $('#overlay').hidden=true
  $('#stop').classList.add('picking')
  $('#stop').hidden=false
  $('#stamp').textContent='LANGUAGE ROUTES'
  $('#stop-name').textContent='Choose a route'
  $('#task').textContent='Solve three islands to collect a postcard.'
  $('#source').hidden=true
  function close(){
    closePicker=null
    $('#stop').hidden=true
    $('#stop').classList.remove('picking')
  }
  closePicker=()=>{
    close()
    change(previous)
    $('#route').focus()
  }
  $('#answers').replaceChildren(...routes.map(route=>{
    const button=choice(route.name,()=>{
      close()
      if(previous==='over')resetClimb()
      trip={route,answers:[],highest:0}
      start()
    })
    const path=document.createElement('small')
    path.textContent=route.stops.map(stop=>stop.name).join(' → ')
    button.append(path)
    if(route.collected){
      const mark=document.createElement('span')
      mark.textContent='✦ Collected'
      button.insertBefore(mark,path)
    }
    return button
  }),choice('Back',()=>closePicker()))
  $('#answers button').focus()
}
addEventListener('keydown',e=>{
  if(!closePicker)return
  const step={ArrowUp:-1,ArrowDown:1}[e.key]
  if(e.key==='Escape'){
    e.preventDefault()
    closePicker()
  }else if(step){
    e.preventDefault()
    const items=[...document.querySelectorAll('#answers button')]
    items[(items.indexOf(document.activeElement)+step+items.length)%items.length].focus()
  }
})
function trackClimb(){
  if(echo){
    trail.push({x:state.x,y:state.y})
    if(trail.length>24)trail.shift()
  }
  if(state.hit===null)return
  landing={x:state.x,y:state.y,time:clock}
  if(!trip||state.y<=trip.highest||trip.answers.length===trip.route.stops.length)return
  trip.highest=state.y
  change('stop')
  controller.reset()
  $('#overlay').hidden=true
  $('#stop').hidden=false
  const {stops,name}=trip.route,index=trip.answers.length,stop=stops[index]
  $('#stamp').textContent=name.toUpperCase()+'  /  0'+(index+1)+'  ·  '+stop.scenery
  $('#stop-name').textContent=stop.name
  $('#task').textContent=stop.challenge.prompt
  $('#source').href=stop.source
  $('#source').hidden=false
  // Use a fixed permutation, keeping random island generation independent.
  const choices=stops.map((_,i)=>stops[(i+2)%stops.length].challenge.answers[0])
  $('#answers').replaceChildren(...choices.map(value=>choice(value,()=>{
    if(!stop.challenge.answers.includes(value)){
      $('#task').textContent='Try again. '+stop.challenge.prompt
      return
    }
    trip.answers.push(value)
    if(trip.answers.length===stops.length)finishTrip()
    else resumeClimb()
  })))
  $('#answers button').focus()
}
function choice(text,action){
  const button=document.createElement('button')
  button.textContent=text
  button.onclick=action
  return button
}
function resumeClimb(){
  $('#stop').hidden=true
  start()
}
async function finishTrip(){
  $('#stamp').textContent=trip.route.name.toUpperCase()+'  /  COMPLETE'
  $('#source').hidden=true
  $('#stop-name').textContent='Route complete'
  $('#task').textContent='Saving postcard…'
  const resume=choice('Keep climbing',resumeClimb)
  $('#answers').replaceChildren()
  try{
    const repeat=await award(trip.route.id,trip.answers)
    trip.route.collected=true
    $('#task').textContent=repeat?'Postcard already collected.':'Postcard collected! Find it at home in Records → Postcards.'
    $('#answers').append(resume)
  }catch{
    $('#task').textContent='Could not save your postcard. Retry before leaving.'
    $('#answers').append(choice('Retry save',finishTrip),resume)
  }
  $('#answers button').focus()
}
function drawEffects(screen){
  ctx.save()
  if(echo&&costume?.image.naturalWidth){
    ctx.imageSmoothingEnabled=false
    for(const age of [24,12]){
      const point=trail.at(-age)
      if(!point)continue
      ctx.globalAlpha=Math.sqrt(echo)*(age===24?.42:.72)
      for(const offset of [-400,0,400])ctx.drawImage(costume.image,point.x+offset-24,screen(point.y)-costume.feet,48,48)
    }
  }
  if(ripple&&landing){
    ctx.lineWidth=2
    ctx.strokeStyle='#83fff0'
    for(const delay of [0,.16]){
      const t=(clock-landing.time-delay)/.55
      if(t<0||t>=1)continue
      ctx.globalAlpha=Math.sqrt(ripple)*(1-t)
      ctx.beginPath()
      ctx.ellipse(landing.x,screen(landing.y),12+60*t,3+11*t,0,0,2*Math.PI)
      ctx.stroke()
    }
  }
  ctx.restore()
}
