function playIntro(){
  const intro=document.querySelector('.intro')
  const key='aknova-blueprint'
  if(location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  try{
    if(sessionStorage.getItem(key)) return
    sessionStorage.setItem(key,'1')
  }catch{ /* Storage can be disabled in private browsing. */ }
  const count=intro.querySelector('output')
  const start=performance.now()
  intro.classList.add('play')
  function tick(now){
    const t=Math.min(1,Math.max(0,(now-start)/1440))
    const progress=1-(1-t)**1.45
    intro.style.setProperty('--fraction',progress)
    count.textContent=String(Math.floor(100*progress)).padStart(3,'0')+'%'
    if(t<1 && intro.isConnected) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  const dismiss=()=>intro.remove()
  intro.onclick=dismiss
  addEventListener('keydown',dismiss,{once:true})
  setTimeout(dismiss,2400)
}
playIntro()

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
  updateStages(height)
  for(const item of cases){
    const scene=item.querySelector('.scene')
    const box=scene.getBoundingClientRect()
    if(scene.dataset.scroll!==String(scrollY)){scene.style.removeProperty("--p");scene.dataset.scroll=scrollY}
    const t=clamp((height*.94-box.top)/(height*.38+box.height*.15))
    if(reduced.matches) scene.style.removeProperty('--p')
    scene.style.setProperty('--progress',reduced.matches?1:t*t*(3-2*t))
  }
}
function schedule(){
  if(!pending) requestAnimationFrame(render)
  pending=true
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
reduced.onchange=schedule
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

const $=selector=>document.querySelector(selector)
const sample=$('.sample')
const stages=['Wireframe','Typography','Colours','Images','Launch'].map((label,index)=>{
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>setStage(index)
  $('.steps').append(button)
  return button
})
function setStage(index){
  sample.dataset.step=index
  stages.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
}
let lastStage
function updateStages(height){
  const rect=$('#build').getBoundingClientRect()
  const stage=reduced.matches||rect.height<=height?4:Math.round(4*clamp(-rect.top/(rect.height-height)))
  if(stage!==lastStage) setStage(stage)
  lastStage=stage
  const mark=$('.closing')
  const distance=mark.getBoundingClientRect().top
  mark.style.setProperty('--mask',reduced.matches?'0%':100*clamp((distance-height+mark.offsetHeight)/mark.offsetHeight)+'%')
}
render()
document.fonts.ready.then(schedule)
const pointer=$('.pointer')
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduced.matches)return
  const link=e.target.closest('.scene')
  const button=e.target.closest('button,.pill')
  const rect=button?.getBoundingClientRect()
  pointer.classList.add('active')
  pointer.classList.toggle('project',!!link)
  pointer.textContent=link?'View project ↗':''
  pointer.style.left=(button?e.clientX*.8+(rect.left+rect.width/2)*.2:e.clientX)+'px'
  pointer.style.top=(button?e.clientY*.8+(rect.top+rect.height/2)*.2:e.clientY)+'px'
})
document.documentElement.onpointerleave=()=>pointer.classList.remove('active')

for(const detail of document.querySelectorAll('#services details')){
  detail.name='services'
  detail.querySelector('summary').onpointerenter=e=>{
    if(e.pointerType==='mouse')detail.open=true
  }
  detail.querySelector('summary').onclick=e=>{
    if(e.detail && matchMedia('(hover:hover)').matches){
      e.preventDefault()
      detail.open=true
    }
  }
  detail.ontoggle=schedule
}
$('#size').onclick=e=>e.target.textContent=$('#layout').classList.toggle('mobile')?'Show desktop':'Show mobile'
let quantity=1
function cart(change){
  quantity=Math.max(0,quantity+change)
  $('#total').textContent=quantity+' · ₹'+quantity*450
  $('#minus').disabled=!quantity
}
$('#plus').onclick=()=>cart(1)
$('#minus').onclick=()=>cart(-1)
$('#lead').onchange=e=>$('progress').value=e.target.selectedIndex+1
$('#theme').onclick=e=>e.target.textContent=$('#design').classList.toggle('fresh')?'Original design':'Refresh design'

const form=$('#enquiry')
const fields=[...form.querySelectorAll('label')]
let step=0
function displayStep(){
  fields.forEach((field,i)=>{
    field.hidden=i!==step
    field.control.disabled=field.hidden
  })
  $('#count').textContent='Step '+(step+1)+' of 4'
  $('#back').hidden=step===0
  $('#next').textContent=step===3?'Review in WhatsApp ↗':'Continue →'
  schedule()
}
displayStep()
$('#back').onclick=()=>{
  step--
  displayStep()
  fields[step].control.focus()
}
form.oninput=e=>e.target.setCustomValidity('')
form.onsubmit=e=>{
  const input=fields[step].control
  if(!input.value.trim()){
    e.preventDefault()
    input.setCustomValidity('Please enter a response.')
    input.reportValidity()
    return
  }
  if(step<3){
    e.preventDefault()
    step++
    displayStep()
    fields[step].control.focus()
    return
  }
  const labels=['Business','Project','Budget','Timeline']
  form.elements.text.value='Hello AKNOVA Digital, I’d like to discuss a website project.\n'+fields.map((field,i)=>labels[i]+': '+field.control.value.trim()).join('\n')
}

const more=$('#more')
$('#work sup').textContent='('+String(cases.length).padStart(2,'0')+')'
if(cases.length>4){
  more.hidden=false
  function expandProjects(expanded){
    for(const item of cases.slice(4)) item.hidden=!expanded
    more.setAttribute('aria-expanded',expanded)
    more.textContent=expanded?'Show fewer projects':'View all projects'
    schedule()
  }
  expandProjects(false)
  more.onclick=()=>{
    const expand=more.getAttribute('aria-expanded')!=='true'
    expandProjects(expand)
    if(expand) cases[4].querySelector('a').focus()
    else $('#work').scrollIntoView()
  }
}
