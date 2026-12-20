import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import recipes from './assets/recipes.js';
import kitchen from './assets/core.js';

const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain'};
const allowed = /^\/(?:index\.html|NOTICE\.txt|assets\/(?:[a-z-]+\.(?:js|css|svg|webp)|food\/\d+\.webp|fonts\/[a-z]+\.woff2))$/;
const MAX_RESULTS = 12;
function json(res, code, data) {
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
function text(value, limit=200) {
  return String(value || '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,limit);
}
function sourceURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}
function shape(item, detail) {
  const id = Number(item.id);
  if (!Number.isSafeInteger(id) || id < 1 || !item.title) throw Error('Invalid provider result');
  const recipe = {id:'online-'+id,title:text(item.title),image:`https://img.spoonacular.com/recipes/${id}-556x370.jpg`};
  if (!detail) return {...recipe,missed:Number(item.missedIngredientCount)||0,used:Number(item.usedIngredientCount)||0};
  const steps = (item.analyzedInstructions || []).flatMap(section =>
    (section.steps || []).map(row => text(row.step,1500))).filter(Boolean);
  if (!steps.length && item.instructions) steps.push(text(item.instructions,5000));
  const ingredients = (item.extendedIngredients || []).map(i=>({
    name:text(i.nameClean || i.name || i.originalName), unit:text(i.unit,50),
    amount: Number.isFinite(i.amount) && i.amount > 0 ? i.amount : null, prep:''
  })).filter(i=>i.name);
  return {...recipe, cuisine:text(item.cuisines?.[0]) || 'Online',
    diet:item.vegan?'Vegan':item.vegetarian?'Vegetarian':'Unspecified',
    minutes:Math.max(0,Number(item.readyInMinutes)||0),servings:Math.max(1,Number(item.servings)||1),
    intro:'Provided by Spoonacular',source:text(item.sourceName)||'Spoonacular',
    url:sourceURL(item.sourceUrl) || sourceURL(item.spoonacularSourceUrl) || 'https://spoonacular.com',
    steps,ingredients};
}

// The server only talks to the two fixed provider routes below. It never sends its key to a client.
export function createApp({key=process.env.SPOONACULAR_API_KEY,request=fetch}={}) {
  let budget=30;
  let resetAt=Date.now()+60_000;
  const pending = new Map();
  async function online(res,path,params,detail) {
    if (!key) return json(res,503,{error:'Online search is off. Try the local collection.'});
    const url=new URL('https://api.spoonacular.com/recipes/'+path);
    url.search=new URLSearchParams(params);
    if (Date.now() >= resetAt) { budget=30; resetAt=Date.now()+60_000; }
    if (!pending.has(url.href)) {
      if (!budget) return json(res,429,{error:'Too many online requests. Try again in a minute.'});
      budget--;
      const task = (async()=>{
        const upstream = await request(url,{headers:{'x-api-key':key},signal:AbortSignal.timeout(8000),redirect:'error'});
        if (!upstream.ok) throw Error('Provider failed');
        const data=await upstream.json();
        return detail ? shape(data,true) : data.slice(0,MAX_RESULTS).map(row=>shape(row,false));
      })().finally(()=>pending.delete(url.href));
      pending.set(url.href,task);
    }
    try { return json(res,200,await pending.get(url.href)); }
    catch { return json(res,502,{error:'Online recipes are unavailable. Your local collection is still available.'}); }
  }
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https://img.spoonacular.com; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      if (req.method!=='GET') return json(res,405,{error:'Use GET.'});
      const {pathname,searchParams:params}=new URL(req.url,'http://localhost');
      if (pathname==='/api/status') return json(res,200,{online:Boolean(key),recipes:recipes.length});
      const pantry=kitchen.parse(params.get('ingredients') || '');
      if (pantry.length>30 || pantry.some(x=>x.length>60)) return json(res,400,{error:'Limit the pantry to 30 ingredients of up to 60 characters each.'});
      if (pathname==='/api/recipes') {
        const minutes=Number(params.get('minutes')||0);
        if (!Number.isInteger(minutes) || minutes<0) return json(res,400,{error:'Invalid time limit.'});
        return json(res,200,kitchen.search(recipes,pantry,{q:params.get('q'),diet:params.get('diet'),
          cuisine:params.get('cuisine'),sort:params.get('sort'),minutes,only:params.get('only')==='true'}));
      }
      if (/^\/api\/recipes\/\d+$/.test(pathname)) {
        const recipe=recipes.find(r=>r.id===pathname.split('/').at(-1));
        return recipe?json(res,200,recipe):json(res,404,{error:'Unknown recipe.'});
      }
      if (pathname==='/api/online') {
        if (!pantry.length) return json(res,400,{error:'Enter at least one ingredient.'});
        return online(res,'findByIngredients',{ingredients:pantry.join(','),number:MAX_RESULTS,ranking:2},false);
      }
      const match=pathname.match(/^\/api\/online\/([1-9]\d{0,9})$/);
      if (match) return online(res,match[1]+'/information',{includeNutrition:false},true);
      // Keep the original project bookmarks working when running the server.
      const oldPage=pathname.match(/^\/recipe%20finder%20final\/recipe%20finder\/(index|about|recipes|blog|settings|contact)\.html$/);
      if (oldPage) {
        const page=({index:'discover',recipes:'india',blog:'notes'})[oldPage[1]] || oldPage[1];
        res.writeHead(302,{Location:'/#'+page});
        return res.end();
      }
      const path=pathname==='/'?'/index.html':pathname;
      if (!allowed.test(path)) return json(res,404,{error:'Not found.'});
      const bytes=await readFile(new URL('.'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(path)]});
      res.end(bytes);
    } catch (e) { json(res,e.code==='ENOENT'?404:400,{error:'Request unavailable.'}); }
  });
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||3000);
  const host=process.env.HOST || '127.0.0.1';
  createApp().listen(port,host,()=>console.log(`Recipe Finder is running at http://${host}:${port}`));
}
