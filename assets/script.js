// assets/script.js
// يعمل في index + countries + country
// يعتمد على وجود ملف data/countries.json

(function(){
  // مساعدة: جلب JSON
  async function loadCountries(){
    const res = await fetch('data/countries.json');
    const data = await res.json();
    return data;
  }

  // بناء بطاقة بلد (مختصرة)
  function countryCardHTML(country){
    return `
      <div class="card">
        <img class="flag" src="${country.flag || 'images/flags/placeholder.png'}" alt="علم ${country.name}">
        <div class="meta">
          <h3>${country.name} <small style="color:var(--muted);font-weight:600">(${country.code})</small></h3>
          <p>العاصمة: ${country.capital} · السكان: ${numberWithCommas(country.population)}</p>
          <a class="btn" href="country.html?id=${encodeURIComponent(country.code)}">عرض التفاصيل</a>
        </div>
      </div>
    `;
  }

  function numberWithCommas(x){
    if (!x && x !== 0) return '-';
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // INIT Featured on index
  window.initFeatured = async function(targetId, limit=6){
    const el = document.getElementById(targetId);
    if(!el) return;
    const countries = await loadCountries();
    // اختر أول 6 أو عشوائي
    const list = countries.slice(0, limit);
    el.innerHTML = list.map(countryCardHTML).join('');
  }

  // INIT Country List page
  window.initCountryList = async function(opts){
    const grid = document.getElementById(opts.gridId);
    const search = document.getElementById(opts.searchId);
    const region = document.getElementById(opts.regionId);
    const clearBtn = document.getElementById(opts.clearId);

    if (!grid) return;
    const countries = await loadCountries();
    let filtered = countries.slice();

    function renderList(){
      if (filtered.length === 0){
        grid.innerHTML = '<p style="color:var(--muted)">لا توجد نتائج.</p>';
        return;
      }
      grid.innerHTML = filtered.map(countryCardHTML).join('');
    }

    function applyFilters(){
      const q = (search.value||'').trim().toLowerCase();
      const r = (region.value||'').trim();
      filtered = countries.filter(c=>{
        const matchesQ = !q || (c.name||'').toLowerCase().includes(q) || (c.capital||'').toLowerCase().includes(q) || (c.languages||[]).join(' ').toLowerCase().includes(q) || (c.code||'').toLowerCase() === q;
        const matchesR = !r || (c.region||'') === r;
        return matchesQ && matchesR;
      });
      renderList();
    }

    search.addEventListener('input', applyFilters);
    region.addEventListener('change', applyFilters);
    clearBtn.addEventListener('click', ()=>{
      search.value='';
      region.value='';
      applyFilters();
    });

    // عرض مبدئي
    applyFilters();
  }

  // Render country detail page
  window.renderCountryDetail = async function(code){
    const container = document.getElementById('countryDetail');
    if(!container) return;
    const countries = await loadCountries();
    const country = countries.find(c => c.code.toLowerCase() === code.toLowerCase());
    if(!country){
      container.innerHTML = '<p>البلد غير موجود. <a href="countries.html">عودة إلى القائمة</a></p>';
      return;
    }

    document.title = `تفاصيل - ${country.name}`;
    const languages = (country.languages || []).join(', ') || '-';
    const region = country.region || '-';
    const subregion = country.subregion || '-';

    const isFav = isFavorite(country.code);

    container.innerHTML = `
      <div class="country-detail">
        <div class="country-head">
          <img src="${country.flag || 'images/flags/placeholder.png'}" alt="علم ${country.name}">
          <div>
            <h1>${country.name} <small style="color:var(--muted)">(${country.code})</small></h1>
            <p style="color:var(--muted);margin-top:8px">${country.tagline || ''}</p>
            <div style="margin-top:10px">
              <a class="btn" href="https://www.google.com/search?q=${encodeURIComponent(country.name + ' country')}" target="_blank" rel="noopener">بحث سريع</a>
              <button id="favBtn" class="btn outline" style="margin-inline-start:8px">${isFav ? 'إزالة من المفضلة ♥' : 'أضف للمفضلة ♡'}</button>
            </div>
          </div>
        </div>

        <div class="country-stats" style="margin-top:18px">
          <div class="stat"><strong>العاصمة</strong><div>${country.capital || '-'}</div></div>
          <div class="stat"><strong>السكان</strong><div>${numberWithCommas(country.population)}</div></div>
          <div class="stat"><strong>المساحة (كم²)</strong><div>${country.area ? numberWithCommas(country.area) : '-'}</div></div>
          <div class="stat"><strong>المنطقة</strong><div>${region}</div></div>
          <div class="stat"><strong>المنطقة الفرعية</strong><div>${subregion}</div></div>
          <div class="stat"><strong>اللغات</strong><div>${languages}</div></div>
        </div>

        <section style="margin-top:18px">
          <h3>نبذة</h3>
          <p style="color:var(--muted)">${country.description || 'لا توجد نبذة متوفرة.'}</p>
        </section>
      </div>
    `;

    document.getElementById('favBtn').addEventListener('click', ()=>{
      toggleFavorite(country.code);
      document.getElementById('favBtn').textContent = isFavorite(country.code) ? 'إزالة من المفضلة ♥' : 'أضف للمفضلة ♡';
    });
  }

  // Favorites (localStorage)
  const FAV_KEY = 'wb_favorites_v1';
  function getFavorites(){
    try{
      const raw = localStorage.getItem(FAV_KEY);
      return raw ? JSON.parse(raw) : [];
    }catch(e){ return [];}
  }
  function saveFavorites(arr){ localStorage.setItem(FAV_KEY, JSON.stringify(arr)); }
  function isFavorite(code){
    return getFavorites().includes(code.toUpperCase());
  }
  function toggleFavorite(code){
    const arr = getFavorites().map(c=>c.toUpperCase());
    const idx = arr.indexOf(code.toUpperCase());
    if(idx === -1) arr.push(code.toUpperCase()); else arr.splice(idx,1);
    saveFavorites(arr);
  }

  // responsive menu toggle
  document.addEventListener('DOMContentLoaded', ()=>{
    const btn = document.getElementById('menuToggle');
    if(btn){
      btn.addEventListener('click', ()=>{
        const nav = document.querySelector('.main-nav');
        if(nav) nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
      });
    }
  });

})();
