'use strict';

const $ = selector => document.querySelector(selector);
const main = $('#content');
const dialog = $('#dialog');
const key = 'recipeFinder.v2';
const storageWarning = 'Storage unavailable. Changes will last until this page closes.';
const blank = {
  pantry: [], saved: [], online: [], meals: [], extras: [], checked: [], progress: {},
  dark: false, defaultServings: 0
};
let state = structuredClone(blank);
let temporary = false;
try {
  const old = JSON.parse(localStorage.getItem(key) || 'null');
  if (old && Object.keys(blank).every(k => Array.isArray(blank[k]) ?
    Array.isArray(old[k]) : typeof old[k] === typeof blank[k])) state=old;
} catch { temporary=true; }

const filters = () => ({q:'',sort:'match',diet:'',minutes:0,cuisine:'',only:false});
let f = filters();
let weekOffset=0, onlineEnabled=false, toast, sequence=0, current=null, pendingSlot=null;
const menu = [
  ['discover','compass','Discover'],['saved','heart','Saved'],
  ['plan','calendar-days','Meal plan'],['shopping','shopping-basket','Shopping list']
];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name,size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"
  fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"
  aria-hidden="true">${icons[name]||''}</svg>`;
const btn=(action,label,symbol='',id='',css='plain')=>`<button type="button" class="${css}" data-action="${action}"
  data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${symbol?icon(symbol):''}${css.includes('icon-btn')?'':esc(label)}</button>`;
const all = () => [...recipes,...state.online];
const byId = id => all().find(recipe=>recipe.id===id);
const currentPage = () => ['#india','#settings'].includes(location.hash) ? 'discover' : location.hash.slice(1) || 'discover';
const time = minutes => !minutes ? 'Time varies' : minutes<60 ? minutes+' min'
  : Math.floor(minutes/60)+' hr'+(minutes%60?' '+minutes%60+' min':'');
const num = (n,noun) => `${n} ${noun}${n===1?'':'s'}`;
const count = n => n ? `<span class="counter">${n}</span>` : '';
const days = () => Kitchen.week(new Date(),weekOffset);
const pretty = (d,options={day:'numeric',month:'short'}) => d.toLocaleDateString('en-GB',options);
const weekLabel = () => pretty(days()[0])+' – '+pretty(days()[6],{day:'numeric',month:'short',year:'numeric'});
const empty = (symbol,title,copy,action) => `<div class="empty">${icon(symbol,34)}<h3>${esc(title)}</h3>
  <p>${esc(copy)}</p>${action}</div>`;
const browse = '<a href="#discover" class="primary">Discover recipes</a>';

function announce(message) {
  clearTimeout(toast);
  $('#notice').textContent=message;
  toast=setTimeout(()=>$('#notice').textContent='',3600);
}
function save(message) {
  // Keep only recipes referenced by an active feature.
  const ids=new Set([...state.saved,...state.meals.map(m=>m.id),...state.extras.map(x=>x.id)]);
  state.online=state.online.filter(r=>ids.has(r.id));
  try { localStorage.setItem(key,JSON.stringify(state)); temporary=false; }
  catch { temporary=true; }
  if (temporary || message) announce(temporary ? storageWarning : message);
}
function go(page) {
  if (dialog.open) dialog.close();
  if(currentPage()===page) render();
  else location.hash=page;
}
function updateNav() {
  document.documentElement.classList.toggle('dark',state.dark);
  $('#nav').innerHTML=menu.map(([route,symbol,label])=>`<a href="#${route}"
    ${route===currentPage()?'aria-current="page"':''}>${icon(symbol)}${label}${route==='saved'?count(state.saved.length):''}</a>`).join('');
  $('#utilities').innerHTML=`<button class="pantry-btn" data-action="pantry">${icon('refrigerator')} Pantry${count(state.pantry.length)}</button>
    ${btn('settings','Preferences','settings','','icon-btn')}`;
}
function render() {
  updateNav();
  const route = currentPage();
  const views = {plan:planner,shopping,saved,notes,about,contact};
  if(Object.hasOwn(views,route)) main.innerHTML=views[route]();
  else discover();
  document.title=(menu.find(x=>x[0]===route)?.[2] || 'Kitchen')+' · Recipe Finder';
}
function chips() {
  return state.pantry.map((name,i)=>`<button class="chip" type="button" data-action="remove-ingredient" data-id="${i}"
    aria-label="Remove ${esc(name)}">${esc(name)}${icon('x',14)}</button>`).join('');
}
function options(values,selected) {
  return values.map(([value,label])=>`<option value="${esc(value)}" ${String(selected)===String(value)?'selected':''}>${esc(label)}</option>`).join('');
}
function setPantry(raw,replace=false) {
  const newList=Kitchen.parse((replace?'':state.pantry.join(',')+',')+raw);
  if (newList.length>30 || newList.some(x=>x.length>60)) return 'Use up to 30 ingredients of 60 characters each.';
  state.pantry=newList;
  if(!state.pantry.length) f.only=false;
  save();
  return '';
}
function ingredientHint() {
  if (window.innerWidth < 1150) return state.pantry.length ? 'Add ingredients' : 'Tomato, rice, …';
  return state.pantry.length ? 'Add more ingredients…' : 'Enter ingredients, separated by commas';
}
window.addEventListener('resize',()=>{
  const field=$('#ingredients');
  if(field) field.placeholder=ingredientHint();
});
function discover() {
  const quick = ['Tomato','Rice','Paneer','Eggs','Potato'].filter(x=>!Kitchen.have(state.pantry,x));
  main.innerHTML=`
    <section class="hero" aria-label="Find recipes">
      <div class="hero-copy">
        <h1>Your ingredients,<br><em>tonight’s dinner.</em></h1>
        <p>Tell us what you have and we’ll find recipes to match.</p>
        <form id="search" class="searchbox">
          ${icon('search',21)}
          <input aria-label="Ingredients" id="ingredients" autocomplete="off" list="suggestions"
            placeholder="${ingredientHint()}" maxlength="1800">
          <datalist id="suggestions">${[...new Set(recipes.flatMap(r=>r.ingredients.map(i=>i.name)))].sort()
            .map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
          <button class="primary">Find recipes ${icon('arrow-right',17)}</button>
        </form>
        <div class="quick">${state.pantry.length ? chips()+btn('clear-pantry','Clear all','','','text-link') :
             '<span>Try</span>'+quick.slice(0,4).map(x=>btn('add-ingredient',x,'plus',x,'chip suggestion')).join('')}</div>
        <div class="error" id="search-error" role="alert"></div>
      </div>
      <button class="featured" data-action="recipe" data-id="12">${icon('utensils',15)} Basil Pesto Penne ${icon('arrow-right',16)}</button>
    </section>
    <section id="collection">
      <div class="section-heading"><h2>${state.pantry.length?'Pantry matches':'Explore recipes'} <span id="result-count"></span></h2>
        <div class="row">
          ${onlineEnabled&&state.pantry.length ? btn('online','Search online','globe','','secondary'):''}
          <label class="sort">${icon('list-filter',17)}
            <select aria-label="Sort recipes" data-filter="sort">${options([['match',state.pantry.length?'Best match':'Featured'],['time','Quickest first'],['name','Name A–Z']],f.sort)}</select>
          </label>
        </div>
      </div>
      <div class="filters">
        <div class="row categories">
          ${[['','All recipes',''],['Vegetarian','Vegetarian','leaf'],['Vegan','Vegan','sprout'],
            ['Non-vegetarian','Non-veg','utensils']].map(([id,name,symbol])=>
            `<button class="pill" data-action="diet" data-id="${id}" aria-pressed="${f.diet===id}">${symbol?icon(symbol,16):''}${name}</button>`).join('')}
        </div>
        <div class="row selects">
          <label class="filter-select">${icon('clock',16)}<select data-filter="minutes" aria-label="Maximum time">
            ${options([[0,'Any time'],[15,'15 min or less'],[30,'30 min or less'],[45,'45 min or less']],f.minutes)}</select></label>
          <label class="filter-select">${icon('globe',16)}<select data-filter="cuisine" aria-label="Cuisine">
            ${options([['','All cuisines'],...[...new Set(recipes.map(r=>r.cuisine))].sort().map(c=>[c,c])],f.cuisine)}</select></label>
          ${btn('filters','More filters','sliders-horizontal','','icon-btn border '+(f.q||f.only||f.diet==='Contains egg'?'active':''))}
        </div>
      </div>
      <div id="results"></div>
    </section>`;
  results();
}
function favourite(r) {
  const selected=state.saved.includes(r.id);
  return `<button class="heart icon-btn" data-action="save" data-id="${esc(r.id)}"
    aria-label="${selected?'Unsave':'Save'} ${esc(r.title)}" aria-pressed="${selected}">${icon('heart',20)}</button>`;
}
function card({recipe:r,missing,hits}) {
  const label=state.pantry.length ? (missing.length ? `${hits} of ${r.ingredients.length} on hand` : 'Ready to cook') : '';
  return `<article class="card">
    <button type="button" class="open-card" data-action="recipe" data-id="${esc(r.id)}" aria-label="View ${esc(r.title)}">
      <span class="photo"><img src="${esc(r.image)}" alt="" loading="lazy">
        <span class="duration">${icon('clock',14)}${time(r.minutes)}</span></span>
      <span class="body">
        <span class="meta">${esc(r.cuisine)}<i></i>${esc(r.diet)}</span>
        <strong>${esc(r.title)}</strong>
        ${label?`<span class="match">${icon(missing.length?'refrigerator':'circle-check',15)}${label}</span>`:''}
      </span>
    </button>${favourite(r)}
    <div class="card-foot">
      <span>${icon('utensils',15)}${num(r.servings,'serving')}</span>
      ${btn('plan-recipe','Plan','plus',r.id,'text-link')}
    </div>
  </article>`;
}
function results() {
  const rows = Kitchen.search(recipes,state.pantry,f);
  $('#result-count').textContent=rows.length;
  const advanced=[f.q?'Name contains “'+esc(f.q)+'”':'',f.only?'Ready to cook':'',f.diet==='Contains egg'?'Contains egg':''].filter(Boolean);
  $('#results').innerHTML=(advanced.length ? `<div class="row advanced">${advanced.join(' · ')}${btn('reset','Reset filters','x','','text-link')}</div>`:'')+
    (rows.length?`<div class="grid">${rows.map(card).join('')}</div>`:
      empty('search','No recipes match yet','Try fewer filters or another ingredient.',
        btn('reset','Reset filters','','','secondary')+(state.pantry.length?btn('clear-pantry','Clear pantry','','','secondary'):'')));
}
function saved() {
  const rows=state.saved.map(byId).filter(Boolean).map(r=>Kitchen.match(r,state.pantry));
  return `<div class="page-heading"><div><h1>Saved recipes</h1><p>Keep favourites handy on this device.</p></div>${browse}</div>`+
    (rows.length?`<div class="grid">${rows.map(card).join('')}</div>`:
      empty('heart','Your cookbook is empty','Tap the heart on a recipe to save it here.',browse));
}
function heading(title,caption) {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${caption}</p></div>
    <div class="week-nav">${btn('week-back','Previous week','chevron-left','','icon-btn border')}
    <b>${weekLabel()}</b>${btn('week-next','Next week','chevron-right','','icon-btn border')}
    ${weekOffset?btn('today','This week','','','text-link'):''}</div></div>`;
}
function plansThisWeek() {
  const dates=days().map(Kitchen.dayKey);
  return state.meals.filter(m=>dates.includes(m.date)&&byId(m.id));
}
const slots=['Breakfast','Lunch','Dinner'];
function planner() {
  const plans=plansThisWeek();
  return heading('Meal plan','Choose a day and meal, then pick a recipe.')+
    `<div class="plan-card">${days().map(day=>{
      const date=Kitchen.dayKey(day);
      return `<section class="plan-row ${date===Kitchen.dayKey(new Date())?'today':''}">
        <h3>${pretty(day,{weekday:'short'})}<small>${pretty(day)}</small></h3>
        ${slots.map(slot=>{
          const entry=plans.find(m=>m.date===date && m.slot===slot);
          const id=date+'|'+slot;
          if(!entry) return btn('pick',slot,'plus',id,'pick');
          const r=byId(entry.id);
          return `<div class="planned">
            <button data-action="recipe" data-id="${esc(r.id)}" data-servings="${entry.servings}" class="mini-dish">
              <img src="${esc(r.image)}" alt=""><span><small>${slot} · ${num(entry.servings,'serving')}</small>${esc(r.title)}</span>
            </button>
            ${btn('unplan','Remove '+slot+' on '+date,'x',id,'icon-btn')}
          </div>`;
        }).join('')}</section>`;
    }).join('')}</div><div class="strip"><b>${num(plans.length,'meal')} planned</b>
    <a class="primary" href="#shopping">${icon('shopping-basket')} View shopping list</a></div>`;
}
function basket() {
  const sources=[...plansThisWeek(),...state.extras].map(x=>({...x,recipe:byId(x.id)})).filter(x=>x.recipe);
  return Kitchen.groceries(sources,state.pantry);
}
function itemKey(row) { return Kitchen.dayKey(days()[0])+':'+row.key; }
function shopping() {
  const rows=basket();
  const plans=plansThisWeek();
  const completed=rows.filter(i=>state.checked.includes(itemKey(i))).length;
  return heading('Shopping list','Ingredients for this week’s plan and any extra recipes. Pantry items are excluded.')+`
    <div class="shopping-grid">
      <section class="panel">
        <div class="strip"><h2>Groceries</h2><span>${completed} of ${rows.length} checked</span></div>
        ${rows.length ? rows.map((row,i)=>`<label class="grocery">
          <input type="checkbox" data-check="${i}" ${state.checked.includes(itemKey(row))?'checked':''}>
          <span>${esc(row.name)}<small>${row.sources.map(esc).join(' · ')}</small></span><b>${esc(Kitchen.quantity(row.amount,row.unit))}</b></label>`).join('')+
          `<div class="strip">${btn('uncheck','Uncheck all','rotate-ccw','','text-link')}
            ${btn('download','Download list','download','','secondary')}</div>`:
          empty('shopping-basket',plans.length+state.extras.length?'You have everything on the list':'Your list is empty',
            'Add a meal or use “Add to list” in a recipe.',browse)}
      </section>
      <aside class="panel"><h3>From the meal plan</h3><p>${num(plans.length,'meal')} this week</p>
        <a class="text-link" href="#plan">Edit meal plan ${icon('arrow-right',15)}</a>
        <hr><h3>Extra recipes</h3>
        <p>Extras stay on every week’s list until removed.</p>
        ${state.extras.map(x=>`<div class="strip extra"><span>${esc(byId(x.id)?.title)}<small>${num(x.servings,'serving')}</small></span>
          ${btn('remove-extra','Remove '+byId(x.id)?.title,'trash-2',x.id,'icon-btn')}</div>`).join('')}
        <hr><h3>In your pantry</h3><p>${state.pantry.map(esc).join(', ')||'No ingredients added.'}</p>
        ${btn('pantry','Edit pantry','refrigerator','','text-link')}
      </aside>
    </div>`;
}
function download() {
  const body=['Recipe Finder · '+weekLabel(),'',...basket().map(row=>
    (state.checked.includes(itemKey(row))?'[x] ':'[ ] ')+row.name+' — '+Kitchen.quantity(row.amount,row.unit))];
  const url=URL.createObjectURL(new Blob([body.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url; a.download='groceries-'+Kitchen.dayKey(days()[0])+'.txt';
  a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function about() {
  return `<article class="panel prose"><h1>About Recipe Finder</h1>
    <p>Recipe Finder began as a project by Manas Ram, Bhanu Teja and Shashikiran. It answers a simple question. What can we cook with the ingredients we already have?</p>
    <h2>How the matches work</h2><p>We rank each dish by the share of listed ingredients in your pantry. If you have three of four ingredients, that recipe ranks ahead of one with four of seven. Water and salt are assumed. Quantities in your pantry are not tracked.</p>
    <p>Ingredient aliases connect names such as capsicum and bell pepper. Rice can match basmati, and pasta can match penne or spaghetti. Check the preparation notes and labels yourself if you need to avoid an ingredient.</p>
    <h2>Where your data lives</h2><p>Saved recipes, pantry items and plans are stored in this browser. They stay local unless you explicitly choose online search, which sends your pantry terms to Spoonacular through the optional server. Opening an online recipe may also load its image from Spoonacular.</p>
    <p>Local dish images are AI-generated illustrations. Recipe times are estimates for the preparation specified.</p>
    ${browse}</article>`;
}
function notes() {
  return `<article class="panel prose"><h1>Kitchen notes</h1>
    <h2>Build a colourful plate</h2><p>Start with what you have. A bowl of rice can become fried rice with peas and carrots, or a side for a pot of rajma. Choose one crunchy topping or a fresh squeeze of lemon to finish.</p>
    <h2>Quick recipes for busy days</h2><p>Chop vegetables while pasta boils. For a ten-minute lunch, toss drained chickpeas with cucumber, tomatoes, lemon and feta.</p>
    ${btn('recipe','Open Greek Chickpea Salad','arrow-right','3','text-link')}
    <h2>Five Indian desserts to try</h2><p>Try cardamom rice kheer, coconut ladoos, carrot halwa, saffron shrikhand or syrup-soaked gulab jamun. For a quick shrikhand, fold sugar and crushed cardamom into thick strained yogurt, then chill.</p>
    <h2>Cook once, plan twice</h2><p>Use one bunch of basil across a pasta dinner and a soup lunch. Add both to your plan before shopping and check which ingredients overlap.</p>
    <a href="#plan" class="text-link">Plan this week ${icon('arrow-right')}</a></article>`;
}
function contact() {
  return `<article class="panel prose"><h1>Contact the team</h1>
    <p>Found a bug or have a recipe idea? Share it on the project’s public GitHub issue tracker. Please leave out personal details and credentials.</p>
    <a href="https://github.com/shashi02-debug/Recipe-Finder/issues/new" target="_blank" rel="noopener noreferrer" class="secondary">Open a GitHub issue ${icon('external-link',16)}</a></article>`;
}

function show(title,html,wide=false) {
  // A response for an older dialog must never replace the current one.
  sequence++;
  dialog.classList.toggle('wide',wide);
  dialog.innerHTML=`<div class="modal-top"><h2 id="modal-title">${esc(title)}</h2>
    ${btn('close','Close','x','','icon-btn')}</div>${html}`;
  if(!dialog.open) dialog.showModal();
  else dialog.querySelector('button').focus();
  dialog.scrollTop=0;
}
function form(title,id,content,action) {
  show(title,`<form id="${id}" class="form">${content}<p class="error" role="alert"></p>
    <button class="primary">${esc(action)}</button></form>`);
}
function settings() {
  form('Preferences','preferences',`
    <label class="check"><input type="checkbox" name="dark" ${state.dark?'checked':''}>Dark mode</label>
    <label>Default servings<select name="servings">${options([[0,'Use recipe servings'],...[1,2,3,4,5,6,8].map(i=>[i,num(i,'person').replace('persons','people')])],state.defaultServings)}</select></label>
    <p>Preferences, favourites and meal plans are stored in this browser.</p>`,'Save preferences');
}
function pantryDialog() {
  form('My pantry','edit-pantry',`<label>Ingredients on hand
    <textarea name="pantry" rows="4" maxlength="1800" placeholder="Tomato, onion, rice">${esc(state.pantry.join(', '))}</textarea></label>
    <p>Separate items with commas. Anything here stays off the shopping list, regardless of quantity.</p>`,'Update pantry');
}
function moreFilters() {
  form('More filters','advanced',`<label>Recipe name<input type="search" name="q" value="${esc(f.q)}" placeholder="e.g. biryani"></label>
    <label>Food preference<select name="diet">${options(['','Vegetarian','Vegan','Non-vegetarian','Contains egg'].map(x=>[x,x||'All recipes']),f.diet)}</select></label>
    <label class="check"><input type="checkbox" name="only" ${f.only?'checked':''} ${state.pantry.length?'':'disabled'}> Only recipes with everything on hand</label>
    ${state.pantry.length?'':'<p>Add ingredients to use the pantry filter.</p>'}
    ${btn('reset','Reset all filters','rotate-ccw','','text-link')}`,'Apply filters');
}
function chooseMeal(slotId) {
  pendingSlot=slotId;
  const [date,slot]=slotId.split('|');
  show('Choose '+slot.toLowerCase(),`<p>${date} · Select a recipe for this meal.</p>
    <div class="choices">${Kitchen.search(all(),[]).map(({recipe:r})=>`<button class="mini-dish" data-action="pick-recipe" data-id="${esc(r.id)}">
      <img src="${esc(r.image)}" alt=""><span>${esc(r.title)}<small>${time(r.minutes)}</small></span>${icon('plus')}</button>`).join('')}</div>`);
}
function planDialog(recipe,servings,slotId='') {
  current={recipe,servings};
  const [date,slot]=slotId.split('|');
  const today=Kitchen.dayKey(new Date());
  const chosen=date || (days().some(d=>Kitchen.dayKey(d)===today)?today:Kitchen.dayKey(days()[0]));
  form('Add to meal plan','schedule',`<div class="mini-dish"><img src="${esc(recipe.image)}" alt=""><b>${esc(recipe.title)}</b></div>
    <label>Date<input name="date" type="date" value="${esc(chosen)}" min="2000-01-01" max="2099-12-31" required></label>
    <label>Meal<select name="slot">${options(slots.map(x=>[x,x]),slot||'Dinner')}</select></label>
    <label>Servings<input name="servings" type="number" min="1" max="24" value="${Math.min(24,servings)}" required></label>
    <p>One recipe per meal. Remove a planned meal before replacing it.</p>`,'Add to plan');
}
function remember(recipe) {
  if(recipe.id.startsWith('online-')&&!byId(recipe.id)) state.online.push(recipe);
}
function ingredientList() {
  const {recipe:r,servings}=current;
  return Kitchen.scale(r,servings).map(i=>{
    const ready=Kitchen.have(state.pantry,i.name);
    return `<li class="ingredient">
      <span>${esc(i.name)}${i.prep?`<small>${esc(i.prep)}</small>`:''}</span>
      <b>${esc(Kitchen.quantity(i.amount,i.unit))}</b>
      ${btn('toggle-have',(ready?'Remove ':'Add ')+i.name+(ready?' from pantry':' to pantry'),ready?'check':'plus',i.name,'icon-btn '+(ready?'on-hand':'border'))}
    </li>`;
  }).join('');
}
function recipeDialog(recipe,servings) {
  current={recipe,servings:Math.min(24,servings||state.defaultServings||recipe.servings)};
  const steps=state.progress[recipe.id]||[];
  show(recipe.title,`<div class="detail">
    <img class="detail-photo" src="${esc(recipe.image)}" alt="${esc(recipe.title)}">
    <div class="detail-summary">
      <div class="meta">${esc(recipe.cuisine)}<i></i>${time(recipe.minutes)}<i></i>${esc(recipe.diet)}</div>
      <p>${esc(recipe.intro)}</p>
      ${recipe.url?.startsWith('https://')?`<a class="text-link" href="${esc(recipe.url)}" rel="noopener noreferrer" target="_blank">${esc(recipe.source)} ${icon('external-link',14)}</a>`:''}
      <div class="row detail-actions">${favourite(recipe)}
        ${recipe.ingredients.length?btn('extra',state.extras.some(x=>x.id===recipe.id)?'Update list':'Add to list','shopping-basket',recipe.id,'secondary'):''}
        ${btn('plan-current','Plan meal','calendar-days',recipe.id,'primary')}</div>
    </div>
    </div>
    <div class="split">
      <div><div class="strip"><h3>Ingredients</h3>
        <div class="stepper">${btn('smaller','Fewer servings','minus','','icon-btn')}<output id="servings">${current.servings}</output>
        ${btn('larger','More servings','plus','','icon-btn')}</div></div>
        <p class="small">Adjust servings above. Tap + to mark an item on hand.</p>
        <ul id="ingredient-list">${ingredientList()||'<li>See the source for ingredients.</li>'}</ul>
      </div>
      <div><div class="strip"><h3>Method</h3>${recipe.steps.length?btn('restart','Reset steps','rotate-ccw','','text-link'):''}</div>
        <div class="steps">${recipe.steps.map((s,i)=>`<label>
          <input type="checkbox" data-step="${i}" ${steps.includes(i)?'checked':''}>
          <span>${i+1}. ${esc(s)}</span></label>`).join('')||'<p>Open the recipe source for the full method.</p>'}</div>
      </div>
    </div>
    <p id="modal-status" role="status"></p>`,true);
}
async function getJSON(url) {
  const res=await fetch(url,{signal:AbortSignal.timeout(11000)});
  if(!res.ok) throw new Error('Unavailable');
  return res.json();
}
async function online(id) {
  show('Spoonacular','<p role="status">Looking up recipes…</p>');
  const token=sequence;
  try {
    const data=await getJSON(id?'/api/online/'+id:'/api/online?ingredients='+encodeURIComponent(state.pantry.join(',')));
    if(token!==sequence||!dialog.open) return;
    if(id) { recipeDialog(data); return; }
    show('Online recipes',`<p>Ingredient matches from Spoonacular. Local filters apply only to your built-in collection.</p>
      <div class="choices">${data.map(r=>`<button class="mini-dish" data-action="online-detail" data-id="${esc(r.id.slice(7))}">
        <img src="${esc(r.image)}" alt=""><span>${esc(r.title)}<small>${r.used} on hand · ${r.missed} missing</small></span>${icon('arrow-right')}</button>`).join('')||'<p>No matches. Try different ingredients.</p>'}</div>`);
  } catch {
    if(token===sequence&&dialog.open) show('Online search unavailable',
      '<p>Try again later or use the built-in recipes. Your pantry and plan are still available.</p>'+btn('close','Back to recipes','','','primary'));
  }
}
function saveMeal(fields) {
  const {recipe}=current;
  const date=fields.get('date'), slot=fields.get('slot');
  if (state.meals.some(x=>x.date===date && x.slot===slot)) return 'This meal already has a recipe. Choose a different slot.';
  remember(recipe);
  state.meals.push({date,slot,id:recipe.id,servings:Number(fields.get('servings'))});
  const monday=Kitchen.week(new Date(date+'T12:00:00'))[0];
  weekOffset=Math.round((monday-Kitchen.week(new Date())[0])/604800000);
  save('Meal added');
  return '';
}
document.addEventListener('submit',event=>{
  event.preventDefault();
  const formEl=event.target;
  const fields=new FormData(formEl);
  let message='';
  switch(formEl.id) {
    case 'search': {
      const raw=$('#ingredients').value;
      if(!Kitchen.parse(raw).length) {
        $('#search-error').textContent='Enter at least one ingredient, such as tomato.';
        $('#ingredients').focus(); return;
      }
      const error=setPantry(raw);
      if(error) { $('#search-error').textContent=error; return; }
      render();
      if (window.innerWidth<700) $('#collection').scrollIntoView();
      return;
    }
    case 'preferences':
      state.dark=fields.has('dark'); state.defaultServings=Number(fields.get('servings')); save('Preferences saved'); break;
    case 'advanced':
      f.q=fields.get('q').trim(); f.only=fields.has('only'); f.diet=fields.get('diet'); break;
    case 'edit-pantry': message=setPantry(fields.get('pantry'),true); break;
    case 'schedule':
      message=saveMeal(fields);
      if(!message) { go('plan'); return; }
      break;
  }
  if(message) { formEl.querySelector('.error').textContent=message; return; }
  dialog.close(); render();
});
document.addEventListener('change',e=>{
  const input=e.target;
  const {filter,check,step}=input.dataset;
  if (filter) {
    f[filter]=filter==='minutes'?Number(input.value):input.value;
    results();
  }
  if(check!==undefined) {
    const id=itemKey(basket()[Number(check)]);
    state.checked=state.checked.filter(i=>i!==id);
    if(input.checked) state.checked.push(id);
    save();
    $('.shopping-grid .strip span').textContent=`${basket().filter(i=>state.checked.includes(itemKey(i))).length} of ${basket().length} checked`;
  }
  if(step!==undefined) {
    const id=current.recipe.id;
    state.progress[id]=(state.progress[id]||[]).filter(n=>n!==Number(step));
    if(input.checked) state.progress[id].push(Number(step));
    save();
  }
});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');
  if(!button) return;
  const {action,id}=button.dataset;
  const r=byId(id) || (current?.recipe.id===id?current.recipe:null);
  switch(action) {
    case 'pantry': pantryDialog(); return;
    case 'close': dialog.close(); return;
    case 'settings': settings(); return;
    case 'filters': moreFilters(); return;
    case 'reset': dialog.close(); f=filters(); break;
    case 'add-ingredient': setPantry(id); break;
    case 'clear-pantry': setPantry('',true); break;
    case 'remove-ingredient': state.pantry.splice(Number(id),1); if(!state.pantry.length)f.only=false; save(); break;
    case 'diet':
      f.diet=id;
      document.querySelectorAll('[data-action="diet"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
      results(); return;
    case 'save': {
      const exists=state.saved.includes(id);
      if(exists) state.saved=state.saved.filter(i=>i!==id);
      else { remember(r); state.saved.unshift(id); }
      save();
      const message=exists?'Removed from saved recipes':'Recipe saved';
      if(dialog.open) {
        button.outerHTML=favourite(r);
        $('#modal-status').textContent=message;
        dialog.querySelector('.heart').focus();
      } else if(!temporary) announce(message);
      render();
      if(!dialog.open) main.querySelector(`[data-action="save"][data-id="${id}"]`)?.focus({preventScroll:true});
      return;
    }
    case 'recipe': recipeDialog(r,Number(button.dataset.servings)); return;
    case 'smaller': case 'larger':
      current.servings=Math.max(1,Math.min(24,current.servings+(action==='smaller'?-1:1)));
      $('#servings').textContent=current.servings;
      $('#ingredient-list').innerHTML=ingredientList(); return;
    case 'toggle-have': {
      if(id.length>60 || Kitchen.parse(id).length!==1) {
        $('#modal-status').textContent='Edit the ingredient name in your pantry to add it.'; return;
      }
      if(Kitchen.have(state.pantry,id)) state.pantry=state.pantry.filter(x=>!Kitchen.have([x],id));
      else if(state.pantry.length>=30){ $('#modal-status').textContent='Pantry is full. Remove an ingredient first.'; return; }
      else state.pantry.push(Kitchen.parse(id)[0]);
      if(!state.pantry.length) f.only=false;
      save(); $('#ingredient-list').innerHTML=ingredientList(); render(); return;
    }
    case 'restart':
      state.progress[current.recipe.id]=[];
      dialog.querySelectorAll('[data-step]').forEach(c=>c.checked=false); save(); return;
    case 'plan-current': planDialog(r,current.servings); return;
    case 'plan-recipe': planDialog(r,state.defaultServings||r.servings); return;
    case 'pick': chooseMeal(id); return;
    case 'pick-recipe': planDialog(r,state.defaultServings||r.servings,pendingSlot); return;
    case 'unplan': {
      const [date,slot]=id.split('|');
      state.meals=state.meals.filter(x=>x.date!==date||x.slot!==slot);
      save('Meal removed'); break;
    }
    case 'week-back': weekOffset--; break;
    case 'week-next': weekOffset++; break;
    case 'today': weekOffset=0; break;
    case 'extra':
      remember(r);
      state.extras=state.extras.filter(x=>x.id!==id);
      state.extras.push({id,servings:current.servings});
      save('Shopping list updated'); go('shopping'); return;
    case 'remove-extra':
      state.extras=state.extras.filter(x=>x.id!==id);
      save('Extra recipe removed'); break;
    case 'uncheck':
      state.checked=state.checked.filter(c=>!c.startsWith(Kitchen.dayKey(days()[0])+':'));save();break;
    case 'download': download(); return;
    case 'online': online(); return;
    case 'online-detail': online(id); return;
    default: return;
  }
  render();
});
$('.skip').addEventListener('click',event=>{
  event.preventDefault(); main.focus(); main.scrollIntoView();
});
window.addEventListener('hashchange',()=>{
  if(dialog.open) dialog.close();
  render(); window.scrollTo(0,0);
});
if(location.hash==='#india') f.cuisine='Indian';
render();
if(location.hash==='#settings') settings();
if(temporary) announce(storageWarning);
if(location.protocol.startsWith('http')) {
  getJSON('/api/status').then(data=>{
    onlineEnabled=data.online===true;
    if(onlineEnabled && $('#ingredients') && state.pantry.length) {
      $('.section-heading .row').insertAdjacentHTML('afterbegin',btn('online','Search online','globe','','secondary'));
    }
  }).catch(()=>{ /* Static hosting supports the full built-in collection. */ });
}
