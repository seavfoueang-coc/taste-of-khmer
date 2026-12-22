// Assigned: SHARE - Site chrome, EN/KM language & shared helpers
window.TOK = window.TOK || {};

const TOK_LANG_KEY = 'tok_html_lang';
const TOK_SAVED_KEY = 'tok_html_saved';

const TOK_UI_TEXT = {
  en: {
    brandTitle: 'Taste of Khmer',
    brandSub: 'រសជាតិខ្មែរ',
    navHome: 'Home',
    navExplore: 'Explore Food',
    navKitchen: 'My Kitchen',
    navCulture: 'Culture',
    saved: 'Saved',
    savedTitle: 'Saved Dishes',
    savedEmpty: 'No saved dishes yet. Click the heart on any dish card to bookmark it here.',
    close: 'Close',
    clearSaved: 'Clear all',
    recipeBadge: 'Recipe',
    catalogBadge: 'Dish',
    noPhoto: 'Photo coming soon',
    minShort: 'min',
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffSlow: 'Hard',
    mealAll: 'All',
    mealBreakfast: 'Breakfast',
    mealLunch: 'Lunch',
    mealDinner: 'Dinner',
    mealSnack: 'Snacks',
    mealDessert: 'Desserts',
    searchPlaceholder: 'Search dishes (e.g. Fish amok, Lok lak, សម្លកកូរ)...',
    searchBtn: 'Search',
    showMore: 'Show more dishes',
    showing: (shown, total) => `Showing ${shown} of ${total} dishes`,
    dishesCount: (n) => `${n} ${n === 1 ? 'dish' : 'dishes'}`,
    footerAbout: 'An educational Cambodian culinary archive built with semantic HTML5, CSS3, and vanilla JavaScript.',
    footerNav: 'Explore',
    footerDataset: 'Dataset',
    footerDatasetNote: 'Educational dataset: 69 dishes, 69 recipes, 146 ingredients, and 69 curated dish photos.',
    footerCopy: 'Taste of Khmer (រសជាតិខ្មែរ) — CADT Web Design Project',
  },
  km: {
    brandTitle: 'រសជាតិខ្មែរ',
    brandSub: 'Taste of Khmer',
    navHome: 'ទំព័រដើម',
    navExplore: 'ស្វែងរកម្ហូប',
    navKitchen: 'ផ្ទះបាយខ្ញុំ',
    navCulture: 'វប្បធម៌',
    saved: 'បានរក្សាទុក',
    savedTitle: 'ម្ហូបដែលបានរក្សាទុក',
    savedEmpty: 'មិនទាន់មានម្ហូបដែលបានរក្សាទុកនៅឡើយទេ។ ចុចរូបបេះដូងលើម្ហូបណាមួយដើម្បីរក្សាទុក។',
    close: 'បិទ',
    clearSaved: 'លុបទាំងអស់',
    recipeBadge: 'មានរូបមន្ត',
    catalogBadge: 'ម្ហូប',
    noPhoto: 'រូបភាពនឹងមកដល់ឆាប់ៗ',
    minShort: 'នាទី',
    diffEasy: 'ងាយ',
    diffMedium: 'មធ្យម',
    diffSlow: 'ពិបាក',
    mealAll: 'ទាំងអស់',
    mealBreakfast: 'ពេលព្រឹក',
    mealLunch: 'ថ្ងៃត្រង់',
    mealDinner: 'ពេលល្ងាច',
    mealSnack: 'អាហារសម្រន់',
    mealDessert: 'បង្អែម',
    searchPlaceholder: 'ស្វែងរកម្ហូប (ឧ. អាម៉ុកត្រី, ឡុកឡាក់, សម្លកកូរ)...',
    searchBtn: 'ស្វែងរក',
    showMore: 'បង្ហាញម្ហូបបន្ថែម',
    showing: (shown, total) => `កំពុងបង្ហាញ ${shown} ក្នុងចំណោម ${total} មុខ`,
    dishesCount: (n) => `${n} មុខ`,
    footerAbout: 'បណ្ណាល័យម្ហូបខ្មែរអប់រំ បង្កើតដោយប្រើ HTML5, CSS3 និង JavaScript សុទ្ធ។',
    footerNav: 'រុករក',
    footerDataset: 'ទិន្នន័យ',
    footerDatasetNote: 'ទិន្នន័យអប់រំ៖ ម្ហូប ៦៩ មុខ, រូបមន្ត ៦៩, គ្រឿងផ្សំ ១៤៦ និងរូបភាពម្ហូប ៦៩។',
    footerCopy: 'រសជាតិខ្មែរ (Taste of Khmer) — គម្រោងរចនាគេហទំព័រ CADT',
  },
};

