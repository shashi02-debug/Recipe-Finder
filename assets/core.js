// Pure functions shared by the browser, the search API and the Node tests.
const Kitchen = (() => {
  const aliases = new Map(Object.entries({
    tomatoes:'tomato', onions:'onion', potatoes:'potato', eggs:'egg', bananas:'banana',
    strawberries:'strawberry', carrots:'carrot', avocados:'avocado', lemons:'lemon',
    'spring onions':'spring onion', 'green onions':'spring onion', scallions:'spring onion',
    'bell peppers':'bell pepper', capsicum:'bell pepper', cilantro:'coriander', 'coriander leaves':'coriander',
    'mint leaves':'mint', 'garlic cloves':'garlic', 'olive oil':'olive oil', 'red onion':'onion',
    'basmati':'basmati rice', 'cherry tomatoes':'tomato','cherry tomato':'tomato', curd:'yogurt', yoghurt:'yogurt',
    rajma:'kidney beans', 'red kidney beans':'kidney beans', chana:'chickpeas', chole:'chickpeas',
    aloo:'potato', jeera:'cumin seeds', 'flattened rice':'poha', 'rolled oats':'oats',
    'chickpea':'chickpeas', 'green peas':'peas','soy':'soy sauce','chili sauce':'chilli sauce',
    'oat':'oats','corn starch':'cornflour',cornstarch:'cornflour', 'basil leaves':'basil'
  }));
  function normal(value) {
    const key = String(value).trim().toLowerCase().replace(/\s+/g,' ');
    return aliases.get(key) || key;
  }
  function parse(raw) {
    return [...new Set(raw.split(/[,;\n]/).map(normal).filter(Boolean))];
  }
  function have(pantry, name) {
    const ingredient = normal(name);
    return pantry.includes(ingredient)
      || (ingredient === 'rice' && pantry.includes('basmati rice'))
      || (ingredient === 'basmati rice' && pantry.includes('rice'))
      || (['penne','spaghetti'].includes(ingredient) && pantry.includes('pasta'));
  }
  function match(recipe, pantry) {
    const missing = recipe.ingredients.filter(i => !have(pantry,i.name));
    const hits = recipe.ingredients.length - missing.length;
    return {recipe, missing, hits, fraction: hits / (recipe.ingredients.length || 1)};
  }
  function search(collection, pantry = [], filters = {}) {
    const {diet='', minutes=0, cuisine='', only=false, q='', sort='match'} = filters;
    const rows = collection.map(r=>match(r,pantry)).filter(({recipe:r,missing,hits}) =>
      (!pantry.length || hits > 0) && (!only || missing.length === 0)
      && (!diet || r.diet === diet || (diet === 'Vegetarian' && r.diet === 'Vegan'))
      && (!minutes || (r.minutes > 0 && r.minutes <= minutes))
      && (!cuisine || r.cuisine === cuisine)
      && (!q || r.title.toLowerCase().includes(q.toLowerCase().trim())));
    if (sort === 'time') return rows.sort((a,b)=>(a.recipe.minutes||Infinity)-(b.recipe.minutes||Infinity));
    if (sort === 'name') return rows.sort((a,b)=>a.recipe.title.localeCompare(b.recipe.title));
    return rows.sort((a,b)=>b.fraction-a.fraction || b.hits-a.hits);
  }

  function scale(recipe, servings) {
    return recipe.ingredients.map(i=>({...i, amount: i.amount == null ? null : i.amount * servings / recipe.servings}));
  }
  function quantity(amount, unit) {
    if (amount == null) return 'as needed';
    const shown = Number(amount.toFixed(2)) || '<0.01';
    return [shown, unit].filter(Boolean).join(' ');
  }
  const conversions = {clove:['cloves',1],leaf:['leaves',1], tbsp:['tsp',3], kg:['g',1000], l:['ml',1000]};
  function groceries(entries, pantry) {
    const totals = new Map();
    for (const {recipe, servings} of entries) {
      for (const i of scale(recipe, servings)) {
        if (have(pantry,i.name)) continue;
        const [unit,factor] = Object.hasOwn(conversions,i.unit) ? conversions[i.unit] : [i.unit,1];
        const key = JSON.stringify([normal(i.name),unit,i.amount == null]);
        if (!totals.has(key)) totals.set(key,{name:i.name,unit,amount:i.amount == null ? null : 0,sources:new Set()});
        const item = totals.get(key);
        if (i.amount != null) item.amount += i.amount * factor;
        item.sources.add(recipe.title);
      }
    }
    return [...totals.values()].map(item=>{
      const key = JSON.stringify([normal(item.name),item.unit,item.amount?.toFixed(5)]);
      if (item.unit==='tsp' && item.amount >= 3 && item.amount % 3 === 0) {
        item.unit='tbsp'; item.amount/=3;
      }
      return {...item,key,sources:[...item.sources]};
    }).sort((a,b)=>a.name.localeCompare(b.name));
  }
  // These are local calendar dates. Converting to UTC would shift days near midnight.
  function dayKey(d) {
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function week(start, offset=0) {
    const d = new Date(start);
    d.setHours(12,0,0,0);
    d.setDate(d.getDate() - (d.getDay()+6)%7 + offset*7);
    return Array.from({length:7},(_,i)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+i,12));
  }
  return {normal, parse, have, match, search, scale, quantity, groceries, dayKey, week};
})();
if (typeof module !== 'undefined') module.exports = Kitchen;
