const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

async function start(t,options={}) {
  const {createApp}=await import('../server.mjs');
  const app=createApp({key:'',...options}).listen(0,'127.0.0.1');
  await once(app,'listening');
  t.after(()=>new Promise(resolve=>app.close(resolve)));
  return (route,init)=>fetch('http://127.0.0.1:'+app.address().port+route,init);
}
test('local API works without a key and shares browser search behaviour',async t=>{
  const get=await start(t);
  assert.deepEqual(await (await get('/api/status')).json(),{online:false,recipes:16});
  const rows=await (await get('/api/recipes?ingredients=tomatoes,pasta&minutes=20&q=spagheTTi')).json();
  assert.equal(rows.length,1);
  assert.equal(rows[0].hits,2);
  assert.equal((await (await get('/api/recipes/0')).json()).title,'Paneer Butter Masala');
  assert.equal((await get('/api/online?ingredients=rice')).status,503);
});
test('only web assets are served and original links redirect',async t=>{
  const get=await start(t);
  for(const file of ['/','/assets/food/1.webp','/assets/core.js','/assets/fonts/italic.woff2'])
    assert.equal((await get(file)).status,200,file);
  for(const file of ['/.env','/.env.example','/.git/config','/server.mjs','/package.json','/tests/api.test.cjs'])
    assert.equal((await get(file)).status,404,file);
  const old=await get('/recipe%20finder%20final/recipe%20finder/blog.html',{redirect:'manual'});
  assert.equal(old.headers.get('location'),'/#notes');
});
test('bad inputs fail before contacting the provider',async t=>{
  const get=await start(t);
  for(const path of ['/api/recipes?minutes=-1','/api/recipes?minutes=x','/api/online?ingredients=',
      '/api/online?ingredients='+'a'.repeat(61),'/api/recipes?ingredients='+Array.from({length:31},(_,i)=>i).join(',')])
    assert.equal((await get(path)).status,400);
  assert.equal((await get('/api/recipes/999')).status,404);
  assert.equal((await get('/api/recipes',{method:'POST'})).status,405);
});
test('provider calls use a server header, merge identical requests and return selected fields',async t=>{
  let calls=0;
  const key='mock-only';
  const get=await start(t,{key,request:async (url,opts)=>{
    calls++;
    assert.equal(url.origin,'https://api.spoonacular.com');
    assert.equal(url.pathname,'/recipes/findByIngredients');
    assert.equal(url.searchParams.get('ingredients'),'bell pepper');
    assert.ok(!url.href.includes(key));
    assert.equal(opts.headers['x-api-key'],key);
    await delay(100);
    return Response.json([{id:77,title:'<b>Peppers</b>',usedIngredientCount:1,missedIngredientCount:2,private:key}]);
  }});
  assert.deepEqual(await (await get('/api/status')).json(),{online:true,recipes:16});
  const results=await Promise.all(['capsicum','bell%20pepper'].map(async term=>
    (await get('/api/online?ingredients='+term)).json()));
  assert.equal(calls,1);
  assert.deepEqual(results[0],results[1]);
  assert.equal(results[0][0].title,'Peppers');
  assert.equal(results[0][0].used,1);
  assert.ok(!JSON.stringify(results).includes(key));
});
test('online detail includes safe attribution, ingredients and steps',async t=>{
  const get=await start(t,{key:'mock-only',request:async url=>{
    assert.equal(url.pathname,'/recipes/77/information');
    return Response.json({id:77,title:'Peppers',sourceUrl:'javascript:bad',spoonacularSourceUrl:'https://spoonacular.com/dish',
      extendedIngredients:[{name:'capsicum',amount:2}],analyzedInstructions:[{steps:[{step:'<b>Slice</b> peppers.'}]}]});
  }});
  const dish=await (await get('/api/online/77')).json();
  assert.equal(dish.url,'https://spoonacular.com/dish');
  assert.equal(dish.ingredients[0].amount,2);
  assert.deepEqual(dish.steps,['Slice peppers.']);
});
test('provider errors are redacted and the online request budget is enforced',async t=>{
  const get=await start(t,{key:'mock-only',request:async()=>{throw Error('private upstream error');}});
  for(let i=0;i<30;i++) {
    const response=await get('/api/online/77');
    assert.equal(response.status,502);
    assert.doesNotMatch(await response.text(),/private upstream error|mock-only/);
  }
  assert.equal((await get('/api/online/77')).status,429);
  assert.equal((await get('/api/recipes')).status,200);
});
