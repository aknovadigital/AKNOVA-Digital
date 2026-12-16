const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const button = document.querySelector('button')
const {sin, cos, PI, hypot} = Math
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches, visible = false, time = 0, last = 0
let x = 0, y = 0, targetX = 0, targetY = 0

// Project circular sections of a trefoil, painting the far side first.
function draw(){
  const a = .36 + Math.min(scrollY/innerHeight,1)*.45 + x + .24*sin(time), b = .34 + y + .32*cos(time*.7)
  function point(t){
    const u = sin(t)+2*sin(2*t), v = cos(t)-2*cos(2*t), w = -sin(3*t)
    const h = v*cos(b)-w*sin(b)
    return [u*cos(a)-h*sin(a),u*sin(a)+h*cos(a),v*sin(b)+w*cos(b)]
  }
  const size = canvas.width
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,size,size)
  ctx.translate(size*.5,size*.51)
  ctx.scale(size/8,size/8)
  const rings = []
  for(let j=0;j<360;j++){
    const t = (j+time*4)*PI/180
    const [u,v,w] = point(t)
    const [l,m,n] = point(t+.001)
    const radius = .78+.12*sin(3*t+time)
    rings.push({u,v,w,radius,angle:Math.atan2(m-v,l-u),ratio:Math.abs(n-w)/hypot(l-u,m-v,n-w)})
  }
  ctx.fillStyle='#07172e'
  ctx.lineWidth=.014
  for(const r of rings.sort((a,b)=>a.w-b.w)){
    ctx.beginPath()
    ctx.ellipse(r.u,r.v,r.radius*r.ratio,r.radius,r.angle,0,2*PI)
    ctx.fill()
    ctx.strokeStyle='hsl(40 74% '+(61+14*r.w)+'%)'
    ctx.stroke()
  }
}
function frame(now){
  if(paused || !visible) return
  if(now-last>30){
    time+=Math.min(now-last,60)*.00055
    last=now
    x+=(targetX-x)*.08
    y+=(targetY-y)*.08
    draw()
  }
  requestAnimationFrame(frame)
}
function playback(stop){
  paused=stop
  document.body.classList.toggle("still",stop)
  button.textContent=''
  button.setAttribute('aria-label',paused?'Play animation':'Pause animation')
  if(!paused && visible) requestAnimationFrame(frame)
}
button.onclick=()=>playback(!paused)
reduced.onchange=()=>playback(reduced.matches)
playback(paused)
canvas.onpointermove=e=>{
  targetX=(e.offsetX/canvas.clientWidth-.5)*.8
  targetY=(e.offsetY/canvas.clientHeight-.5)*.8
}
canvas.onpointerleave=()=>{targetX=targetY=0}
new ResizeObserver(()=>{
  canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))
  draw()
}).observe(canvas)
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible) requestAnimationFrame(frame)
}).observe(canvas)

// An orbital signature for each chapter, drawn with the same gold ellipses.
for(const [index,host] of [...document.querySelectorAll('.art,#work h2,.split h2,footer')].entries()){
  const orbit=document.createElement('div')
  orbit.className='orbit'
  orbit.setAttribute('aria-hidden','true')
  const count=[2,5,12,9,18][index]
  for(let j=0;j<count;j++){
    const ring=document.createElement('b')
    ring.style.setProperty('--angle', (index===0 ? j*48-24 : j*180/count)+'deg')
    orbit.append(ring)
  }
  host.append(orbit)
}

const sky=document.createElement('div')
sky.className='sky'
sky.setAttribute('aria-hidden','true')
for(let i=0;i<105;i++){
  const star=document.createElement('b')
  star.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s'
  sky.append(star)
}
document.body.prepend(sky)

const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting){
      entry.target.classList.add('arrived')
      reveal.unobserve(entry.target)
    }
  }
})
document.querySelectorAll('.project,.split>div,footer h2,section h2').forEach(el=>reveal.observe(el))
