// Assigned: SAMBATH - My Kitchen
const KITCHEN_STORAGE_KEY = 'tok_html_kitchen_ings';

const KITCHEN_COPY = {
  en: {
    eyebrow: 'Ingredient Matcher',
    title: 'My Kitchen',
    lead: 'Select ingredients you have at home and see which Cambodian recipes you can cook right now, ranked by match percentage.',
    pickTitle: 'Pick your ingredients',
    filterPlaceholder: 'Filter ingredients (e.g. garlic, chicken, fish sauce)...',
    clearBtn: 'Clear',
    matchesTitle: 'Matching Recipes',
    emptyTitle: 'Select ingredients to see matching Khmer recipes',
    emptyText: 'Try picking common staples like garlic, fish sauce, lemongrass, pork, or chicken.',
    missingLabel: 'Missing',
    allPresent: 'You have all required ingredients!',
  },
  km: {
    eyebrow: 'ផ្គូផ្គងគ្រឿងផ្សំ',
    title: 'ផ្ទះបាយខ្ញុំ',
    lead: 'ជ្រើសរើសគ្រឿងផ្សំដែលអ្នកមាននៅផ្ទះ ដើម្បីមើលថាតើអ្នកអាចធ្វើម្ហូបខ្មែរអ្វីបានខ្លះឥឡូវនេះ។',
    pickTitle: 'ជ្រើសរើសគ្រឿងផ្សំរបស់អ្នក',
    filterPlaceholder: 'ស្វែងរកគ្រឿងផ្សំ (ឧ. ខ្ទឹមស, សាច់មាន់, ទឹកត្រី)...',
    clearBtn: 'លុប',
    matchesTitle: 'រូបមន្តដែលត្រូវគ្នា',
    emptyTitle: 'សូមជ្រើសរើសគ្រឿងផ្សំដើម្បីមើលរូបមន្តម្ហូប',
    emptyText: 'សាកល្បងជ្រើសរើស ខ្ទឹមស ទឹកត្រី ស្លឹកគ្រៃ សាច់ជ្រូក ឬសាច់មាន់។',
    missingLabel: 'ខ្វះគ្រឿងផ្សំ',
    allPresent: 'អ្នកមានគ្រឿងផ្សំសំខាន់ៗគ្រប់គ្រាន់ហើយ!',
  },
};

let kitchenSearchTerm = '';
let kitchenSortedIngredients = [];

