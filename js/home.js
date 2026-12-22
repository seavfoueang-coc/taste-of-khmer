// Assigned: FOU - Homepage
const HOME_COPY = {
  en: {
    eyebrow: 'Cambodian Culinary Archive',
    heroTitle: 'Taste of Khmer',
    heroLead: 'Explore authentic Cambodian dishes, traditional recipes, and local ingredients — in Khmer and English.',
    ctaExplore: 'Explore All Dishes',
    ctaKitchen: 'Open My Kitchen',
    statDishes: 'Traditional Dishes',
    statRecipes: 'Step-by-Step Recipes',
    statPhotos: 'Curated Food Photos',
    searchTitle: 'Find a Cambodian dish',
    searchLead: 'Type a dish name in English or Khmer to jump directly to its recipe.',
    catEyebrow: 'Browse by course',
    catTitle: 'Categories',
    catLead: 'Start with soups and stews, main dishes, rice & noodles, or traditional Khmer desserts.',
    catAll: 'View all dishes →',
    featEyebrow: 'Featured dishes',
    featTitle: 'Popular Khmer Classics',
    featLead: 'Twelve documented Cambodian dishes with curated photography and bilingual recipes.',
    featAll: 'Explore all 69 dishes →',
    cultureEyebrow: 'Culinary heritage',
    cultureTitle: 'Culture & Traditions',
    cultureLead: 'Learn about kroeung herb pastes, fermented prahok, royal Khmer cooking, and festival foods.',
    cultureAll: 'Read all culture articles →',
  },
  km: {
    eyebrow: 'បណ្ណាល័យម្ហូបខ្មែរ',
    heroTitle: 'រសជាតិខ្មែរ',
    heroLead: 'ស្វែងយល់ពីម្ហូបប្រពៃណីខ្មែរ រូបមន្តធ្វើម្ហូប និងគ្រឿងផ្សំក្នុងស្រុក ជាភាសាខ្មែរ និងអង់គ្លេស។',
    ctaExplore: 'ស្វែងរកម្ហូបទាំងអស់',
    ctaKitchen: 'បើកផ្ទះបាយខ្ញុំ',
    statDishes: 'ម្ហូបប្រពៃណី',
    statRecipes: 'រូបមន្តលម្អិត',
    statPhotos: 'រូបភាពម្ហូប',
    searchTitle: 'ស្វែងរកម្ហូបខ្មែរ',
    searchLead: 'វាយឈ្មោះម្ហូបជាភាសាខ្មែរ ឬអង់គ្លេស ដើម្បីចូលមើលរូបមន្តភ្លាមៗ។',
    catEyebrow: 'ជ្រើសរើសតាមប្រភេទ',
    catTitle: 'ប្រភេទម្ហូប',
    catLead: 'ចាប់ផ្ដើមជាមួយសម្ល ម្ហូបគោល បាយ និងមី ឬបង្អែមខ្មែរ។',
    catAll: 'មើលម្ហូបទាំងអស់ →',
    featEyebrow: 'ម្ហូបពេញនិយម',
    featTitle: 'ម្ហូបខ្មែរដ៏ល្បីល្បាញ',
    featLead: 'ម្ហូបខ្មែរ ១២ មុខដែលមានរូបភាព និងរូបមន្តពីរភាសា។',
    featAll: 'ស្វែងរកម្ហូបទាំង ៦៩ មុខ →',
    cultureEyebrow: 'មរតកវប្បធម៌ម្ហូប',
    cultureTitle: 'វប្បធម៌ និងប្រពៃណី',
    cultureLead: 'ស្វែងយល់ពីគ្រឿងបុក ប្រហុក ម្ហូបរាជវាំង និងម្ហូបប្រពៃណីក្នុងពិធីបុណ្យ។',
    cultureAll: 'អានអត្ថបទវប្បធម៌ទាំងអស់ →',
  },
};

const FEATURED_SLUGS = [
  'fish-amok',
  'beef-lok-lak',
  'samlor-korko',
  'num-banhchok',
  'pork-and-rice',
  'kuy-teav',
  'prahok-ktis',
  'teuk-kroeung',
  'caramelized-pork-and-eggs',
  'fried-fish-ginger-soybeans',
  'green-mango-salad',
  'grilled-pressed-bananas',
];

function homeDishMatchesSearch(dish, query) {
  const en = dish.name && dish.name.en ? dish.name.en.toLowerCase() : '';
  const km = dish.name && dish.name.km ? dish.name.km.toLowerCase() : '';
  if (en.includes(query) || km.includes(query)) return true;

  for (const alias of dish.aliases || []) {
    if (String(alias).toLowerCase().includes(query)) return true;
  }
  for (const tr of dish.transliterations || []) {
    if (String(tr).toLowerCase().includes(query)) return true;
  }
  return false;
}