let tokLangChangeHandler = null;
let tokSavedChangeHandler = null;
let tokChromeBound = false;

// Assigned: SHARE - Language settings
function tokGetLang() {
  return localStorage.getItem(TOK_LANG_KEY) === 'km' ? 'km' : 'en';
}

function tokSetLang(lang) {
  localStorage.setItem(TOK_LANG_KEY, lang);
  document.documentElement.lang = lang;
  if (tokLangChangeHandler) {
    tokLangChangeHandler(lang);
  }
}

// Assigned: SAMBATH - Saved dishes using localStorage + plain array
function tokGetSavedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(TOK_SAVED_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function tokUpdateSavedCounter() {
  const lang = tokGetLang();
  const savedLabel = document.getElementById('saved-count-label');
  if (savedLabel) {
    savedLabel.textContent = `${TOK_UI_TEXT[lang].saved} (${tokGetSavedIds().length})`;
  }
}

function tokSyncSaveButtons(dishId, nowSaved) {
  const allBtns = document.querySelectorAll('[data-save-dish]');
  for (const el of allBtns) {
    if (el.getAttribute('data-save-dish') === dishId) {
      el.setAttribute('aria-pressed', String(nowSaved));
      if (nowSaved) el.classList.add('is-active');
      else el.classList.remove('is-active');
      if (el.classList.contains('save-btn')) {
        el.textContent = nowSaved ? '♥' : '♡';
      }
    }
  }
}

function tokToggleSavedId(dishId) {
  const current = tokGetSavedIds();
  const next = [];
  let nowSaved = false;

  if (current.includes(dishId)) {
    for (const id of current) {
      if (id !== dishId) next.push(id);
    }
    nowSaved = false;
  } else {
    for (const id of current) {
      next.push(id);
    }
    next.push(dishId);
    nowSaved = true;
  }

  localStorage.setItem(TOK_SAVED_KEY, JSON.stringify(next));
  tokUpdateSavedCounter();
  if (tokSavedChangeHandler) tokSavedChangeHandler(next);
  return nowSaved;
}

// Assigned: SHARE - Escape text before inserting into HTML
function tokEscapeHtml(str) {
  const text = str === null || str === undefined ? '' : String(str);
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function tokApplyTranslations(pageCopy) {
  const lang = tokGetLang();
  const ui = TOK_UI_TEXT[lang];
  document.documentElement.lang = lang;

  const uiNodes = document.querySelectorAll('[data-ui]');
  for (const el of uiNodes) {
    const key = el.getAttribute('data-ui');
    if (key && typeof ui[key] === 'string') {
      el.textContent = ui[key];
    }
  }

  if (pageCopy && pageCopy[lang]) {
    const copy = pageCopy[lang];
    const pageNodes = document.querySelectorAll('[data-page-text]');
    for (const el of pageNodes) {
      const key = el.getAttribute('data-page-text');
      if (key && typeof copy[key] === 'string') {
        el.textContent = copy[key];
      }
    }
  }

  const langBtns = document.querySelectorAll('[data-set-lang]');
  for (const btn of langBtns) {
    const isCurrent = btn.getAttribute('data-set-lang') === lang;
    btn.setAttribute('aria-pressed', String(isCurrent));
    if (isCurrent) btn.classList.add('is-active');
    else btn.classList.remove('is-active');
  }
  tokUpdateSavedCounter();
}

function tokCloseSavedDialog() {
  const dlg = document.getElementById('saved-dialog');
  if (dlg) dlg.classList.add('hidden');
}

// Assigned: SHARE - Header controls
function tokInitChrome(dataset, pageCopy, onLangChange, onSavedChange) {
  if (onLangChange) tokLangChangeHandler = onLangChange;
  if (onSavedChange) tokSavedChangeHandler = onSavedChange;
  tokApplyTranslations(pageCopy);

  if (tokChromeBound) return;
  tokChromeBound = true;

  const langBtns = document.querySelectorAll('[data-set-lang]');
  for (const btn of langBtns) {
    btn.addEventListener('click', () => tokSetLang(btn.getAttribute('data-set-lang')));
  }

  // Assigned: SAMBATH - Mobile menu toggle
  const toggleBtn = document.getElementById('menu-toggle-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (toggleBtn && mobileNav) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const openSavedBtn = document.getElementById('open-saved-btn');
  if (openSavedBtn) {
    openSavedBtn.addEventListener('click', () => tokOpenSavedDialog(dataset));
  }

  const dlg = document.getElementById('saved-dialog');
  if (dlg) {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) tokCloseSavedDialog();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') tokCloseSavedDialog();
  });
}

// Assigned: SAMBATH - Saved dishes modal toggled with .hidden class
function tokOpenSavedDialog(dataset) {
  const dlg = document.getElementById('saved-dialog');
  if (!dlg) return;

  const lang = tokGetLang();
  const t = TOK_UI_TEXT[lang];
  const ids = tokGetSavedIds();
  const dishes = [];
  for (const id of ids) {
    const d = dataset.dishById[id];
    if (d) dishes.push(d);
  }

  let bodyHtml = `<div class="empty-state"><p>${tokEscapeHtml(t.savedEmpty)}</p></div>`;
  if (dishes.length > 0) {
    let cardsHtml = '';
    for (const d of dishes) {
      cardsHtml += tokRenderDishCardHtml(dataset, d, lang);
    }
    bodyHtml = `<ul class="dish-grid dish-grid-compact">${cardsHtml}</ul>`;
  }

  dlg.innerHTML = `
    <div class="saved-dialog">
      <div class="dialog-head">
        <h2>${tokEscapeHtml(t.savedTitle)} (${dishes.length})</h2>
        <div class="dialog-actions">
          ${dishes.length ? `<button type="button" class="btn btn-secondary btn-sm" id="clear-saved-btn">${tokEscapeHtml(t.clearSaved)}</button>` : ''}
          <button type="button" class="btn btn-primary btn-sm" id="close-saved-btn">${tokEscapeHtml(t.close)}</button>
        </div>
      </div>
      <div class="dialog-body">${bodyHtml}</div>
    </div>
  `;

  const closeBtn = document.getElementById('close-saved-btn');
  if (closeBtn) closeBtn.addEventListener('click', tokCloseSavedDialog);

  const clearBtn = document.getElementById('clear-saved-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      localStorage.setItem(TOK_SAVED_KEY, '[]');
      tokUpdateSavedCounter();
      const allSaveBtns = document.querySelectorAll('[data-save-dish]');
      for (const b of allSaveBtns) {
        b.setAttribute('aria-pressed', 'false');
        b.classList.remove('is-active');
        if (b.classList.contains('save-btn')) b.textContent = '♡';
      }
      if (tokSavedChangeHandler) tokSavedChangeHandler([]);
      tokOpenSavedDialog(dataset);
    });
  }

  tokBindSaveButtons(dlg);
  dlg.classList.remove('hidden');
}