function getKitchenSelected() {
  try {
    const arr = JSON.parse(localStorage.getItem(KITCHEN_STORAGE_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveKitchenSelected(selectedIds) {
  localStorage.setItem(KITCHEN_STORAGE_KEY, JSON.stringify(selectedIds));
}

// Assigned: SAMBATH - Match selected ingredients against all recipes and rank by percentage
function renderKitchenMatches(dataset, selectedIds) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = KITCHEN_COPY[lang];
  const area = document.getElementById('kitchen-matches');
  if (!area) return;

  if (selectedIds.length === 0) {
    area.innerHTML = `<div class="empty-state"><h3>${TOK.escapeHtml(c.emptyTitle)}</h3><p>${TOK.escapeHtml(c.emptyText)}</p></div>`;
    return;
  }

  const ranked = [];
  for (const rec of dataset.recipes) {
    const required = [];
    for (const line of rec.ingredients || []) {
      if (!line.optional && line.ingredientId !== 'ing-water') required.push(line);
    }
    if (required.length === 0) continue;

    let matchedCount = 0;
    const missing = [];
    for (const line of required) {
      if (selectedIds.includes(line.ingredientId)) matchedCount += 1;
      else missing.push(line);
    }
    if (matchedCount === 0) continue;

    const pct = Math.round((matchedCount / required.length) * 100);
    ranked.push({
      rec: rec,
      dish: dataset.dishById[rec.dishId],
      pct: pct,
      matchedCount: matchedCount,
      reqCount: required.length,
      missing: missing,
    });
  }

  ranked.sort((a, b) => b.pct - a.pct || b.matchedCount - a.matchedCount);

  if (ranked.length === 0) {
    area.innerHTML = `<div class="empty-state"><h3>${TOK.escapeHtml(c.emptyTitle)}</h3><p>${TOK.escapeHtml(c.emptyText)}</p></div>`;
    return;
  }

  let html = '';
  const showMax = Math.min(24, ranked.length);
  for (let i = 0; i < showMax; i += 1) {
    const item = ranked[i];
    const photo = TOK.getDishPhoto(dataset, item.dish);
    const fallbackTitle = item.dish ? TOK.localize(item.dish.name, lang) : item.rec.id;
    const title = TOK.localize(item.rec.title, lang) || fallbackTitle;

    const missingNames = [];
    const maxMissingShow = Math.min(5, item.missing.length);
    for (let j = 0; j < maxMissingShow; j += 1) {
      const line = item.missing[j];
      const ingObj = dataset.ingredientById[line.ingredientId];
      missingNames.push(ingObj ? TOK.localize(ingObj.name, lang) : line.ingredientId);
    }

    let missingText = TOK.escapeHtml(c.allPresent);
    if (item.missing.length > 0) {
      const extra = item.missing.length > 5 ? ` (+${item.missing.length - 5})` : '';
      missingText = `${TOK.escapeHtml(c.missingLabel)}: ${TOK.escapeHtml(missingNames.join(', '))}${extra}`;
    }

    html += `
      <article class="match-card">
        ${
          photo
            ? `<img class="match-thumb" src="./${TOK.escapeHtml(photo.path)}" alt="${TOK.escapeHtml(title)}" loading="lazy">`
            : `<div class="match-thumb dish-placeholder">🍲</div>`
        }
        <div>
          <div class="match-card-head">
            <h3><a href="./recipe.html?id=${encodeURIComponent(item.rec.id)}">${TOK.escapeHtml(title)}</a></h3>
            <span class="pill pill-recipe">${item.pct}% (${item.matchedCount}/${item.reqCount})</span>
          </div>
          <div class="match-bar">
            <div class="match-bar-fill" style="width:${item.pct}%;"></div>
          </div>
          <p class="muted-text">${missingText}</p>
        </div>
      </article>
    `;
  }

  area.innerHTML = `<div class="stack-md">${html}</div>`;
}

function ingMatchesFilter(ing, q) {
  const en = ing.name && ing.name.en ? ing.name.en.toLowerCase() : '';
  const km = ing.name && ing.name.km ? ing.name.km.toLowerCase() : '';
  if (en.includes(q) || km.includes(q)) return true;
  for (const alias of ing.aliases || []) {
    if (String(alias).toLowerCase().includes(q)) return true;
  }
  return false;
}

function renderKitchenPicker(dataset, selectedIds) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const picker = document.getElementById('ingredient-picker');
  const countEl = document.getElementById('selected-count');
  if (countEl) countEl.textContent = String(selectedIds.length);
  if (!picker) return;

  const q = kitchenSearchTerm.trim().toLowerCase();
  let html = '';
  for (const ing of kitchenSortedIngredients) {
    if (q && !ingMatchesFilter(ing, q)) continue;
    const isChosen = selectedIds.includes(ing.id);
    const activeClass = isChosen ? ' is-active' : '';
    html += `
      <button type="button" class="chip${activeClass}" data-ing="${TOK.escapeHtml(ing.id)}" aria-pressed="${isChosen}">
        ${TOK.escapeHtml(TOK.localize(ing.name, lang))}
      </button>
    `;
  }
  picker.innerHTML = html;

  for (const btn of picker.querySelectorAll('[data-ing]')) {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-ing');
      const idx = selectedIds.indexOf(id);
      const nowChosen = idx === -1;
      if (nowChosen) selectedIds.push(id);
      else selectedIds.splice(idx, 1);

      saveKitchenSelected(selectedIds);
      btn.setAttribute('aria-pressed', String(nowChosen));
      if (nowChosen) btn.classList.add('is-active');
      else btn.classList.remove('is-active');

      if (countEl) countEl.textContent = String(selectedIds.length);
      renderKitchenMatches(dataset, selectedIds);
    });
  }
}

function renderKitchenPage(dataset, selectedIds) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = KITCHEN_COPY[lang];
  TOK.applyTranslations(KITCHEN_COPY);

  const filterInput = document.getElementById('kitchen-filter-input');
  if (filterInput) {
    filterInput.placeholder = c.filterPlaceholder;
    filterInput.value = kitchenSearchTerm;
  }

  renderKitchenPicker(dataset, selectedIds);
  renderKitchenMatches(dataset, selectedIds);
}

async function initKitchenPage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  const selectedIds = getKitchenSelected();

  // Count how many recipes use each ingredient so staples show first
  const usageCounts = {};
  for (const r of dataset.recipes) {
    for (const line of r.ingredients || []) {
      const id = line.ingredientId;
      usageCounts[id] = (usageCounts[id] || 0) + 1;
    }
  }

  kitchenSortedIngredients = [];
  for (const ing of dataset.ingredients) {
    if ((usageCounts[ing.id] || 0) > 0 && ing.id !== 'ing-water') {
      kitchenSortedIngredients.push(ing);
    }
  }
  kitchenSortedIngredients.sort((a, b) => (usageCounts[b.id] || 0) - (usageCounts[a.id] || 0));

  TOK.initChrome(dataset, KITCHEN_COPY, () => renderKitchenPage(dataset, selectedIds));
  renderKitchenPage(dataset, selectedIds);

  const filterInput = document.getElementById('kitchen-filter-input');
  if (filterInput) {
    filterInput.addEventListener('input', (e) => {
      kitchenSearchTerm = e.target.value;
      renderKitchenPicker(dataset, selectedIds);
    });
  }

  const clearBtn = document.getElementById('clear-kitchen-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      selectedIds.length = 0;
      saveKitchenSelected(selectedIds);
      renderKitchenPicker(dataset, selectedIds);
      renderKitchenMatches(dataset, selectedIds);
    });
  }
}

initKitchenPage();
