// Assigned: SAMBATH - Culture and Festivals
const CULTURE_COPY = {
  en: {
    eyebrow: 'Culinary Heritage',
    title: 'Cambodian Food Culture & Festivals',
    lead: 'Explore the history, ingredients, etiquette, and seasonal festival traditions behind Khmer cuisine.',
    festivalsTitle: 'Festival Foods',
    articlesTitle: 'Culture Articles',
    readMore: 'Read full article',
    relatedDishes: 'Related dishes',
  },
  km: {
    eyebrow: 'មរតកវប្បធម៌ម្ហូប',
    title: 'វប្បធម៌ម្ហូប និងពិធីបុណ្យខ្មែរ',
    lead: 'ស្វែងយល់ពីប្រវត្តិ គ្រឿងផ្សំ សុជីវធម៌ និងម្ហូបប្រពៃណីក្នុងពិធីបុណ្យរបស់កម្ពុជា។',
    festivalsTitle: 'ម្ហូបក្នុងពិធីបុណ្យ',
    articlesTitle: 'អត្ថបទវប្បធម៌',
    readMore: 'អានអត្ថបទពេញ',
    relatedDishes: 'ម្ហូបដែលពាក់ព័ន្ធ',
  },
};

function renderCultureDishes(dataset, dishIds, limit, lang) {
  const TOK = window.TOK;
  let pillsHtml = '';
  let count = 0;
  for (const id of dishIds || []) {
    const dish = dataset.dishById[id];
    if (!dish) continue;
    pillsHtml += `<a href="./dish.html?slug=${encodeURIComponent(dish.slug)}" class="pill">${TOK.escapeHtml(TOK.localize(dish.name, lang))}</a>`;
    count += 1;
    if (limit && count >= limit) break;
  }
  return pillsHtml;
}

function renderCulturePage(dataset) {
  const TOK = window.TOK;
  const lang = TOK.getLang();
  const c = CULTURE_COPY[lang];
  TOK.applyTranslations(CULTURE_COPY);

  const festivalsGrid = document.getElementById('festivals-grid');
  if (festivalsGrid) {
    let festHtml = '';
    for (const f of dataset.festivals) {
      const pills = renderCultureDishes(dataset, f.relatedDishIds, 0, lang);
      festHtml += `
        <article class="culture-card">
          <h3>${TOK.escapeHtml(TOK.localize(f.name, lang))}</h3>
          <p>${TOK.escapeHtml(TOK.localize(f.description, lang))}</p>
          ${pills ? `<div class="tag-list">${pills}</div>` : ''}
        </article>
      `;
    }
    festivalsGrid.innerHTML = festHtml;
  }

  const articlesGrid = document.getElementById('articles-grid');
  if (articlesGrid) {
    let artHtml = '';
    for (const art of dataset.culture) {
      const pills = renderCultureDishes(dataset, art.relatedDishIds, 5, lang);
      const isHash = window.location.hash === `#${art.slug}`;
      artHtml += `
        <article class="culture-card" id="${TOK.escapeHtml(art.slug)}">
          <h3>${TOK.escapeHtml(TOK.localize(art.title, lang))}</h3>
          <p>${TOK.escapeHtml(TOK.localize(art.summary, lang))}</p>
          <details ${isHash ? 'open' : ''}>
            <summary class="culture-summary-toggle">${TOK.escapeHtml(c.readMore)}</summary>
            <div class="culture-body">${TOK.escapeHtml(TOK.localize(art.body, lang))}</div>
          </details>
          ${
            pills
              ? `<div class="tag-list"><span class="tag-label">${TOK.escapeHtml(c.relatedDishes)}:</span>${pills}</div>`
              : ''
          }
        </article>
      `;
    }
    articlesGrid.innerHTML = artHtml;
  }
}

async function initCulturePage() {
  const TOK = window.TOK;
  const dataset = await TOK.loadDataset();
  TOK.initChrome(dataset, CULTURE_COPY, () => renderCulturePage(dataset));
  renderCulturePage(dataset);
}

initCulturePage();
