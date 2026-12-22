// Assigned: FOU - Explore Food
const EXPLORE_PAGE_SIZE = 24;

const EXPLORE_COPY = {
  en: {
    eyebrow: 'Food Directory',
    title: 'Explore Cambodian Food',
    lead: 'Browse all 69 dishes by meal time or cooking difficulty — with live timers and bilingual instructions.',
    filtersTitle: 'Filters',
    levelLabel: 'Difficulty',
    levelAll: 'All levels',
    levelEasy: 'Easy',
    levelMedium: 'Medium',
    levelHard: 'Hard',
    recipeOnly: 'Has complete recipe only',
    clearFilters: 'Clear filters',
    sortLabel: 'Sort by',
    sortOrder: 'Recommended',
    sortTime: 'Quickest first',
    sortLevel: 'Easy first',
    sortName: 'Name (A–Z)',
    emptyTitle: 'No dishes match your filters',
    emptyText: 'Try clearing a filter or searching with another Khmer or English word.',
  },
  km: {
    eyebrow: 'បញ្ជីម្ហូប',
    title: 'ស្វែងរកម្ហូបខ្មែរ',
    lead: 'រុករកម្ហូបទាំង ៦៩ មុខតាមពេលអាហារ ឬកម្រិតងាយស្រួល ជាមួយម៉ោងចម្អិនជាក់លាក់។',
    filtersTitle: 'តម្រង',
    levelLabel: 'កម្រិតចម្អិន',
    levelAll: 'គ្រប់កម្រិត',
    levelEasy: 'ងាយ',
    levelMedium: 'មធ្យម',
    levelHard: 'ពិបាក',
    recipeOnly: 'តែម្ហូបដែលមានរូបមន្ត',
    clearFilters: 'សម្អាតតម្រង',
    sortLabel: 'តម្រៀបតាម',
    sortOrder: 'ណែនាំ',
    sortTime: 'លឿនបំផុតមុន',
    sortLevel: 'ងាយបំផុតមុន',
    sortName: 'ឈ្មោះ (A–Z)',
    emptyTitle: 'រកមិនឃើញម្ហូបដែលត្រូវគ្នាទេ',
    emptyText: 'សូមសម្អាតតម្រង ឬសាកល្បងស្វែងរកពាក្យផ្សេង។',
  },
};

const exploreParams = new URLSearchParams(window.location.search);
const exploreState = {
  q: exploreParams.get('q') || '',
  meal: exploreParams.get('meal') || '',
  category: exploreParams.get('category') || '',
  level: exploreParams.get('level') || '',
  recipeOnly: exploreParams.get('recipe') === '1',
  sort: exploreParams.get('sort') || 'order',
  visible: EXPLORE_PAGE_SIZE,
};

const EXPLORE_LEVEL_RANK = { easy: 0, medium: 1, hard: 2 };

function dishMatchesSearch(dish, q) {
  const en = dish.name && dish.name.en ? dish.name.en.toLowerCase() : '';
  const km = dish.name && dish.name.km ? dish.name.km.toLowerCase() : '';
  const descEn = dish.description && dish.description.en ? dish.description.en.toLowerCase() : '';
  const descKm = dish.description && dish.description.km ? dish.description.km.toLowerCase() : '';
  if (en.includes(q) || km.includes(q) || descEn.includes(q) || descKm.includes(q)) return true;

  for (const alias of dish.aliases || []) {
    if (String(alias).toLowerCase().includes(q)) return true;
  }
  for (const tr of dish.transliterations || []) {
    if (String(tr).toLowerCase().includes(q)) return true;
  }
  return false;
}

