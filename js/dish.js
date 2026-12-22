// Assigned: SATYA - Dish details & cook metadata
const DISH_COPY = {
  en: {
    backExplore: 'Explore Food',
    notFound: 'Dish not found',
    notFoundText: 'We could not find that dish in our dataset.',
    browseAll: 'Browse all dishes',
    viewRecipe: 'Cook This Recipe',
    recipesTitle: 'Available Recipes',
    noRecipe: 'Catalog dish — no full recipe recorded yet.',
    historyTitle: 'History & Background',
    cultureTitle: 'Cultural Significance',
    aliasesTitle: 'Also Known As',
    relatedTitle: 'More Dishes in This Category',
    saveDish: 'Save Dish',
    savedDish: 'Saved',
    chooseProtein: 'Choose protein / meat',
    metaCounts: (ingCount, stepCount) => `${ingCount} ingredients · ${stepCount} steps`,
  },
  km: {
    backExplore: 'ស្វែងរកម្ហូប',
    notFound: 'រកមិនឃើញម្ហូបនេះទេ',
    notFoundText: 'មិនមានម្ហូបនេះនៅក្នុងទិន្នន័យរបស់យើងទេ។',
    browseAll: 'មើលម្ហូបទាំងអស់',
    viewRecipe: 'មើលរូបមន្តធ្វើម្ហូប',
    recipesTitle: 'រូបមន្តធ្វើម្ហូប',
    noRecipe: 'ម្ហូបក្នុងបញ្ជី — មិនទាន់មានរូបមន្តលម្អិតនៅឡើយទេ។',
    historyTitle: 'ប្រវត្តិ និងប្រភពដើម',
    cultureTitle: 'អត្ថន័យវប្បធម៌',
    aliasesTitle: 'ឈ្មោះផ្សេងទៀត',
    relatedTitle: 'ម្ហូបស្រដៀងគ្នា',
    saveDish: 'រក្សាទុកម្ហូប',
    savedDish: 'បានរក្សាទុក',
    chooseProtein: 'ជ្រើសរើសប្រភេទសាច់',
    metaCounts: (ingCount, stepCount) => `គ្រឿងផ្សំ ${ingCount} · ${stepCount} ជំហាន`,
  },
};

let dishSelectedMeatId = null;
let currentDishId = null;

function updateDishHeroSaveLabel() {
  const TOK = window.TOK;
  if (!currentDishId) return;
  const lang = TOK.getLang();
  const c = DISH_COPY[lang];
  const btn = document.querySelector('.hero-actions [data-save-dish]');
  if (!btn) return;
  const isSaved = TOK.getSavedIds().includes(currentDishId);
  btn.setAttribute('aria-pressed', String(isSaved));
  btn.textContent = isSaved ? `♥ ${c.savedDish}` : `♡ ${c.saveDish}`;
}

function buildDishRecipeUrl(rec) {
  let url = `./recipe.html?id=${encodeURIComponent(rec.id)}`;
  if (dishSelectedMeatId && rec.proteinChoices && rec.proteinChoices.length > 0) {
    url += `&meat=${encodeURIComponent(dishSelectedMeatId)}`;
  }
  return url;
}