function renderHome(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const t = TOK.UI_TEXT[lang];
  TOK.applyTranslations(HOME_COPY);

  let photoCount = 0;
  for (const d of dataset.dishes) {
    if (d.mediaIds && d.mediaIds.length > 0) photoCount += 1;
  }

  document.getElementById('stat-dishes').textContent = String(dataset.dishes.length);
  document.getElementById('stat-recipes').textContent = String(dataset.recipes.length);
  document.getElementById('stat-photos').textContent = String(photoCount);

  const searchInput = document.getElementById('home-search-input');
  if (searchInput) searchInput.placeholder = t.searchPlaceholder;

  // Assigned: FOU - Meal-time quick links
  const mealBar = document.getElementById('home-meal-bar');
  if (mealBar) {
    let mealHtml = '';
    for (const m of TOK.MEAL_OPTIONS) {
      const href = m.id ? `./explore.html?meal=${encodeURIComponent(m.id)}` : './explore.html';
      const allClass = m.id === '' ? ' is-all' : '';
      mealHtml += `<a class="meal-chip${allClass}" href="${href}">${TOK.escapeHtml(t[m.uiKey])}</a>`;
    }
    mealBar.innerHTML = mealHtml;
  }

  // Assigned: SHARE - Featured course cards
  const featuredCatIds = ['cat-soups-stews', 'cat-main-dishes', 'cat-rice-noodles', 'cat-desserts'];
  const categoriesEl = document.getElementById('home-categories');
  let catHtml = '';
  for (const catId of featuredCatIds) {
    const cat = dataset.categoryById[catId];
    if (!cat) continue;

    let count = 0;
    let samplePhoto = null;
    for (const d of dataset.dishes) {
      if (d.categoryIds && d.categoryIds.includes(catId)) {
        count += 1;
        if (!samplePhoto) samplePhoto = TOK.getDishPhoto(dataset, d);
      }
    }

    const catTitle = TOK.cleanCategoryLabel(TOK.localize(cat.name, lang));
    catHtml += `
      <a class="category-card" href="./explore.html?category=${encodeURIComponent(cat.slug)}">
        ${samplePhoto ? `<img src="./${TOK.escapeHtml(samplePhoto.path)}" alt="${TOK.escapeHtml(catTitle)}" loading="lazy">` : ''}
        <div class="category-card-body">
          <h3 class="category-card-title">${TOK.escapeHtml(catTitle)}</h3>
          <span class="category-card-count">${TOK.escapeHtml(t.dishesCount(count))}</span>
        </div>
      </a>
    `;
  }
  categoriesEl.innerHTML = catHtml;

  // Assigned: FOU - Featured Khmer classics
  const featuredEl = document.getElementById('home-featured');
  let featuredHtml = '';
  for (const slug of FEATURED_SLUGS) {
    const dish = dataset.dishBySlug[slug];
    if (dish && TOK.getDishPhoto(dataset, dish)) {
      featuredHtml += TOK.renderDishCardHtml(dataset, dish, lang);
    }
  }
  featuredEl.innerHTML = featuredHtml;
  TOK.bindSaveButtons(featuredEl);

  // Assigned: SAMBATH - Culture preview cards
  const cultureEl = document.getElementById('home-culture');
  let cultureHtml = '';
  const previewCount = Math.min(4, dataset.culture.length);
  for (let i = 0; i < previewCount; i += 1) {
    const art = dataset.culture[i];
    cultureHtml += `
      <article class="culture-card">
        <h3><a href="./culture.html#${encodeURIComponent(art.slug)}">${TOK.escapeHtml(TOK.localize(art.title, lang))}</a></h3>
        <p>${TOK.escapeHtml(TOK.localize(art.summary, lang))}</p>
      </article>
    `;
  }
  cultureEl.innerHTML = cultureHtml;
}

// Assigned: FOU - Search suggestions
function bindHomeSearch(dataset) {
  const TOK = window.TOK;
  const form = document.getElementById('home-search-form');
  const input = document.getElementById('home-search-input');
  const list = document.getElementById('home-autocomplete');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    window.location.href = q ? `./explore.html?q=${encodeURIComponent(q)}` : './explore.html';
  });

  input.addEventListener('input', () => {
    const lang = TOK.getLang();
    const q = input.value.trim().toLowerCase();
    if (!q) {
      list.classList.add('hidden');
      list.innerHTML = '';
      return;
    }

    const matches = [];
    for (const d of dataset.dishes) {
      if (homeDishMatchesSearch(d, q)) {
        matches.push(d);
        if (matches.length >= 7) break;
      }
    }

    if (matches.length === 0) {
      list.classList.add('hidden');
      list.innerHTML = '';
      return;
    }

    let listHtml = '';
    for (const d of matches) {
      const subName = lang === 'km' ? (d.name && d.name.en ? d.name.en : '') : (d.name && d.name.km ? d.name.km : '');
      listHtml += `
        <li class="autocomplete-item">
          <a href="./dish.html?slug=${encodeURIComponent(d.slug)}">
            <span>${TOK.escapeHtml(TOK.localize(d.name, lang))}</span>
            <span class="autocomplete-sub">${TOK.escapeHtml(subName)}</span>
          </a>
        </li>
      `;
    }
    list.innerHTML = listHtml;
    list.classList.remove('hidden');
  });

  document.addEventListener('click', (e) => {
    const searchBox = document.querySelector('.search-box');
    if (searchBox && !searchBox.contains(e.target)) {
      list.classList.add('hidden');
    }
  });
}

async function initHomePage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  TOK.initChrome(dataset, HOME_COPY, () => renderHome(dataset));
  bindHomeSearch(dataset);
  renderHome(dataset);
}

initHomePage();
