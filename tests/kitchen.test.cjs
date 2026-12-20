const { test } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const path = require('node:path');
const recipes = require('../assets/recipes.js');
const K = require('../assets/core.js');

test('every built-in recipe has a unique ID, quantities, method and local image',()=>{
  assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
  for(const r of recipes){
    assert.ok(r.title && r.steps.length && r.ingredients.length && r.servings>0 && r.minutes>0);
    assert.ok(existsSync(path.join(__dirname,'..',r.image)));
    assert.ok(r.ingredients.every(i=>i.amount>0 && i.name));
  }
});
test('pantry terms are normalized, deduplicated and matched as whole ingredients',()=>{
  const pantry=K.parse('  CAPsicum, Tomatoes, tomato;bell    pepper\n eggs, chana, ');
  assert.deepEqual(pantry,['bell pepper','tomato','egg','chickpeas']);
  assert.ok(K.have(pantry,'cherry tomatoes'));
  assert.ok(K.have(['pasta'],'penne'));
  assert.ok(!K.have(['egg'],'eggplant'));
  assert.ok(!K.have(['onion'],'spring onion'));
});
test('rank by coverage, include missing ingredients, and narrow to complete matches',()=>{
  const pantry=K.parse('pasta, tomatoes, olive oil, garlic, basil');
  const rows=K.search(recipes,pantry);
  assert.equal(rows[0].recipe.title,'Tomato Basil Spaghetti');
  assert.equal(rows[0].fraction,1);
  assert.ok(rows[1].missing.length>0);
  assert.ok(rows.every((row,i)=>row.hits && (!i||rows[i-1].fraction>=row.fraction)));
  assert.deepEqual(K.search(recipes,pantry,{only:true}),[rows[0]]);
  assert.deepEqual(K.search(recipes,['not an ingredient']),[]);
});
test('time, diet, name and cuisine filters combine, with vegan food included in vegetarian',()=>{
  const rows=K.search(recipes,[],{q:'bAsIL',cuisine:'Italian',minutes:20,diet:'Vegetarian',sort:'time'});
  assert.ok(rows.some(row=>row.recipe.title==='Tomato Basil Spaghetti'));
  assert.ok(rows.every(({recipe:r},i)=>r.minutes<=20 && (!i || r.minutes>=rows[i-1].recipe.minutes)));
  assert.deepEqual(K.search(recipes,[],{diet:'Vegetarian',q:'egg toast'}),[]);
});
test('serving changes scale amounts without modifying recipes',()=>{
  assert.equal(K.scale(recipes[0],3)[0].amount,300);
  assert.equal(recipes[0].ingredients[0].amount,200);
  assert.equal(K.quantity(0.333333,'cup'),'0.33 cup');
  assert.equal(K.quantity(null,''),'as needed');
});
test('the weekly list scales each meal, excludes pantry and tracks sources',()=>{
  const meals=[{recipe:recipes[0],servings:4},{recipe:recipes[1],servings:2}];
  const items=K.groceries(meals,['garlic']);
  assert.ok(!items.some(i=>i.name==='Garlic'));
  const tomatoes=items.find(i=>i.name==='Tomato');
  assert.equal(tomatoes.amount,9);
  assert.equal(tomatoes.sources.length,2);
  assert.notEqual(tomatoes.key,K.groceries(meals.slice(0,1),[]).find(i=>i.name==='Tomato').key);
});
test('only compatible measures merge and unmeasured quantities stay separate',()=>{
  const ingredients=[[1,'tbsp'],[3,'tsp'],[1,'kg'],[50,'g'],[null,''],[1,'cup']]
    .map(([amount,unit])=>({name:'Flour',unit,amount}));
  const rows=K.groceries([{recipe:{ingredients,title:'Bread',servings:1},servings:1}],[]);
  assert.deepEqual(rows.map(i=>[i.amount,i.unit]),[[2,'tbsp'],[1050,'g'],[null,''],[1,'cup']]);
});
test('local calendar weeks start Monday across a year boundary',()=>{
  const start=new Date(2027,0,3,0,5);
  const days=K.week(start).map(K.dayKey);
  assert.equal(days.length,7);
  assert.equal(days[0],'2026-12-28');
  assert.equal(days[6],'2027-01-03');
  assert.equal(K.dayKey(K.week(start,1)[0]),'2027-01-04');
  assert.equal(K.dayKey(start),'2027-01-03');
});