// Assigned: FOU - Meal-time options
const TOK_MEAL_OPTIONS = [
  { id: '', uiKey: 'mealAll' },
  { id: 'breakfast', uiKey: 'mealBreakfast' },
  { id: 'lunch', uiKey: 'mealLunch' },
  { id: 'dinner', uiKey: 'mealDinner' },
  { id: 'snack', uiKey: 'mealSnack' },
  { id: 'dessert', uiKey: 'mealDessert' },
];

// Assigned: SATYA - Dish cooking duration & difficulty labels
function tokGetDishDurationMinutes(dataset, dish) {
  if (Number.isFinite(dish.timeMinutes) && dish.timeMinutes > 0) return dish.timeMinutes;
  const recId = dish.recipeIds && dish.recipeIds[0];
  if (!recId) return null;

  const st = dataset.recipeStatusById && dataset.recipeStatusById[recId];
  if (st && Number.isFinite(st.totalMinutes) && st.totalMinutes > 0) return st.totalMinutes;

  const rec = dataset.recipeById && dataset.recipeById[recId];
  if (!rec || !rec.steps || !rec.steps.length) return null;

  let total = 0;
  for (const step of rec.steps) {
    total += step.durationMinutes || 0;
  }
  const rounded = Math.round(total);
  return rounded > 0 ? rounded : null;
}

function tokGetLevelLabel(dish, t) {
  if (dish.level === 'easy') return t.diffEasy;
  if (dish.level === 'medium') return t.diffMedium;
  if (dish.level === 'hard') return t.diffSlow;
  return null;
}

