const slider=document.querySelector('.land input')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const cases=[...document.querySelectorAll('.case')]
let manual=false
function compare(value){
  slider.parentNode.style.setProperty('--cut',value+'%')
}
slider.oninput=()=>{
  manual=true
  compare(slider.value)
}
const clamp=value=>Math.max(0,Math.min(1,value))
for(const scene of document.querySelectorAll('.scene')){
  scene.onpointermove=event=>{
    if(reduced.matches || event.pointerType!=='mouse') return
    const box=scene.getBoundingClientRect()
    scene.style.setProperty('--p',clamp((event.clientX-box.left)/box.width))
  }
  scene.onpointerleave=()=>scene.style.removeProperty('--p')
}
let pending=false
function render(){
  pending=false
  if(!manual){
    slider.value=reduced.matches?65:Math.min(100,65+scrollY/7)
    compare(slider.value)
  }
  const height=innerHeight
  for(const item of cases){
    const top=item.getBoundingClientRect().top
    const scene=item.querySelector('.scene')
    const box=scene.getBoundingClientRect()
    const t=clamp((height*.86-box.top)/(height*.42+box.height*.42))
    if(reduced.matches) scene.style.removeProperty('--p')
    scene.style.setProperty('--progress',reduced.matches?1:t*t*(3-2*t))
    const remaining=reduced.matches?0:Math.max(0,Math.min(1,(top/height-.28)/.69))
    item.style.setProperty('--left',remaining*remaining)
  }
}
function schedule(){
  if(!pending) requestAnimationFrame(render)
  pending=true
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
reduced.onchange=schedule
render()
const sky=document.createElement('div')
sky.className='sky'
sky.setAttribute('aria-hidden','true')
for(let i=0;i<105;i++){
  const star=document.createElement('b')
  star.style.cssText="left:"+Math.random()*100+"%;top:"+Math.random()*100+"%"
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
document.querySelectorAll('.case h3,.split>div,footer h2,section h2').forEach(el=>reveal.observe(el))
