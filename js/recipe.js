// Assigned: SATYA - Recipe, portions, cook mode & step timers
const RECIPE_COPY = {
  en: {
    notFound: 'Recipe not found',
    backExplore: 'Explore Food',
    ingredientsTitle: 'Ingredients',
    stepsTitle: 'Cooking Steps',
    stepsHint: 'Click any step to mark it complete while cooking.',
    servings: 'Servings',
    servingsUnknown: 'Serving count unknown',
    optional: 'optional',
    tipsTitle: 'Cooking Tips',
    printBtn: 'Print Recipe',
    viewDish: 'Back to Dish',
    minutes: 'min',
    chooseProtein: 'Choose protein / meat',
    cookModeOn: 'Step-by-step cook mode',
    cookModeOff: 'Show all steps',
    prevStep: '← Previous',
    nextStep: 'Next →',
    stepOf: (n, total) => `Step ${n} of ${total}`,
    timerStart: 'Start timer',
    timerPause: 'Pause',
    timerReset: 'Reset',
    timerDone: 'Time’s up!',
    heatLow: 'Low heat',
    heatMedium: 'Medium heat',
    heatHigh: 'High heat',
    watchLabel: 'Watch:',
    bigPanNote: 'Cooking for 4+ people: use a bigger pan or cook in 2 batches.',
  },
  km: {
    notFound: 'រកមិនឃើញរូបមន្តនេះទេ',
    backExplore: 'ស្វែងរកម្ហូប',
    ingredientsTitle: 'គ្រឿងផ្សំ',
    stepsTitle: 'របៀបធ្វើ',
    stepsHint: 'ចុចលើជំហានណាមួយដើម្បីគូសសម្គាល់ថាបានធ្វើរួច។',
    servings: 'ចំនួនអ្នកញ៉ាំ',
    servingsUnknown: 'មិនស្គាល់ចំនួនអ្នកញ៉ាំ',
    optional: 'ជាជម្រើស',
    tipsTitle: 'គន្លឹះក្នុងការចម្អិន',
    printBtn: 'បោះពុម្ពរូបមន្ត',
    viewDish: 'ត្រឡប់ទៅទំព័រម្ហូប',
    minutes: 'នាទី',
    chooseProtein: 'ជ្រើសរើសប្រភេទសាច់',
    cookModeOn: 'បង្ហាញម្ដងមួយជំហាន',
    cookModeOff: 'បង្ហាញគ្រប់ជំហាន',
    prevStep: '← មុន',
    nextStep: 'បន្ទាប់ →',
    stepOf: (n, total) => `ជំហានទី ${n} ក្នុងចំណោម ${total}`,
    timerStart: 'កំណត់ម៉ោង',
    timerPause: 'ផ្អាក',
    timerReset: 'កំណត់ឡើងវិញ',
    timerDone: 'អស់ម៉ោងហើយ!',
    heatLow: 'ភ្លើងតិច',
    heatMedium: 'ភ្លើងមធ្យម',
    heatHigh: 'ភ្លើងខ្លាំង',
    watchLabel: 'ប្រយ័ត្ន៖',
    bigPanNote: 'សម្រាប់ ៤ នាក់ឡើងទៅ៖ ប្រើខ្ទះធំ ឬចម្អិនជាពីរដង។',
  },
};

// Source: OpenAI Codex (adapted into simple arrays and plain object state)
const recipeCheckedRows = [];
const recipeCompletedSteps = [];
const recipeActiveTimers = {};
let recipeCurrentServings = null;
let recipeLastQuery = '';
let recipeBatchScale = 1;
let recipeSelectedMeatId = new URLSearchParams(window.location.search).get('meat');
let recipeCookMode = false;
let recipeFocusIndex = 0;

function formatTimerClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

// Beyond class lesson (AI-assisted): Web Audio API generates a soft 3-note finish chime without audio files
function playRecipeChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.36);
    }
  } catch {
    // Audio playback blocked by browser autoplay rules
  }
}