// Assigned: SHARE - Dish card HTML template
function tokRenderDishCardHtml(dataset, dish, lang) {
  const TOK = window.TOK;
  const t = TOK_UI_TEXT[lang];
  const photo = TOK.getDishPhoto(dataset, dish);
  const primary = TOK.localize(dish.name, lang);
  const secondary = TOK.secondaryName(dish.name, lang);
  const desc = TOK.localize(dish.description, lang);

  let topCatId = null;
  for (const cid of dish.categoryIds || []) {
    const catObj = dataset.categoryById[cid];
    if (catObj && !catObj.parentId) {
      topCatId = cid;
      break;
    }
  }
  if (!topCatId && dish.categoryIds && dish.categoryIds.length) {
    topCatId = dish.categoryIds[0];
  }

  const cat = topCatId ? dataset.categoryById[topCatId] : null;
  const catLabel = cat ? TOK.cleanCategoryLabel(TOK.localize(cat.name, lang)) : '';
  const isSaved = tokGetSavedIds().includes(dish.id);
  const hasRecipe = dish.recipeIds && dish.recipeIds.length > 0;
  const minutes = tokGetDishDurationMinutes(dataset, dish);

  let diffLabel = tokGetLevelLabel(dish, t);
  if (!diffLabel) {
    if (minutes) {
      diffLabel = minutes <= 25 ? t.diffEasy : minutes <= 60 ? t.diffMedium : t.diffSlow;
    } else {
      diffLabel = hasRecipe ? t.recipeBadge : t.catalogBadge;
    }
  }

  const href = `./dish.html?slug=${encodeURIComponent(dish.slug)}`;
  const activeClass = isSaved ? ' is-active' : '';

  return `
    <li>
      <article class="dish-card">
        <div class="dish-media-wrap">
          <a href="${href}" tabindex="-1">
            ${
              photo
                ? `<img src="./${tokEscapeHtml(photo.path)}" alt="${tokEscapeHtml(TOK.localize(photo.alt, lang) || primary)}" loading="lazy" width="${photo.width || 800}" height="${photo.height || 600}">`
                : `<div class="dish-placeholder"><span>🍽</span><span>${tokEscapeHtml(t.noPhoto)}</span></div>`
            }
          </a>
          <button type="button" class="save-btn${activeClass}" data-save-dish="${tokEscapeHtml(dish.id)}" aria-pressed="${isSaved}" aria-label="${tokEscapeHtml(t.saved)} ${tokEscapeHtml(primary)}">
            ${isSaved ? '♥' : '♡'}
          </button>
          ${minutes ? `<span class="dish-time-badge">${minutes} ${tokEscapeHtml(t.minShort)}</span>` : ''}
        </div>
        <div class="dish-card-body">
          <h3 class="dish-title"><a href="${href}">${tokEscapeHtml(primary)}</a></h3>
          ${secondary ? `<p class="dish-subname">${tokEscapeHtml(secondary)}</p>` : ''}
          <div class="dish-meta-row">
            ${diffLabel ? `<span class="pill ${hasRecipe ? 'pill-recipe' : 'pill-accent'}">${tokEscapeHtml(diffLabel)}</span>` : ''}
            ${catLabel ? `<span class="pill">${tokEscapeHtml(catLabel)}</span>` : ''}
          </div>
          ${desc ? `<p class="dish-desc">${tokEscapeHtml(desc)}</p>` : ''}
        </div>
      </article>
    </li>
  `;
}

// Assigned: SAMBATH - Save button click handlers
function tokBindSaveButtons(root) {
  const scope = root || document;
  const buttons = scope.querySelectorAll('[data-save-dish]');
  for (const btn of buttons) {
    if (btn.getAttribute('data-bound') === '1') continue;
    btn.setAttribute('data-bound', '1');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const id = btn.getAttribute('data-save-dish');
      const nowSaved = tokToggleSavedId(id);
      tokSyncSaveButtons(id, nowSaved);
    });
  }
}

window.TOK.UI_TEXT = TOK_UI_TEXT;
window.TOK.MEAL_OPTIONS = TOK_MEAL_OPTIONS;
window.TOK.getLang = tokGetLang;
window.TOK.setLang = tokSetLang;
window.TOK.getSavedIds = tokGetSavedIds;
window.TOK.toggleSavedId = tokToggleSavedId;
window.TOK.escapeHtml = tokEscapeHtml;
window.TOK.applyTranslations = tokApplyTranslations;
window.TOK.initChrome = tokInitChrome;
window.TOK.openSavedDialog = tokOpenSavedDialog;
window.TOK.closeSavedDialog = tokCloseSavedDialog;
window.TOK.getDishDurationMinutes = tokGetDishDurationMinutes;
window.TOK.renderDishCardHtml = tokRenderDishCardHtml;
window.TOK.bindSaveButtons = tokBindSaveButtons;
