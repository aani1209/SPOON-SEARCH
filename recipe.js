const mealUrl = (q) => `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`;
const cocktailUrl = (q) => `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`;

const searchBtn = document.getElementById('searchBtn');
const clearBtn = document.getElementById('clearBtn');
const resultDiv = document.getElementById('result');
const input = document.getElementById('dishInput');

function fetchJson(url) {
  return fetch(url).then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

function formatIngredients(item, count = 20) {
  let html = '';
  for (let i = 1; i <= count; i++) {
    const ing = item[`strIngredient${i}`];
    const meas = item[`strMeasure${i}`];
    if (ing && ing.trim()) {
      html += `<li>${ing}${meas ? ` - ${meas}` : ''}</li>`;
    }
  }
  return html;
}

function getFavKey(item) {
  
  return item.idMeal ? `meal_${item.idMeal}` : `drink_${item.idDrink}`;
}

function isFavorited(item) {
  const key = getFavKey(item);
  return localStorage.getItem(key) !== null;
}

function toggleFavorite(item) {
  const key = getFavKey(item);
  if (isFavorited(item)) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, JSON.stringify(item));
  }
  renderFavorites();
  renderResults(currentResults); 
}

function createSaveButton(item) {
  const favorited = isFavorited(item);
  return `
    <button class="save-btn" data-id="${getFavKey(item)}" data-type="${item.idMeal ? 'meal' : 'drink'}">
      ${favorited ? 'Unsave' : 'Save'}
    </button>
  `;
}

function createMealCard(meal) {
  return `
    <div class="card" tabindex="0">
      <h2>${meal.strMeal} (MealDB)</h2>
      <img src="${meal.strMealThumb}" alt="${meal.strMeal}" />
      <h3>Ingredients:</h3>
      <ul>${formatIngredients(meal)}</ul>
      <h3>Instructions:</h3>
      <p>${meal.strInstructions}</p>
      ${createSaveButton(meal)}
    </div>
  `;
}

function createDrinkCard(drink) {
  return `
    <div class="card" tabindex="0">
      <h2>${drink.strDrink} (CocktailDB)</h2>
      <img src="${drink.strDrinkThumb}" alt="${drink.strDrink}" />
      <h3>Ingredients:</h3>
      <ul>${formatIngredients(drink, 15)}</ul>
      <h3>Instructions:</h3>
      <p>${drink.strInstructions}</p>
      ${createSaveButton(drink)}
    </div>
  `;
}

let currentResults = { meals: [], drinks: [] };

async function searchRecipe() {
  const q = input.value.trim();
  if (!q) {
    resultDiv.innerHTML = '<p>Please enter a search term.</p>';
    return;
  }
  resultDiv.innerHTML = '<p>Loading...</p>';
  try {
    const [mealData, drinkData] = await Promise.all([
      fetchJson(mealUrl(q)),
      fetchJson(cocktailUrl(q))
    ]);

    currentResults.meals = mealData.meals || [];
    currentResults.drinks = drinkData.drinks || [];

    renderResults(currentResults);
    renderFavorites();

  } catch (err) {
    resultDiv.innerHTML = `<p>Error: ${err.message}</p>`;
  }
}

function renderResults({ meals, drinks }) {
  resultDiv.innerHTML = '';

  if (meals.length > 0) {
    meals.forEach(meal => {
      resultDiv.innerHTML += createMealCard(meal);
    });
  } else {
    resultDiv.innerHTML += '<p>No meals found.</p>';
  }

  if (drinks.length > 0) {
    drinks.forEach(drink => {
      resultDiv.innerHTML += createDrinkCard(drink);
    });
  } else {
    resultDiv.innerHTML += '<p>No cocktails found.</p>';
  }
}

function renderFavorites() {
  const favContainer = document.getElementById('favorites');
  if (!favContainer) return;

  favContainer.innerHTML = '<h2>Favorites</h2>';

  const keys = Object.keys(localStorage).filter(k => k.startsWith('meal_') || k.startsWith('drink_'));
  if (keys.length === 0) {
    favContainer.innerHTML += '<p>No favorites saved yet.</p>';
    return;
  }

  keys.forEach(key => {
    const item = JSON.parse(localStorage.getItem(key));
    if (key.startsWith('meal_')) {
      favContainer.innerHTML += createMealCard(item);
    } else {
      favContainer.innerHTML += createDrinkCard(item);
    }
  });
}

function clearResults() {
  input.value = '';
  resultDiv.innerHTML = '';
  const favContainer = document.getElementById('favorites');
  if (favContainer) favContainer.innerHTML = '';
  currentResults = { meals: [], drinks: [] };
}

searchBtn.addEventListener('click', searchRecipe);
clearBtn.addEventListener('click', clearResults);
input.addEventListener('keypress', e => {
  if (e.key === 'Enter') searchRecipe();
});


document.body.addEventListener('click', e => {
  if (e.target.classList.contains('save-btn')) {
    const btn = e.target;
    const id = btn.dataset.id;
    const type = btn.dataset.type;

    let item = null;
    if (type === 'meal') {
      item = [...currentResults.meals, ...getFavoritesByType('meal')].find(i => `meal_${i.idMeal}` === id);
    } else if (type === 'drink') {
      item = [...currentResults.drinks, ...getFavoritesByType('drink')].find(i => `drink_${i.idDrink}` === id);
    }
    if (item) toggleFavorite(item);
  }
});

function getFavoritesByType(type) {
  return Object.keys(localStorage)
    .filter(k => k.startsWith(type + '_'))
    .map(k => JSON.parse(localStorage.getItem(k)));
}