function resolveRecipeVariant(recipe, meatId) {
  const choices = recipe.proteinChoices || [];
  if (choices.length === 0) return { variant: null, effective: recipe };

  let variant = choices[0];
  for (const ch of choices) {
    if (ch.ingredientId === meatId) {
      variant = ch;
      break;
    }
  }

  const ingredients = [];
  const rawIngs = recipe.ingredients || [];
  for (let i = 0; i < rawIngs.length; i += 1) {
    if (i === 0 && variant.ingredient) ingredients.push(variant.ingredient);
    else ingredients.push(rawIngs[i]);
  }

  let steps = [];
  if (Array.isArray(variant.steps) && variant.steps.length > 0) {
    steps = variant.steps;
  } else {
    const overrides = variant.stepOverrides || {};
    for (const step of recipe.steps || []) {
      const ov = overrides[String(step.order)] || overrides[step.order];
      if (!ov) {
        steps.push(step);
      } else {
        steps.push({
          order: step.order,
          text: { km: ov.km, en: ov.en },
          durationMinutes: ov.durationMinutes !== undefined ? ov.durationMinutes : step.durationMinutes,
        });
      }
    }
  }

  const copyRecipe = {};
  for (const key in recipe) {
    copyRecipe[key] = recipe[key];
  }
  copyRecipe.title = variant.title || recipe.title;
  copyRecipe.ingredients = ingredients;
  copyRecipe.steps = steps;
  return { variant: variant, effective: copyRecipe };
}