function renderDishPage(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = DISH_COPY[lang];
  const t = TOK.UI_TEXT[lang];
  TOK.applyTranslations();

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug') || 'fish-amok';
  const dish = dataset.dishBySlug[slug] || dataset.dishById[slug];
  const container = document.getElementById('dish-content');

  if (!dish) {
    currentDishId = null;
    container.innerHTML = `
      <div class="empty-state">
        <h1>${TOK.escapeHtml(c.notFound)}</h1>
        <p>${TOK.escapeHtml(c.notFoundText)}</p>
        <div class="empty-actions"><a href="./explore.html" class="btn btn-primary">${TOK.escapeHtml(c.browseAll)}</a></div>
      </div>
    `;
    return;
  }

  currentDishId = dish.id;
  const primary = TOK.localize(dish.name, lang);
  const secondary = TOK.secondaryName(dish.name, lang);
  document.title = `${primary} — ${t.brandTitle}`;

  const photo = TOK.getDishPhoto(dataset, dish);
  const status = dataset.dishStatusById[dish.id];

  const recipes = [];
  for (const id of dish.recipeIds || []) {
    if (dataset.recipeById[id]) recipes.push(dataset.recipeById[id]);
  }

  const cats = [];
  for (const id of dish.categoryIds || []) {
    if (dataset.categoryById[id]) cats.push(dataset.categoryById[id]);
  }

  let firstTopCat = cats.length > 0 ? cats[0] : null;
  for (const cat of cats) {
    if (!cat.parentId) {
      firstTopCat = cat;
      break;
    }
  }

  const related = [];
  if (firstTopCat) {
    for (const d of dataset.dishes) {
      if (d.id !== dish.id && d.categoryIds && d.categoryIds.includes(firstTopCat.id)) {
        related.push(d);
        if (related.length >= 4) break;
      }
    }
  }

  const primaryRecipe = recipes.length > 0 ? recipes[0] : null;
  const proteinChoices = primaryRecipe && primaryRecipe.proteinChoices ? primaryRecipe.proteinChoices : [];
  if (proteinChoices.length > 0) {
    let found = false;
    for (const p of proteinChoices) {
      if (p.ingredientId === dishSelectedMeatId) found = true;
    }
    if (!found) dishSelectedMeatId = proteinChoices[0].ingredientId;
  } else {
    dishSelectedMeatId = null;
  }

  let catPillsHtml = '';
  for (const cat of cats) {
    if (!cat.parentId) {
      const catLabel = TOK.cleanCategoryLabel(TOK.localize(cat.name, lang));
      catPillsHtml += `<a href="./explore.html?category=${encodeURIComponent(cat.slug)}" class="pill">${TOK.escapeHtml(catLabel)}</a>`;
    }
  }

  let levelText = '';
  if (dish.level === 'easy') levelText = t.diffEasy;
  else if (dish.level === 'medium') levelText = t.diffMedium;
  else if (dish.level) levelText = t.diffSlow;

  let proteinHtml = '';
  if (proteinChoices.length > 0) {
    let chipHtml = '';
    for (const choice of proteinChoices) {
      const active = choice.ingredientId === dishSelectedMeatId;
      chipHtml += `
        <button type="button" class="chip${active ? ' is-active' : ''}" data-meat-choice="${TOK.escapeHtml(choice.ingredientId)}" aria-pressed="${active}">
          ${TOK.escapeHtml(TOK.localize(choice.label, lang))}
        </button>`;
    }
    proteinHtml = `
      <div class="protein-picker" role="group" aria-label="${TOK.escapeHtml(c.chooseProtein)}">
        <span class="protein-label">${TOK.escapeHtml(c.chooseProtein)}</span>
        <div class="protein-chips">${chipHtml}</div>
      </div>`;
  }

  let aliasesHtml = '';
  if (dish.aliases && dish.aliases.length > 0) {
    let pillHtml = '';
    for (const a of dish.aliases) {
      pillHtml += `<span class="pill">${TOK.escapeHtml(a)}</span>`;
    }
    aliasesHtml = `<div class="tag-list"><span class="tag-label">${TOK.escapeHtml(c.aliasesTitle)}:</span>${pillHtml}</div>`;
  }

  let recipesSectionHtml = '';
  if (recipes.length > 0) {
    let cardsHtml = '';
    for (const rec of recipes) {
      const ingCount = rec.ingredients ? rec.ingredients.length : 0;
      if (rec.proteinChoices && rec.proteinChoices.length > 0) {
        for (const choice of rec.proteinChoices) {
          const href = `./recipe.html?id=${encodeURIComponent(rec.id)}&meat=${encodeURIComponent(choice.ingredientId)}`;
          const stepTotal = choice.steps ? choice.steps.length : (rec.steps ? rec.steps.length : 0);
          const methodText = choice.methodNote ? TOK.localize(choice.methodNote, lang) : '';
          const isSelected = choice.ingredientId === dishSelectedMeatId;
          cardsHtml += `
            <a href="${href}" class="recipe-link-card${isSelected ? ' is-selected' : ''}" data-recipe-choice="${TOK.escapeHtml(choice.ingredientId)}">
              <span>
                <strong class="recipe-link-title">${TOK.escapeHtml(TOK.localize(choice.title || rec.title, lang) || primary)}</strong>
                <span class="recipe-link-meta">
                  ${TOK.escapeHtml(c.metaCounts(ingCount, stepTotal))}
                  ${methodText ? ` · <span class="recipe-method-note">${TOK.escapeHtml(methodText)}</span>` : ''}
                </span>
              </span>
              <span class="link-arrow">${TOK.escapeHtml(c.viewRecipe)} →</span>
            </a>`;
        }
      } else {
        const stepTotal = rec.steps ? rec.steps.length : 0;
        cardsHtml += `
          <a href="${buildDishRecipeUrl(rec)}" class="recipe-link-card" data-recipe-link>
            <span>
              <strong class="recipe-link-title">${TOK.escapeHtml(TOK.localize(rec.title, lang) || primary)}</strong>
              <span class="recipe-link-meta">${TOK.escapeHtml(c.metaCounts(ingCount, stepTotal))}</span>
            </span>
            <span class="link-arrow">${TOK.escapeHtml(c.viewRecipe)} →</span>
          </a>`;
      }
    }
    recipesSectionHtml = `<section class="info-panel"><h2>${TOK.escapeHtml(c.recipesTitle)}</h2><div class="stack-sm">${cardsHtml}</div></section>`;
  }

  let relatedHtml = '';
  if (related.length > 0) {
    let relCards = '';
    for (const d of related) {
      relCards += TOK.renderDishCardHtml(dataset, d, lang);
    }
    relatedHtml = `<section class="space-top"><h2 class="section-subtitle">${TOK.escapeHtml(c.relatedTitle)}</h2><ul class="dish-grid">${relCards}</ul></section>`;
  }

  const isSaved = TOK.getSavedIds().includes(dish.id);
  container.innerHTML = `
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="./index.html">${TOK.escapeHtml(t.navHome)}</a>
      <span>/</span>
      <a href="./explore.html">${TOK.escapeHtml(c.backExplore)}</a>
      <span>/</span>
      <span aria-current="page">${TOK.escapeHtml(primary)}</span>
    </nav>

    <div class="detail-hero">
      <figure class="detail-photo">
        ${
          photo
            ? `<img src="./${TOK.escapeHtml(photo.path)}" alt="${TOK.escapeHtml(TOK.localize(photo.alt, lang) || primary)}">`
            : `<div class="dish-placeholder"><span>🍽</span><span>${TOK.escapeHtml(t.noPhoto)}</span></div>`
        }
      </figure>

      <div>
        <div class="dish-meta-row">
          ${catPillsHtml}
          ${dish.timeMinutes ? `<span class="pill pill-accent">⏱ ${dish.timeMinutes} ${TOK.escapeHtml(t.minShort)}</span>` : ''}
          ${levelText ? `<span class="pill pill-recipe">${TOK.escapeHtml(levelText)}</span>` : ''}
        </div>
        <h1 class="detail-title">${TOK.escapeHtml(primary)}</h1>
        ${secondary ? `<p class="detail-sub">${TOK.escapeHtml(secondary)}</p>` : ''}
        <p class="detail-description">${TOK.escapeHtml(TOK.localize(dish.description, lang))}</p>

        ${proteinHtml}

        <div class="hero-actions">
          ${
            recipes.length > 0
              ? `<a href="${buildDishRecipeUrl(recipes[0])}" id="hero-recipe-link" class="btn btn-primary">${TOK.escapeHtml(c.viewRecipe)} →</a>`
              : `<span class="pill pill-accent">${TOK.escapeHtml(c.noRecipe)}</span>`
          }
          <button type="button" class="btn btn-secondary" data-save-dish="${TOK.escapeHtml(dish.id)}" aria-pressed="${isSaved}">
            ${isSaved ? `♥ ${TOK.escapeHtml(c.savedDish)}` : `♡ ${TOK.escapeHtml(c.saveDish)}`}
          </button>
        </div>

        ${aliasesHtml}
      </div>
    </div>

    ${recipesSectionHtml}
    ${status && status.history ? `<section class="info-panel"><h2>${TOK.escapeHtml(c.historyTitle)}</h2><p>${TOK.escapeHtml(TOK.localize(status.history, lang))}</p></section>` : ''}
    ${status && status.culturalSignificance ? `<section class="info-panel"><h2>${TOK.escapeHtml(c.cultureTitle)}</h2><p>${TOK.escapeHtml(TOK.localize(status.culturalSignificance, lang))}</p></section>` : ''}
    ${relatedHtml}
  `;

  TOK.bindSaveButtons(container);

  const meatButtons = container.querySelectorAll('[data-meat-choice]');
  for (const btn of meatButtons) {
    btn.addEventListener('click', () => {
      dishSelectedMeatId = btn.getAttribute('data-meat-choice');
      for (const el of meatButtons) {
        const isCurrent = el === btn;
        el.setAttribute('aria-pressed', String(isCurrent));
        if (isCurrent) el.classList.add('is-active');
        else el.classList.remove('is-active');
      }
      for (const card of container.querySelectorAll('[data-recipe-choice]')) {
        card.classList.toggle('is-selected', card.getAttribute('data-recipe-choice') === dishSelectedMeatId);
      }
      if (primaryRecipe) {
        const heroLink = document.getElementById('hero-recipe-link');
        if (heroLink) heroLink.setAttribute('href', buildDishRecipeUrl(primaryRecipe));
      }
    });
  }
}

async function initDishPage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  TOK.initChrome(
    dataset,
    null,
    () => renderDishPage(dataset),
    () => updateDishHeroSaveLabel(),
  );
  renderDishPage(dataset);
}

initDishPage();