// Assigned: FOU - Filter and sort dishes by meal time, difficulty, and keyword
function filterExploreDishes(dataset, lang) {
  const TOK = window.TOK;
  const q = exploreState.q.trim().toLowerCase();

  let selectedCat = null;
  if (exploreState.category) {
    for (const c of dataset.categories) {
      if (c.slug === exploreState.category) {
        selectedCat = c;
        break;
      }
    }
  }

  const list = [];
  for (const d of dataset.dishes) {
    if (exploreState.meal && (!d.meals || !d.meals.includes(exploreState.meal))) continue;
    if (exploreState.level && d.level !== exploreState.level) continue;
    if (selectedCat && (!d.categoryIds || !d.categoryIds.includes(selectedCat.id))) continue;
    if (exploreState.recipeOnly && (!d.recipeIds || !d.recipeIds.length)) continue;
    if (q && !dishMatchesSearch(d, q)) continue;
    list.push(d);
  }

  if (exploreState.sort === 'name') {
    list.sort((a, b) => TOK.localize(a.name, lang).localeCompare(TOK.localize(b.name, lang)));
  } else if (exploreState.sort === 'time') {
    list.sort((a, b) => (a.timeMinutes || 999) - (b.timeMinutes || 999) || (a.order || 999) - (b.order || 999));
  } else if (exploreState.sort === 'level') {
    list.sort((a, b) => {
      const ra = a.level in EXPLORE_LEVEL_RANK ? EXPLORE_LEVEL_RANK[a.level] : 9;
      const rb = b.level in EXPLORE_LEVEL_RANK ? EXPLORE_LEVEL_RANK[b.level] : 9;
      return ra - rb || (a.timeMinutes || 999) - (b.timeMinutes || 999);
    });
  } else {
    list.sort((a, b) => (a.order || 999) - (b.order || 999));
  }
  return list;
}

function syncExploreUrl() {
  const next = new URLSearchParams();
  if (exploreState.q.trim()) next.set('q', exploreState.q.trim());
  if (exploreState.meal) next.set('meal', exploreState.meal);
  if (exploreState.category) next.set('category', exploreState.category);
  if (exploreState.level) next.set('level', exploreState.level);
  if (exploreState.recipeOnly) next.set('recipe', '1');
  if (exploreState.sort !== 'order') next.set('sort', exploreState.sort);
  const qs = next.toString();
  window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
}