function formatRecipeAmount(num) {
  if (num === null || num === undefined || Number.isNaN(num)) return '';
  if (num > 0 && num < 0.01) return '<0.01';
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

// Assigned: SATYA - Build ingredient checklist rows with 1-5 serving amounts
function renderRecipeIngredientsHtml(dataset, recipe, scale, lang, c) {
  const TOK = window.TOK;
  let prevGroup = '';
  const baseServings = recipe.originalYield && recipe.originalYield.servings ? recipe.originalYield.servings : 1;
  const exactServings = Math.abs(scale * baseServings - Math.round(scale * baseServings)) < 0.001
    ? Math.round(scale * baseServings)
    : null;

  let html = '';
  const lines = recipe.ingredients || [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const ing = dataset.ingredientById[line.ingredientId];
    const ingName = ing ? TOK.localize(ing.name, lang) : line.ingredientId;
    const prep = TOK.localize(line.preparation, lang);
    const q = line.quantity || {};

    const groupLabel = line.groupName ? TOK.localize(line.groupName, lang) : '';
    let groupHtml = '';
    if (groupLabel && groupLabel !== prevGroup) {
      prevGroup = groupLabel;
      groupHtml = `<li class="ingredient-group-head">${TOK.escapeHtml(groupLabel)}</li>`;
    }

    let qtyText = '';
    const byServing = exactServings && q.amountsByServings && q.amountsByServings[lang]
      ? q.amountsByServings[lang][String(exactServings)]
      : '';
    if (byServing) {
      qtyText = byServing;
    } else if (q.amount !== null && q.amount !== undefined && line.scalable) {
      const unitText = q.unit !== 'unspecified' ? q.unit : '';
      qtyText = `${formatRecipeAmount(q.amount * scale)} ${unitText}`.trim();
    } else if (lang === 'km' && q.displayKm) {
      qtyText = q.displayKm;
    } else if (q.display) {
      qtyText = q.display;
    } else if (q.unit === 'to-taste') {
      qtyText = lang === 'km' ? 'តាមចំណូលចិត្ត' : 'to taste';
    }

    html += `
      ${groupHtml}
      <li class="ingredient-line" data-ing-row="${i}">
        <input type="checkbox" id="ing-chk-${i}">
        <label for="ing-chk-${i}" class="ingredient-text">
          ${qtyText ? `<span class="ingredient-qty">${TOK.escapeHtml(qtyText)}</span> — ` : ''}
          <span>${TOK.escapeHtml(ingName)}</span>
          ${prep ? `<span class="muted-text"> (${TOK.escapeHtml(prep)})</span>` : ''}
          ${line.optional ? ` <span class="pill">${TOK.escapeHtml(c.optional)}</span>` : ''}
        </label>
      </li>
    `;
  }
  return html;
}

function toggleArrayNumber(arr, num, shouldAdd) {
  const idx = arr.indexOf(num);
  if (shouldAdd && idx === -1) arr.push(num);
  else if (!shouldAdd && idx !== -1) arr.splice(idx, 1);
}

function renderRecipePage(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = RECIPE_COPY[lang];
  const t = TOK.UI_TEXT[lang];
  TOK.applyTranslations(RECIPE_COPY);

  const params = new URLSearchParams(window.location.search);
  const firstRecipeId = dataset.recipes.length > 0 ? dataset.recipes[0].id : '';
  const id = params.get('id') || firstRecipeId;
  const baseRecipe = dataset.recipeById[id];
  const container = document.getElementById('recipe-content');
  if (!container) return;

  if (!baseRecipe) {
    container.innerHTML = `
      <div class="empty-state">
        <h1>${TOK.escapeHtml(c.notFound)}</h1>
        <div class="empty-actions">
          <a href="./explore.html" class="btn btn-primary">${TOK.escapeHtml(c.backExplore)}</a>
        </div>
      </div>
    `;
    return;
  }

  const proteinChoices = baseRecipe.proteinChoices || [];
  if (proteinChoices.length > 0) {
    let valid = false;
    for (const p of proteinChoices) {
      if (p.ingredientId === recipeSelectedMeatId) valid = true;
    }
    if (!valid) recipeSelectedMeatId = proteinChoices[0].ingredientId;
  } else {
    recipeSelectedMeatId = null;
  }

  const resolved = resolveRecipeVariant(baseRecipe, recipeSelectedMeatId);
  const activeVariant = resolved.variant;
  const recipe = resolved.effective;

  const dish = dataset.dishById[recipe.dishId];
  const status = dataset.recipeStatusById[recipe.id];
  const photo = TOK.getDishPhoto(dataset, dish);
  const km = lang === 'km';

  const timingParts = [];
  if (status && Number.isFinite(status.prepMinutes)) timingParts.push((km ? 'ត្រៀម ' : 'Prep ') + status.prepMinutes + ' ' + c.minutes);
  if (status && Number.isFinite(status.cookMinutes)) timingParts.push((km ? 'ចម្អិន ' : 'Cook ') + status.cookMinutes + ' ' + c.minutes);
  if (status && Number.isFinite(status.totalMinutes)) timingParts.push((km ? 'សរុប ' : 'Total ') + status.totalMinutes + ' ' + c.minutes);
  const timing = timingParts.join(' · ');

  const baseServings = recipe.originalYield && recipe.originalYield.servings !== undefined
    ? recipe.originalYield.servings
    : null;
  if (recipeCurrentServings === null && baseServings) {
    recipeCurrentServings = baseServings;
  }

  const examples = baseServings ? [km ? '១០ នាក់' : '10 people'] : [];
  let exampleWeightIng = null;
  for (const line of recipe.ingredients || []) {
    if (!line.scalable || !line.quantity || line.quantity.unit !== 'g' || !(line.quantity.amount > 0)) continue;
    let dupCount = 0;
    for (const other of recipe.ingredients) {
      if (other.ingredientId === line.ingredientId) dupCount += 1;
    }
    if (dupCount === 1) {
      exampleWeightIng = line;
      break;
    }
  }
  if (exampleWeightIng && dataset.ingredientById[exampleWeightIng.ingredientId]) {
    const ingName = TOK.localize(dataset.ingredientById[exampleWeightIng.ingredientId].name, lang);
    examples.push(km ? ingName + ' ១០០ ក្រាម' : '100 g ' + ingName);
  }

  const title = TOK.localize(recipe.title, lang) || (dish ? TOK.localize(dish.name, lang) : recipe.id);
  document.title = `${title} — ${t.brandTitle}`;

  let levelBadge = '';
  if (status && status.level) {
    const lvlText = status.level === 'easy' ? t.diffEasy : status.level === 'medium' ? t.diffMedium : t.diffSlow;
    levelBadge = `<span class="pill pill-recipe">${TOK.escapeHtml(lvlText)}</span>`;
  }

  let proteinHtml = '';
  if (proteinChoices.length > 0) {
    let chipsHtml = '';
    for (const choice of proteinChoices) {
      const isSelected = choice.ingredientId === recipeSelectedMeatId;
      chipsHtml += `
        <button type="button" class="chip${isSelected ? ' is-active' : ''}" data-meat-choice="${TOK.escapeHtml(choice.ingredientId)}" aria-pressed="${isSelected}">
          ${TOK.escapeHtml(TOK.localize(choice.label, lang))}
        </button>`;
    }
    proteinHtml = `
      <div class="protein-picker protein-picker-flush" role="group" aria-label="${TOK.escapeHtml(c.chooseProtein)}">
        <span class="protein-label">${TOK.escapeHtml(c.chooseProtein)}</span>
        <div class="protein-chips">${chipsHtml}</div>
      </div>`;
  }

  let examplesHtml = '';
  for (const ex of examples) {
    examplesHtml += `<button type="button">${TOK.escapeHtml(ex)}</button>`;
  }

  let stepsHtml = '';
  const stepList = recipe.steps || [];
  for (let idx = 0; idx < stepList.length; idx += 1) {
    const step = stepList[idx];
    const sec = step.timerSeconds || (step.durationMinutes ? Math.round(step.durationMinutes * 60) : 0);
    let heatLabel = '';
    if (step.heat === 'low') heatLabel = c.heatLow;
    else if (step.heat === 'medium') heatLabel = c.heatMedium;
    else if (step.heat) heatLabel = c.heatHigh;

    const watchText = step.watch ? TOK.localize(step.watch, lang) : '';
    let timerRowHtml = '';
    if (sec || heatLabel) {
      timerRowHtml = `
        <div class="step-timer-row">
          ${heatLabel ? `<span class="pill pill-accent">${TOK.escapeHtml(heatLabel)}</span>` : ''}
          ${
            sec
              ? `<button type="button" class="step-timer-btn" data-timer-step="${idx}" data-duration-sec="${sec}">
                  ⏱ ${TOK.escapeHtml(c.timerStart)} (${formatTimerClock(sec)})
                </button>
                <button type="button" class="step-timer-reset hidden" data-timer-reset="${idx}">${TOK.escapeHtml(c.timerReset)}</button>`
              : ''
          }
        </div>`;
    }

    stepsHtml += `
      <li class="step-card" tabindex="0" role="button" aria-pressed="false" data-step-idx="${idx}">
        <span class="step-num">${step.order}</span>
        <div class="stack-sm">
          <p>${TOK.escapeHtml(TOK.localize(step.text, lang))}</p>
          ${watchText ? `<p class="step-watch"><strong>${TOK.escapeHtml(c.watchLabel)}</strong> ${TOK.escapeHtml(watchText)}</p>` : ''}
          ${timerRowHtml}
        </div>
      </li>`;
  }

  let tipsHtml = '';
  if (status && status.tips && status.tips.length > 0) {
    let tipItems = '';
    for (const tip of status.tips) {
      tipItems += `<li>${TOK.escapeHtml(TOK.localize(tip, lang))}</li>`;
    }
    tipsHtml = `<div class="info-panel"><h3>${TOK.escapeHtml(c.tipsTitle)}</h3><ul class="tips-list">${tipItems}</ul></div>`;
  }

  container.innerHTML = `
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="./index.html">${TOK.escapeHtml(t.navHome)}</a>
      <span>/</span>
      <a href="./explore.html">${TOK.escapeHtml(c.backExplore)}</a>
      ${dish ? `<span>/</span><a href="./dish.html?slug=${encodeURIComponent(dish.slug)}">${TOK.escapeHtml(TOK.localize(dish.name, lang))}</a>` : ''}
    </nav>

    <div class="detail-hero">
      <figure class="detail-photo">
        ${
          photo
            ? `<img src="./${TOK.escapeHtml(photo.path)}" alt="${TOK.escapeHtml(title)}">`
            : `<div class="dish-placeholder"><span>🍲</span><span>${TOK.escapeHtml(t.noPhoto)}</span></div>`
        }
      </figure>
      <div>
        <p class="eyebrow">${TOK.escapeHtml(t.recipeBadge)}</p>
        <h1 class="detail-title">${TOK.escapeHtml(title)}</h1>
        ${timing || (activeVariant && activeVariant.methodNote) ? `<div class="dish-meta-row">${timing ? `<span class="pill">${TOK.escapeHtml(timing)}</span>` : ''}${levelBadge}${activeVariant && activeVariant.methodNote ? `<span class="pill pill-accent">${TOK.escapeHtml(TOK.localize(activeVariant.methodNote, lang))}</span>` : ''}</div>` : ''}
        ${
          recipe.sourceUrl
            ? `<p class="recipe-ref"><a href="${TOK.escapeHtml(recipe.sourceUrl)}" target="_blank" rel="noopener noreferrer">${km ? 'ឯកសារយោង' : 'Reference'}</a> · ${status && status.sourceVerified ? (km ? 'បានផ្ទៀងផ្ទាត់ប្រភព' : 'Source checked') : (km ? 'រូបមន្តសម្រាប់ការសិក្សា' : 'Educational recipe')}</p>`
            : ''
        }
        ${status && status.introduction ? `<p class="detail-description">${TOK.escapeHtml(TOK.localize(status.introduction, lang))}</p>` : ''}
        <div class="hero-actions">
          ${dish ? `<a href="./dish.html?slug=${encodeURIComponent(dish.slug)}" class="btn btn-secondary">${TOK.escapeHtml(c.viewDish)}</a>` : ''}
          <button type="button" class="btn btn-primary" id="print-recipe-btn">${TOK.escapeHtml(c.printBtn)}</button>
        </div>
      </div>
    </div>

    <div class="recipe-grid">
      <aside class="info-panel info-panel-flush">
        <h2>${TOK.escapeHtml(c.ingredientsTitle)}</h2>
        ${proteinHtml}
        <div class="scaler-bar">
          <span class="scaler-label">${TOK.escapeHtml(c.servings)}</span>
          ${
            baseServings
              ? `<div class="scaler-controls">
                  <button type="button" class="scaler-btn" id="scale-dec" aria-label="Decrease servings">−</button>
                  <strong id="servings-value" class="scaler-value">${recipeCurrentServings}</strong>
                  <button type="button" class="scaler-btn" id="scale-inc" aria-label="Increase servings">+</button>
                </div>`
              : `<span class="muted-text">${TOK.escapeHtml(c.servingsUnknown)}</span>`
          }
        </div>
        <p id="big-pan-note" class="muted-text big-pan-note${recipeCurrentServings >= 4 ? '' : ' hidden'}">${TOK.escapeHtml(c.bigPanNote)}</p>
        <form class="portion-form" id="portion-form">
          <label for="portion-query">${km ? 'ជំនួយគណនាគ្រឿងផ្សំ' : 'Portion assistant'}</label>
          <small>${km ? 'បញ្ចូលចំនួនអ្នកញ៉ាំ ឬទម្ងន់គ្រឿងផ្សំមួយ។' : 'Enter a group size, one ingredient weight, or both.'}</small>
          <input id="portion-query" required maxlength="140" autocomplete="off" placeholder="${TOK.escapeHtml(examples[0] || '')}">
          <div class="portion-examples">${examplesHtml}</div>
          <button class="btn btn-primary" type="submit">${km ? 'គណនា' : 'Calculate'}</button>
          <output id="portion-answer" aria-live="polite"></output>
          <small>${km ? 'កែតែបរិមាណដែលអាចគណនាបាន។ រយៈពេល និងជំហាននៅដដែល។' : 'Only measured, scalable amounts change. Steps and times stay as written.'}</small>
        </form>
        <ul class="ingredient-checklist" id="ingredient-list">
          ${renderRecipeIngredientsHtml(dataset, recipe, recipeBatchScale, lang, c)}
        </ul>
      </aside>

      <section>
        <div class="steps-head-row">
          <h2 class="section-subtitle">${TOK.escapeHtml(c.stepsTitle)}</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="cook-mode-btn" aria-pressed="${recipeCookMode}">
            ${TOK.escapeHtml(recipeCookMode ? c.cookModeOff : c.cookModeOn)}
          </button>
        </div>
        <output id="step-progress" aria-live="polite"></output>
        <p class="muted-text">${TOK.escapeHtml(c.stepsHint)}</p>
        <div class="cook-focus-bar${recipeCookMode ? '' : ' hidden'}" id="cook-focus-bar">
          <button type="button" class="btn btn-secondary btn-sm" id="focus-prev-btn">${TOK.escapeHtml(c.prevStep)}</button>
          <span id="focus-step-label" class="muted-text"></span>
          <button type="button" class="btn btn-primary btn-sm" id="focus-next-btn">${TOK.escapeHtml(c.nextStep)}</button>
        </div>
        <ol class="steps-list space-top">${stepsHtml}</ol>
        ${tipsHtml}
      </section>
    </div>
  `;

  const printBtn = document.getElementById('print-recipe-btn');
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  for (const btn of container.querySelectorAll('[data-meat-choice]')) {
    btn.addEventListener('click', () => {
      recipeSelectedMeatId = btn.getAttribute('data-meat-choice');
      recipeLastQuery = '';
      const next = new URLSearchParams(window.location.search);
      next.set('id', baseRecipe.id);
      next.set('meat', recipeSelectedMeatId);
      window.history.replaceState(null, '', `?${next.toString()}`);
      renderRecipePage(dataset);
    });
  }

  // Assigned: SATYA - Ingredient checkboxes
  function bindRecipeCheckboxes() {
    const boxes = container.querySelectorAll('.ingredient-line input[type="checkbox"]');
    for (let index = 0; index < boxes.length; index += 1) {
      const chk = boxes[index];
      const row = chk.parentElement;
      chk.checked = recipeCheckedRows.includes(index);
      if (row) row.classList.toggle('checked', chk.checked);
      chk.addEventListener('change', () => {
        toggleArrayNumber(recipeCheckedRows, index, chk.checked);
        if (row) row.classList.toggle('checked', chk.checked);
      });
    }
  }
  bindRecipeCheckboxes();

  function updateScaledIngredients() {
    const servingsEl = document.getElementById('servings-value');
    const panNoteEl = document.getElementById('big-pan-note');
    const listEl = document.getElementById('ingredient-list');
    if (servingsEl) servingsEl.textContent = formatRecipeAmount(recipeCurrentServings);
    if (panNoteEl) panNoteEl.classList.toggle('hidden', !(recipeCurrentServings >= 4));
    if (listEl) {
      listEl.innerHTML = renderRecipeIngredientsHtml(dataset, recipe, recipeBatchScale, lang, c);
      bindRecipeCheckboxes();
    }
  }

  const form = document.getElementById('portion-form');
  const query = document.getElementById('portion-query');
  const answer = document.getElementById('portion-answer');

  function runPortionCalculation() {
    const result = TOK.portionPlan(query.value, recipe, dataset.ingredientById);
    const messages = km
      ? {
          syntax: 'សូមប្រើគំរូខាងលើ និងចំនួនវិជ្ជមាន។',
          ingredient: 'ជ្រើសគ្រឿងផ្សំមួយដែលមានបរិមាណជាក្រាមក្នុងរូបមន្តនេះ។',
          unknown: 'មិនមានចំនួនអ្នកញ៉ាំដើម។ អាចគណនាតាមទម្ងន់បាន បើមានបរិមាណជាក្រាម។',
        }
      : {
          syntax: 'Use a positive whole number of people or one weight in g or kg.',
          ingredient: 'Name one ingredient listed in grams for this recipe.',
          unknown: 'The original servings are unknown. Try a listed ingredient in grams instead.',
        };

    if (result.error) {
      const hint = result.suggestion ? ' ' + TOK.localize(result.suggestion, lang) + '?' : '';
      answer.textContent = messages[result.error] + hint;
      return;
    }

    recipeLastQuery = query.value;
    recipeCurrentServings = result.servings;
    recipeBatchScale = result.factor;
    updateScaledIngredients();

    const summary = recipeCurrentServings
      ? (km ? 'ប្រហែល ' + formatRecipeAmount(recipeCurrentServings) + ' នាក់' : 'About ' + formatRecipeAmount(recipeCurrentServings) + ' servings')
      : formatRecipeAmount(recipeBatchScale) + (km ? ' ដងនៃរូបមន្តដើម' : ' × the original batch');

    let info = '';
    if (result.name) {
      info = ' · ' + TOK.localize(result.name, lang) + ' ' + formatRecipeAmount(result.needed) + ' g';
      if (result.missing > 0.00001) {
        info += (km ? ' · ខ្វះ ' : ' · Short by ') + formatRecipeAmount(result.missing) + ' g';
      } else if (result.grams > result.needed + 0.00001) {
        info += (km ? ' · នៅសល់ ' : ' · Left over ') + formatRecipeAmount(result.grams - result.needed) + ' g';
      }
    }
    answer.textContent = summary + info;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runPortionCalculation();
  });
  for (const exampleBtn of form.querySelectorAll('button[type="button"]')) {
    exampleBtn.addEventListener('click', () => {
      query.value = exampleBtn.textContent;
      runPortionCalculation();
    });
  }
  if (recipeLastQuery) {
    query.value = recipeLastQuery;
    runPortionCalculation();
  }

  function adjustServings(delta) {
    recipeLastQuery = '';
    query.value = '';
    answer.textContent = '';
    const nextCount = delta > 0 ? Math.floor(recipeCurrentServings) + 1 : Math.ceil(recipeCurrentServings) - 1;
    recipeCurrentServings = Math.max(1, Math.min(10000, nextCount));
    recipeBatchScale = recipeCurrentServings / baseServings;
    updateScaledIngredients();
  }

  const decBtn = document.getElementById('scale-dec');
  if (decBtn) decBtn.addEventListener('click', () => adjustServings(-1));
  const incBtn = document.getElementById('scale-inc');
  if (incBtn) incBtn.addEventListener('click', () => adjustServings(1));

  // Assigned: SATYA - Cook mode and completed steps
  const cards = container.querySelectorAll('.step-card');
  function showStepProgress() {
    document.getElementById('step-progress').textContent =
      (km ? 'បានធ្វើរួច ' : 'Completed ') + recipeCompletedSteps.length + ' / ' + cards.length;
  }
  showStepProgress();

  function syncCookFocus() {
    const focusBar = document.getElementById('cook-focus-bar');
    const modeBtn = document.getElementById('cook-mode-btn');
    const prevBtn = document.getElementById('focus-prev-btn');
    const nextBtn = document.getElementById('focus-next-btn');
    const labelEl = document.getElementById('focus-step-label');

    if (recipeFocusIndex >= cards.length) recipeFocusIndex = Math.max(0, cards.length - 1);
    if (modeBtn) {
      modeBtn.setAttribute('aria-pressed', String(recipeCookMode));
      modeBtn.textContent = recipeCookMode ? c.cookModeOff : c.cookModeOn;
    }
    if (focusBar) focusBar.classList.toggle('hidden', !recipeCookMode);

    for (let i = 0; i < cards.length; i += 1) {
      cards[i].classList.toggle('hidden', recipeCookMode && i !== recipeFocusIndex);
    }
    if (labelEl) labelEl.textContent = c.stepOf(recipeFocusIndex + 1, cards.length);
    if (prevBtn) prevBtn.disabled = recipeFocusIndex <= 0;
    if (nextBtn) nextBtn.disabled = recipeFocusIndex >= cards.length - 1;
  }

  const cookModeBtn = document.getElementById('cook-mode-btn');
  if (cookModeBtn) {
    cookModeBtn.addEventListener('click', () => {
      recipeCookMode = !recipeCookMode;
      syncCookFocus();
    });
  }
  const prevStepBtn = document.getElementById('focus-prev-btn');
  if (prevStepBtn) {
    prevStepBtn.addEventListener('click', () => {
      recipeFocusIndex = Math.max(0, recipeFocusIndex - 1);
      syncCookFocus();
    });
  }
  const nextStepBtn = document.getElementById('focus-next-btn');
  if (nextStepBtn) {
    nextStepBtn.addEventListener('click', () => {
      recipeFocusIndex = Math.min(cards.length - 1, recipeFocusIndex + 1);
      syncCookFocus();
    });
  }
  syncCookFocus();

  // Assigned: SATYA - Step countdown timers using setInterval
  function syncTimerUi(idx) {
    let btn = null;
    for (const el of container.querySelectorAll('[data-timer-step]')) {
      if (Number(el.getAttribute('data-timer-step')) === idx) {
        btn = el;
        break;
      }
    }
    let rst = null;
    for (const el of container.querySelectorAll('[data-timer-reset]')) {
      if (Number(el.getAttribute('data-timer-reset')) === idx) {
        rst = el;
        break;
      }
    }
    if (!btn) return;

    const totalSec = Number(btn.getAttribute('data-duration-sec'));
    const timerState = recipeActiveTimers[idx];
    if (!timerState) {
      btn.textContent = `⏱ ${c.timerStart} (${formatTimerClock(totalSec)})`;
      btn.classList.remove('is-running', 'is-done');
      if (rst) rst.classList.add('hidden');
      return;
    }

    if (rst) rst.classList.remove('hidden');
    if (timerState.remaining <= 0) {
      btn.textContent = c.timerDone;
      btn.classList.remove('is-running');
      btn.classList.add('is-done');
    } else if (timerState.running) {
      btn.textContent = `${c.timerPause} · ${formatTimerClock(timerState.remaining)}`;
      btn.classList.add('is-running');
      btn.classList.remove('is-done');
    } else {
      btn.textContent = `${c.timerStart} (${formatTimerClock(timerState.remaining)})`;
      btn.classList.remove('is-running', 'is-done');
    }
  }

  for (const btn of container.querySelectorAll('[data-timer-step]')) {
    const idx = Number(btn.getAttribute('data-timer-step'));
    syncTimerUi(idx);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const totalSec = Number(btn.getAttribute('data-duration-sec'));
      let timerState = recipeActiveTimers[idx];
      if (!timerState || timerState.remaining <= 0) {
        if (timerState && timerState.intervalId) clearInterval(timerState.intervalId);
        timerState = { remaining: totalSec, running: false, intervalId: null };
        recipeActiveTimers[idx] = timerState;
      }
      if (timerState.running) {
        clearInterval(timerState.intervalId);
        timerState.running = false;
      } else {
        timerState.running = true;
        timerState.intervalId = setInterval(() => {
          timerState.remaining = Math.max(0, timerState.remaining - 1);
          if (timerState.remaining === 0) {
            clearInterval(timerState.intervalId);
            timerState.running = false;
            playRecipeChime();
          }
          syncTimerUi(idx);
        }, 1000);
      }
      syncTimerUi(idx);
    });
  }

  for (const rst of container.querySelectorAll('[data-timer-reset]')) {
    const idx = Number(rst.getAttribute('data-timer-reset'));
    rst.addEventListener('click', (e) => {
      e.stopPropagation();
      const timerState = recipeActiveTimers[idx];
      if (timerState && timerState.intervalId) clearInterval(timerState.intervalId);
      delete recipeActiveTimers[idx];
      syncTimerUi(idx);
    });
  }

  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    const alreadyDone = recipeCompletedSteps.includes(index);
    card.classList.toggle('done', alreadyDone);
    card.setAttribute('aria-pressed', String(alreadyDone));

    const toggleCard = () => {
      const nowDone = card.classList.toggle('done');
      toggleArrayNumber(recipeCompletedSteps, index, nowDone);
      showStepProgress();
      card.setAttribute('aria-pressed', String(nowDone));
    };

    card.addEventListener('click', toggleCard);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCard();
      }
    });
  }
}

async function initRecipePage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  TOK.initChrome(dataset, RECIPE_COPY, () => renderRecipePage(dataset));
  renderRecipePage(dataset);
}

initRecipePage();
