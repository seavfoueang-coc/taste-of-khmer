// Assigned: SATYA - Dataset and photos
window.TOK = window.TOK || {};

let tokCachedDataset = null;

// Beyond class lesson (AI-assisted): async/fetch loads JSON on a web server, or reads offline bundle.js on file://
async function tokFetchJson(file) {
  if (window.__TOK_DATA__ && window.__TOK_DATA__[file]) {
    return window.__TOK_DATA__[file];
  }
  const res = await fetch('./data/' + file);
  if (!res.ok) {
    throw new Error('Failed to load data/' + file + ' (' + res.status + ')');
  }
  return res.json();
}

// Assigned: SATYA - Load all food, recipe, ingredient, and culture datasets
async function tokLoadDataset() {
  if (tokCachedDataset) return tokCachedDataset;

  const files = [
    'dishes.json',
    'recipes.json',
    'categories.json',
    'ingredients.json',
    'media.json',
    'culture.json',
    'festivals.json',
    'techniques.json',
    'record-status.json',
  ];

  const raw = {};
  for (const file of files) {
    raw[file] = await tokFetchJson(file);
  }

  const media = raw['media.json'].items || [];
  const mediaById = {};
  for (const m of media) {
    mediaById[m.id] = m;
  }

  // Keep only dishes that have a verified photo
  const dishes = [];
  const dishById = {};
  const dishBySlug = {};
  for (const d of raw['dishes.json'].items || []) {
    if (Array.isArray(d.mediaIds) && d.mediaIds.length > 0 && mediaById[d.mediaIds[0]]) {
      dishes.push(d);
      dishById[d.id] = d;
      dishBySlug[d.slug] = d;
    }
  }

  const recipes = [];
  const recipeById = {};
  for (const r of raw['recipes.json'].items || []) {
    if (dishById[r.dishId]) {
      recipes.push(r);
      recipeById[r.id] = r;
    }
  }

  const categories = raw['categories.json'].items || [];
  const topCategories = [];
  const categoryById = {};
  for (const c of categories) {
    categoryById[c.id] = c;
    if (!c.parentId) topCategories.push(c);
  }

  const ingredients = raw['ingredients.json'].items || [];
  const ingredientById = {};
  for (const ing of ingredients) {
    ingredientById[ing.id] = ing;
  }

  const techniques = raw['techniques.json'].items || [];
  const techniqueById = {};
  for (const tech of techniques) {
    techniqueById[tech.id] = tech;
  }

  const dishStatusById = {};
  const recipeStatusById = {};
  for (const s of raw['record-status.json'].items || []) {
    if (s.collection === 'dishes') dishStatusById[s.id] = s;
    if (s.collection === 'recipes') recipeStatusById[s.id] = s;
  }

  tokCachedDataset = {
    dishes: dishes,
    recipes: recipes,
    categories: categories,
    topCategories: topCategories,
    ingredients: ingredients,
    media: media,
    culture: raw['culture.json'].items || [],
    festivals: raw['festivals.json'].items || [],
    techniques: techniques,
    dishById: dishById,
    dishBySlug: dishBySlug,
    recipeById: recipeById,
    categoryById: categoryById,
    ingredientById: ingredientById,
    mediaById: mediaById,
    techniqueById: techniqueById,
    dishStatusById: dishStatusById,
    recipeStatusById: recipeStatusById,
  };

  return tokCachedDataset;
}

// Assigned: SATYA - Find the dish photo
function tokGetDishPhoto(dataset, dish) {
  if (!dish || !dish.mediaIds || !dish.mediaIds.length) return null;
  return dataset.mediaById[dish.mediaIds[0]] || null;
}

function tokLocalize(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || obj.km || '';
}

function tokSecondaryName(obj, lang) {
  if (!obj || typeof obj === 'string') return '';
  const other = lang === 'km' ? obj.en : obj.km;
  const primary = tokLocalize(obj, lang);
  return other && other !== primary ? other : '';
}

function tokCleanCategoryLabel(text) {
  return String(text || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
}

window.TOK.loadDataset = tokLoadDataset;
window.TOK.getDishPhoto = tokGetDishPhoto;
window.TOK.localize = tokLocalize;
window.TOK.secondaryName = tokSecondaryName;
window.TOK.cleanCategoryLabel = tokCleanCategoryLabel;
