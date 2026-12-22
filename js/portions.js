// Assigned: SATYA - Portion calculator
// Source: OpenAI Codex
// Beyond class lesson (AI-assisted): converts Khmer numerals and compares ingredient spellings for portion queries
window.TOK = window.TOK || {};

function normalizePortionQuery(s) {
  return s.toLowerCase().normalize().replace(/[០-៩]/g, (c) => c.charCodeAt(0) - 0x17e0).trim();
}

function getBigrams(s) {
  const pairs = [];
  for (let i = 0; i < s.length - 1; i += 1) {
    const pair = s.slice(i, i + 2);
    if (!pairs.includes(pair)) pairs.push(pair);
  }
  return pairs;
}

function portionSimilarity(a, b) {
  const x = getBigrams(a);
  const y = getBigrams(b);
  if (x.length + y.length === 0) return 0;
  let shared = 0;
  for (const k of x) {
    if (y.includes(k)) shared += 1;
  }
  return (2 * shared) / (x.length + y.length);
}

// Assigned: SATYA - Adjust ingredient amounts by serving count or gram weight
function tokPortionPlan(query, recipe, ingredientsById) {
  const text = normalizePortionQuery(query);
  const people = text.match(/(\d+)\s*(?:people\b|persons?\b|servings?\b|guests?\b|pax\b|នាក់)/)
    || text.match(/(?:for|serve|serves|សម្រាប់)\s+(\d+)(?=\s*$|[?!។])/);
  const weight = text.match(/(\d+(?:\.\d+)?)\s*(kg\b|grams?\b|g\b|គីឡូក្រាម|ក្រាម)/);
  const rest = text.replace(people ? people[0] : '', ' ').replace(weight ? weight[0] : '', ' ');

  if ((!people && !weight) || /\d|[−+]|(?:^|\s)-/.test(rest)) return { error: 'syntax' };

  const count = Number(people ? people[1] : NaN);
  const base = recipe.originalYield ? recipe.originalYield.servings : 0;
  if (people && (!Number.isSafeInteger(count) || count < 1 || count > 10000)) return { error: 'syntax' };
  if (people && !base) return { error: 'unknown' };
  if (!weight) return { factor: count / base, servings: count };

  const grams = Number(weight[1]) * (/^k|^គីឡូ/.test(weight[2]) ? 1000 : 1);
  if (!(grams >= 0.01 && grams <= 1e7)) return { error: 'syntax' };

  const term = rest
    .trim()
    .replace(/\b(i|we|have|has|only|of|left|for|with|just|got|how|many|can|serve|do|need|is|enough|available|use)\b|^ខ្ញុំមានតែ|^ខ្ញុំមាន|^មានតែ|^មាន(?!់)|សម្រាប់|ប៉ុណ្ណោះ|[?!.។]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

  const ranked = [];
  for (const line of recipe.ingredients || []) {
    if (!line.scalable || !line.quantity || line.quantity.unit !== 'g' || !(line.quantity.amount > 0)) continue;
    const ingredient = ingredientsById[line.ingredientId];
    if (!ingredient || !ingredient.name) continue;

    const labels = [];
    for (const rawName of [ingredient.name.en, ingredient.name.km].concat(ingredient.aliases || [])) {
      if (!rawName) continue;
      labels.push(normalizePortionQuery(rawName));
      labels.push(normalizePortionQuery(rawName.split(' (')[0]));
    }

    let bestScore = 0;
    for (const label of labels) {
      const sc = portionSimilarity(term, label);
      if (sc > bestScore) bestScore = sc;
    }

    ranked.push({
      line: line,
      ingredient: ingredient,
      score: bestScore,
      exact: labels.includes(term),
    });
  }

  ranked.sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score);
  const best = ranked[0];
  const secondExact = ranked[1] ? ranked[1].exact : false;
  if (!term || !best || !best.exact || secondExact) {
    return {
      error: 'ingredient',
      suggestion: term && best && best.score > 0.54 && !best.exact ? best.ingredient.name : null,
    };
  }

  const original = best.line.quantity.amount;
  const factor = people ? count / base : grams / original;
  const needed = original * factor;
  return {
    factor: factor,
    servings: base ? factor * base : null,
    grams: grams,
    needed: needed,
    missing: Math.max(0, needed - grams),
    name: best.ingredient.name,
  };
}

window.TOK.portionPlan = tokPortionPlan;
