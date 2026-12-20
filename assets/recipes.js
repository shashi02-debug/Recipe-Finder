// Ingredient amounts refer to base servings. Keep quantities numeric for scaling.
const recipes = (() => {
  function dish(id, title, cuisine, diet, minutes, servings, intro, ingredients, steps) {
    return {
      id: String(id), title, cuisine, diet, minutes, servings, intro, steps,
      image: 'assets/food/' + id + '.webp',
      ingredients: ingredients.map(([name, amount, unit = '', prep = '']) => ({name, amount, unit, prep}))
    };
  }

  return [
    dish(0, 'Paneer Butter Masala', 'Indian', 'Vegetarian', 30, 2,
      'Soft paneer in a smooth tomato and cashew sauce, finished with a little cream.',
      [['Paneer',200,'g','cubed'],['Tomato',3,'','chopped'],['Onion',1],['Cashews',25,'g'],
       ['Butter',2,'tbsp'],['Ginger',1,'tsp','grated'],['Garlic',2,'cloves'],['Garam masala',1,'tsp'],['Cream',2,'tbsp']],
      ['Melt half the butter and soften the sliced onion, garlic and ginger for 5 minutes.',
       'Add tomatoes, cashews and a splash of water. Cover and simmer until very soft, about 10 minutes.',
       'Let the mixture cool a little. Blend to a smooth sauce with enough water to loosen it.',
       'Return to the pan with the remaining butter and garam masala. Season, fold in the paneer and simmer for 4 minutes. Finish with cream.']),

    dish(1, 'Tomato Basil Spaghetti', 'Italian', 'Vegan', 20, 2,
      'Juicy tomatoes and starchy pasta water make a silky sauce in one pan.',
      [['Spaghetti',180,'g','egg-free'],['Tomato',3,'','ripe'],['Garlic',3,'cloves'],['Basil',12,'leaves'],['Olive oil',2,'tbsp']],
      ['Boil the spaghetti in salted water according to the packet. Save a mug of pasta water before draining.',
       'Meanwhile, warm the olive oil and sliced garlic until fragrant. Stir in the chopped tomatoes and a pinch of salt.',
       'Crush the softened tomatoes after 8 minutes. Toss in the pasta, adding a little reserved water until glossy. Tear over the basil.']),

    dish(2, 'Chicken Biryani', 'Indian', 'Non-vegetarian', 45, 4,
      'A quick dum-style biryani with fragrant basmati, mint and already cooked chicken.',
      [['Basmati rice',300,'g'],['Chicken',400,'g','fully cooked, boneless'],['Onion',2,'','thinly sliced'],
       ['Yogurt',100,'g'],['Tomato',2],['Ginger',2,'tsp','grated'],['Garlic',4,'cloves'],
       ['Biryani masala',2,'tbsp'],['Ghee',2,'tbsp'],['Mint',16,'leaves']],
      ['Rinse the rice. Boil in plenty of salted water until the grains still have a firm centre, then drain.',
       'Brown the onions in ghee and set half aside. Add grated ginger, crushed garlic, chopped tomatoes and biryani masala to the pan.',
       'Lower the heat. Stir in yogurt and the fully cooked chicken. Simmer until the sauce thickens.',
       'Layer the rice, mint and reserved onions over the chicken. Sprinkle with a little water, cover tightly and steam over low heat for 15 minutes, until the rice is tender and the filling is hot throughout. Rest for 5 minutes.']),

    dish(3, 'Greek Chickpea Salad', 'Mediterranean', 'Vegetarian', 10, 2,
      'Crisp cucumber, lemon and creamy chickpeas with a salty crumble of feta.',
      [['Chickpeas',240,'g','cooked, drained'],['Cucumber',1],['Tomato',2],['Onion',0.5],['Feta',60,'g','vegetarian'],['Lemon',1],['Olive oil',2,'tbsp']],
      ['Dice the cucumber and tomatoes. Slice the onion finely and toss with the chickpeas.',
       'Whisk lemon juice, oil and a little salt. Fold through the salad.',
       'Crumble the feta on top and leave for 5 minutes before serving.']),

    dish(4, 'Chilli Paneer', 'Indo-Chinese', 'Vegetarian', 25, 2,
      'Golden paneer and crunchy capsicum tossed in a tangy chilli glaze.',
      [['Paneer',200,'g'],['Bell pepper',1],['Onion',1],['Garlic',3,'cloves'],['Ginger',1,'tsp','minced'],
       ['Cornflour',2,'tbsp'],['Soy sauce',1,'tbsp'],['Chilli sauce',1,'tbsp'],['Vinegar',1,'tsp'],['Oil',1,'tbsp']],
      ['Cut paneer into cubes. Dust with half the cornflour, pan-fry in oil until golden and set aside.',
       'Stir-fry ginger, chopped garlic, onion wedges and diced pepper in the same pan for 3 minutes.',
       'Mix the remaining cornflour with cold water, soy sauce, chilli sauce and vinegar. Pour into the pan.',
       'Stir until glossy. Toss the paneer through the glaze and serve immediately.']),

    dish(5, 'Jeera Aloo', 'Indian', 'Vegan', 25, 2,
      'Crisp potato edges, toasted cumin and a bright squeeze of lemon.',
      [['Potato',400,'g'],['Cumin seeds',1,'tsp'],['Turmeric',0.5,'tsp'],['Oil',1,'tbsp'],['Lemon',0.5],['Coriander',2,'tbsp','chopped']],
      ['Cut potatoes into small cubes. Simmer in lightly salted water until just tender, then drain and let the steam escape.',
       'Heat the oil, let the cumin sizzle and add turmeric. Toss in the potatoes and season.',
       'Fry for 8 minutes, turning occasionally so the edges crisp up. Finish with lemon juice and coriander.']),

    dish(6, 'Banana Oat Pancakes', 'American', 'Vegetarian', 15, 2,
      'A blender batter made with a ripe banana, oats and milk.',
      [['Banana',2],['Oats',100,'g'],['Milk',120,'ml'],['Baking powder',1,'tsp'],['Butter',1,'tbsp'],['Maple syrup',1,'tbsp']],
      ['Blend half the banana with oats, milk and baking powder until smooth. Rest for 3 minutes.',
       'Warm a buttered nonstick pan. Spoon in small rounds and cook until bubbles appear and the edges set.',
       'Flip and cook until golden and set in the middle. Serve with the remaining banana sliced over the stack and a drizzle of syrup.']),

    dish(7, 'Vegetable Fried Rice', 'Indo-Chinese', 'Vegan', 15, 2,
      'A hot wok and ready-cooked rice give the grains a lightly toasted finish.',
      [['Rice',320,'g','cooked'],['Carrot',1],['Peas',60,'g'],['Spring onion',2],['Garlic',2,'cloves'],['Soy sauce',1,'tbsp'],['Oil',1,'tbsp']],
      ['Separate the cooked rice grains. Dice the carrot and slice the spring onions, keeping the greens aside.',
       'Heat the oil in a wide pan. Stir-fry minced garlic, carrot, peas and onion whites until tender-crisp.',
       'Add the rice and toss over high heat until hot throughout. Stir in soy sauce and finish with the onion greens.']),

    dish(8, 'Masala Dosa', 'Indian', 'Vegan', 30, 2,
      'A thin, crisp dosa wrapped around a mild potato and curry leaf filling.',
      [['Dosa batter',350,'ml','fermented'],['Potato',300,'g'],['Onion',1],['Mustard seeds',1,'tsp'],['Curry leaves',8,'leaves'],['Turmeric',0.5,'tsp'],['Oil',2,'tbsp']],
      ['Boil diced potatoes until soft, drain and roughly mash.',
       'Heat half the oil. Let the mustard seeds pop, then add curry leaves, sliced onion and turmeric. Soften for 4 minutes.',
       'Fold in the potatoes, season and loosen with a little water. Set aside.',
       'On a warm flat pan, spread a ladle of batter in thin circles. Drizzle oil at the edge. Once golden underneath and cooked through, fill with potatoes, fold and repeat.']),

    dish(9, 'Veg Manchurian', 'Indo-Chinese', 'Vegan', 35, 3,
      'Cabbage and carrot dumplings in a peppery garlic and soy glaze.',
      [['Cabbage',200,'g','shredded'],['Carrot',1,'','grated'],['Flour',3,'tbsp'],['Cornflour',3,'tbsp'],
       ['Garlic',4,'cloves'],['Ginger',1,'tsp','grated'],['Soy sauce',2,'tbsp'],['Chilli sauce',1,'tbsp'],
       ['Vinegar',1,'tsp'],['Spring onion',2],['Oil',3,'tbsp']],
      ['Salt the cabbage and carrot lightly and squeeze out excess moisture. Mix with flour and two thirds of the cornflour.',
       'Shape into small balls. Shallow-fry in batches, turning often, until deep golden and cooked through. Set aside.',
       'In the remaining oil, stir-fry ginger, chopped garlic and sliced spring onion whites. Add soy sauce, chilli sauce and vinegar.',
       'Mix remaining cornflour with a splash of cold water and stir into the sauce. Once thick, toss in the balls and garnish with spring onion greens.']),

    dish(10, 'Avocado Egg Toast', 'American', 'Contains egg', 10, 2,
      'A fast breakfast with lemony avocado, sliced boiled eggs and crunchy toast.',
      [['Bread',2,'slices'],['Avocado',1],['Egg',2,'','hard-boiled'],['Lemon',0.5],['Black pepper',0.25,'tsp']],
      ['Toast the bread until golden and crisp.',
       'Roughly mash avocado with lemon juice and a pinch of salt. Spread onto the toast.',
       'Peel and slice the hard-boiled eggs. Arrange over the avocado and season with black pepper.']),

    dish(11, 'Rajma Masala', 'Indian', 'Vegan', 30, 3,
      'Creamy kidney beans simmered in a cumin-scented tomato gravy.',
      [['Kidney beans',400,'g','canned, drained'],['Tomato',3],['Onion',1],['Cumin seeds',1,'tsp'],['Ginger',1,'tsp','grated'],
       ['Garlic',3,'cloves'],['Garam masala',1,'tsp'],['Coriander',2,'tbsp','chopped'],['Oil',1,'tbsp']],
      ['Heat the oil and toast the cumin. Add chopped onion, garlic and ginger and cook until golden.',
       'Stir in chopped tomatoes and garam masala. Cook until jammy, about 8 minutes.',
       'Add the drained canned beans, a little salt and enough water to barely cover. Simmer for 12 minutes, mashing a spoonful of beans into the gravy. Scatter with coriander.']),

    dish(12, 'Basil Pesto Penne', 'Italian', 'Vegetarian', 20, 2,
      'A fresh basil and pine nut pesto that comes together while the pasta cooks.',
      [['Penne',180,'g'],['Basil',30,'g'],['Pine nuts',25,'g'],['Garlic',1,'clove'],['Olive oil',3,'tbsp'],
       ['Vegetarian hard cheese',25,'g','grated'],['Tomato',1,'','diced']],
      ['Cook penne in salted water according to the packet. Reserve a mug of the cooking water.',
       'Toast the pine nuts in a dry pan until fragrant. Cool briefly, then blend with garlic, basil, olive oil and grated cheese.',
       'Drain the pasta and toss with pesto off the heat. Loosen with a splash of cooking water and finish with diced tomato.']),

    dish(13, 'Lemon Peanut Poha', 'Indian', 'Vegan', 15, 2,
      'Fluffy flattened rice with roasted peanuts and fragrant curry leaves.',
      [['Poha',150,'g','thick'],['Peanuts',30,'g'],['Onion',1],['Curry leaves',8,'leaves'],['Turmeric',0.5,'tsp'],
       ['Mustard seeds',1,'tsp'],['Lemon',1],['Coriander',2,'tbsp','chopped'],['Oil',1,'tbsp']],
      ['Rinse poha briefly in a strainer. Drain and rest until the flakes are soft but separate.',
       'Toast the peanuts in oil, then add mustard seeds, curry leaves and chopped onion. Cook until the onion softens.',
       'Mix in turmeric, salt and poha. Cover for 3 minutes on low heat. Finish with lemon juice and coriander.']),

    dish(14, 'Tomato Basil Soup', 'Italian', 'Vegan', 25, 2,
      'A bright tomato soup thickened by blending the vegetables themselves.',
      [['Tomato',5],['Onion',1],['Garlic',2,'cloves'],['Basil',8,'leaves'],['Olive oil',1,'tbsp'],['Vegetable stock',300,'ml']],
      ['Soften chopped onion and garlic in olive oil for 5 minutes.',
       'Add quartered tomatoes, stock and half the basil. Simmer until the tomatoes collapse, about 15 minutes.',
       'Remove from the heat and blend carefully with a stick blender. Season and tear the remaining basil over the soup.']),

    dish(15, 'Chocolate Overnight Oats', 'American', 'Vegetarian', 485, 2,
      'Five minutes of prep and an overnight rest, with fresh strawberries for the morning.',
      [['Oats',100,'g'],['Milk',200,'ml'],['Cocoa powder',2,'tbsp'],['Maple syrup',2,'tsp'],['Strawberry',100,'g'],['Dark chocolate',15,'g']],
      ['Whisk milk, cocoa and syrup until smooth. Stir in the oats.',
       'Divide between covered jars and refrigerate for 8 hours.',
       'Stir well and top with sliced strawberries and chocolate shavings.'])
  ];
})();
if (typeof module !== 'undefined') module.exports = recipes;