// Assigned: FOU - Dish results and show-more button
function renderExploreResults(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = EXPLORE_COPY[lang];
  const t = TOK.UI_TEXT[lang];
  const filtered = filterExploreDishes(dataset, lang);
  const shown = filtered.slice(0, exploreState.visible);

  document.getElementById('results-count').textContent = t.dishesCount(filtered.length);
  const container = document.getElementById('results-area');

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>${TOK.escapeHtml(c.emptyTitle)}</h3>
        <p>${TOK.escapeHtml(c.emptyText)}</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-primary" id="empty-clear-btn">${TOK.escapeHtml(c.clearFilters)}</button>
        </div>
      </div>
    `;
    const clearEmptyBtn = document.getElementById('empty-clear-btn');
    if (clearEmptyBtn) clearEmptyBtn.addEventListener('click', () => resetExploreFilters(dataset));
    return;
  }

  let cardsHtml = '';
  for (const d of shown) {
    cardsHtml += TOK.renderDishCardHtml(dataset, d, lang);
  }

  container.innerHTML = `
    <ul class="dish-grid">${cardsHtml}</ul>
    <div class="load-more-wrap">
      <p class="muted-text">${TOK.escapeHtml(t.showing(shown.length, filtered.length))}</p>
      ${
        shown.length < filtered.length
          ? `<button type="button" class="btn btn-secondary" id="show-more-btn">${TOK.escapeHtml(t.showMore)}</button>`
          : ''
      }
    </div>
  `;

  TOK.bindSaveButtons(container);

  const showMoreBtn = document.getElementById('show-more-btn');
  if (showMoreBtn) {
    showMoreBtn.addEventListener('click', () => {
      exploreState.visible = Math.min(exploreState.visible + EXPLORE_PAGE_SIZE, filtered.length);
      renderExploreResults(dataset);
    });
  }
}

function renderExploreControls(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const t = TOK.UI_TEXT[lang];
  TOK.applyTranslations(EXPLORE_COPY);

  const searchInput = document.getElementById('explore-search-input');
  searchInput.value = exploreState.q;
  searchInput.placeholder = t.searchPlaceholder;
  document.getElementById('filter-level').value = exploreState.level;
  document.getElementById('filter-recipe-only').checked = exploreState.recipeOnly;
  document.getElementById('sort-select').value = exploreState.sort;

  const mealBar = document.getElementById('meal-chip-bar');
  if (mealBar) {
    let mealHtml = '';
    for (const m of TOK.MEAL_OPTIONS) {
      let count = dataset.dishes.length;
      if (m.id) {
        count = 0;
        for (const d of dataset.dishes) {
          if (d.meals && d.meals.includes(m.id)) count += 1;
        }
      }
      const isCurrent = exploreState.meal === m.id;
      const activeClass = isCurrent ? ' is-active' : '';
      mealHtml += `<button type="button" class="meal-chip${activeClass}" data-meal="${TOK.escapeHtml(m.id)}" aria-pressed="${isCurrent}">${TOK.escapeHtml(t[m.uiKey])} <span class="chip-count">${count}</span></button>`;
    }
    mealBar.innerHTML = mealHtml;

    const mealButtons = mealBar.querySelectorAll('[data-meal]');
    for (const btn of mealButtons) {
      btn.addEventListener('click', () => {
        const meal = btn.getAttribute('data-meal');
        if (meal === '') {
          exploreState.meal = '';
          exploreState.category = '';
        } else {
          exploreState.meal = exploreState.meal === meal ? '' : meal;
        }
        exploreState.visible = EXPLORE_PAGE_SIZE;
        syncExploreUrl();
        for (const b of mealButtons) {
          const on = b.getAttribute('data-meal') === exploreState.meal;
          b.setAttribute('aria-pressed', String(on));
          if (on) b.classList.add('is-active');
          else b.classList.remove('is-active');
        }
        renderExploreResults(dataset);
      });
    }
  }

  renderExploreResults(dataset);
}

function resetExploreFilters(dataset) {
  exploreState.q = '';
  exploreState.meal = '';
  exploreState.category = '';
  exploreState.level = '';
  exploreState.recipeOnly = false;
  exploreState.visible = EXPLORE_PAGE_SIZE;
  syncExploreUrl();
  renderExploreControls(dataset);
}

function bindExploreEvents(dataset) {
  const searchInput = document.getElementById('explore-search-input');
  const searchForm = document.getElementById('explore-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      exploreState.q = searchInput.value;
      exploreState.visible = EXPLORE_PAGE_SIZE;
      syncExploreUrl();
      renderExploreResults(dataset);
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      exploreState.q = searchInput.value;
      exploreState.visible = EXPLORE_PAGE_SIZE;
      syncExploreUrl();
      renderExploreResults(dataset);
    });
  }

  const levelSelect = document.getElementById('filter-level');
  if (levelSelect) {
    levelSelect.addEventListener('change', (e) => {
      exploreState.level = e.target.value;
      exploreState.visible = EXPLORE_PAGE_SIZE;
      syncExploreUrl();
      renderExploreResults(dataset);
    });
  }

  const recipeChk = document.getElementById('filter-recipe-only');
  if (recipeChk) {
    recipeChk.addEventListener('change', (e) => {
      exploreState.recipeOnly = e.target.checked;
      exploreState.visible = EXPLORE_PAGE_SIZE;
      syncExploreUrl();
      renderExploreResults(dataset);
    });
  }

  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      exploreState.sort = e.target.value;
      syncExploreUrl();
      renderExploreResults(dataset);
    });
  }

  const clearBtn = document.getElementById('clear-filters-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => resetExploreFilters(dataset));
  }
}

async function initExplorePage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  TOK.initChrome(dataset, EXPLORE_COPY, () => renderExploreControls(dataset));
  bindExploreEvents(dataset);
  renderExploreControls(dataset);
}

initExplorePage();
