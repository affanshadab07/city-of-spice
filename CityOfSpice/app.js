(()=>{'use strict';
const KEY='cityofspice_menu_hybrid_20261128_v5', PINKEY='cityofspice_staff_pin_v1', CARTKEY='cityofspice_cart_hybrid_20261116_v4';
const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+(Number(n)||0).toFixed(2);const mkid=()=> 'dish-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
let menu=loadMenu(),cart=read(CARTKEY,{}),category='All dishes',term='',authorized=false,adminTab='dishes';
function read(key,fallback){try{const x=localStorage.getItem(key);return x===null?structuredClone(fallback):JSON.parse(x)}catch{return JSON.parse(JSON.stringify(fallback))}}
function loadMenu() {
  const published = window.SEED_MENU;
  const saved = read(KEY, published);
  if (!Array.isArray(saved)) return published.map(sanitize);
  const publishedDishes = new Map(published.map(dish => [dish.id, dish]));
  return saved.filter(dish => dish && typeof dish === 'object').map(dish => {
    const item = sanitize(dish);
    const source = publishedDishes.get(item.id);
    if (!item.image && !item.photoRemoved) item.image = source?.image || '';
    if (source?.detailDescription && item.description === source.description) {
      item.detailDescription = source.detailDescription;
    }
    return item;
  });
}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{toast('Storage is full. Export a backup and use smaller photos.');return false}}
function sanitize(x){return {id:String(x.id||mkid()),name:String(x.name||'Unnamed dish'),price:Math.max(0,Number(x.price)||0),category:String(x.category||'Other'),description:String(x.description||''),detailDescription:typeof x.detailDescription==='string'?x.detailDescription:'',emoji:String(x.emoji||'🍽️'),tags:Array.isArray(x.tags)?x.tags.filter(t=>['vegetarian','vegan','spicy'].includes(t)):[],available:!!x.available,image:typeof x.image==='string'&&(x.image.startsWith('data:image/')||x.image.startsWith('images/'))?x.image:'',photoRemoved:x.photoRemoved===true,special:['curry','choice'].includes(x.special)?x.special:'',choices:Array.isArray(x.choices)?x.choices.map(String):[],spiceCustomizable:typeof x.spiceCustomizable==='boolean'?x.spiceCustomizable:undefined}}
const SPICE_LEVELS=['Mild','Medium','Spicy'];
const SPICE_DEFAULT_CATEGORIES=new Set(['Vegetarian Appetizers','Non-Vegetarian Appetizers','Dosas','Indo-Chinese Rice & Noodles','Indo-Chinese Rice and Noodles','Vegan Curries','Vegetarian Curries','Hyderabadi Biryani','Wraps']);
function spiceEnabled(d){return d.special==='curry'||(d.special!=='choice'&&(typeof d.spiceCustomizable==='boolean'?d.spiceCustomizable:SPICE_DEFAULT_CATEGORIES.has(d.category)));}
function spicePicker(id='spiceLevel'){return `<div class="spice-choice"><div class="spice-title">Choose your spice level <span>Preparation requests are subject to staff confirmation</span></div><div class="spice-options" role="group" aria-label="Spice level">${SPICE_LEVELS.map((level,i)=>`<label><input type="radio" name="${esc(id)}" value="${level}" ${i===1?'checked':''}><span>${level==='Mild'?'🌿':level==='Medium'?'🌶️':'🔥'} ${level}</span></label>`).join('')}</div></div>`;}
function selectedSpice(id='spiceLevel'){return document.querySelector(`input[name="${id}"]:checked`)?.value||'Medium';}
function addCartItems(id, quantity, bread) {
  cart[id] = Math.min(99, (Number(cart[id]) || 0) + quantity);
  if (bread) cart[bread.id] = Math.min(99, (Number(cart[bread.id]) || 0) + bread.quantity);
  persist(CARTKEY, cart);
  renderCartCount();
}
function addSpiced(d,level,quantity=1,bread){addCartItems('spice|'+d.id+'|'+level,quantity,bread);toast(bread?`${d.name} and ${bread.name} added`:`${d.name} (${level}) added`);}
function toast(message){const el=$('toast');el.textContent=message;el.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.add('hidden'),3300)}
function photo(item,cls=''){return item.image?`<img class="${cls}" src="${item.image}" alt="${esc(item.name)}">`:`<span class="placeholder">${esc(item.emoji||'🍽️')}</span>`}
const SPECIALS_AVAILABILITY = 'Available on select days. Ask us if these are available today.';
const SPECIALS = [
  { id: 'goat-haleem-special', name: 'Goat Haleem', image: 'images/goat-haleem-special.png',
    description: 'Slow-cooked goat, cracked wheat, and lentils in a thick, velvety stew.',
    detailDescription: 'A rich, slow-cooked stew made with tender goat meat, cracked wheat, mixed lentils, ghee, and aromatic spices pounded into a thick, velvety texture.',
  },
  { id: 'beef-nihari-special', name: 'Spicy Beef Nihari', image: 'images/beef-nihari-special.png',
    description: 'Fork-tender beef in a spicy gravy, served with warm naan.',
    detailDescription: 'Slow-cooked beef shank and bone-in cuts simmered in a rich, velvety spice gravy until fork-tender. Finished with julienned ginger, fresh cilantro, green chilies, and a squeeze of lemon. Served with warm naan.',
  },
].map(dish => ({
  ...dish, category: 'Specials',
  price: 19.99, available: true, tags: [],
}));
function findDish(id) {
  return menu.find(dish => dish.id === id) || SPECIALS.find(dish => dish.id === id);
}
const CATEGORY_ORDER = [
  'Vegetarian Appetizers', 'Non-Vegetarian Appetizers',
  'Dosas', 'Wraps', 'Vegan Curries', 'Vegetarian Curries', 'Non-Vegetarian Curries',
  'Hyderabadi Biryani', 'Indo-Chinese Rice & Noodles', 'Indian Breads', 'Specials',
  'Desserts', 'Drinks',
];
function categories() {
  const present = new Set(menu.map(dish => dish.category));
  present.add('Specials');
  const known = CATEGORY_ORDER.filter(name => present.delete(name));
  const afterMains = known.findIndex(name => name === 'Desserts' || name === 'Drinks');
  known.splice(afterMains === -1 ? known.length : afterMains, 0, ...[...present].sort((a, b) => a.localeCompare(b)));
  return known;
}
function menuMatches(dish) {
  if (term) {
    return [
      dish.name, dish.description, dish.detailDescription, dish.category, ...dish.choices,
      ...dish.tags.filter(tag => tag === 'vegetarian' || tag === 'vegan'),
    ].join(' ').toLowerCase().includes(term);
  }
  return category === 'All dishes' || category === dish.category;
}

function showMenu() {
  const orderedCategories = categories();
  const cats = ['All dishes', ...orderedCategories];
  const activeCategory = term ? 'All dishes' : category;
  $('categories').innerHTML = cats.map(c => `<button class="cat ${activeCategory===c?'active':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  document.querySelectorAll('[data-cat]').forEach(button => button.onclick = () => {
    category = button.dataset.cat;
    term = '';
    $('search').value = '';
    showMenu();
  });
  if (activeCategory === 'Specials') {
    $('resultsInfo').innerHTML = `<strong class="special-availability">${esc(SPECIALS_AVAILABILITY)}</strong>`;
    $('dishGrid').innerHTML = SPECIALS.map(dish => `
      <article class="dish-card special-menu-card">
        <button class="special-poster" type="button" data-photo="${esc(dish.id)}" aria-label="View full poster for ${esc(dish.name)}">
          ${photo(dish)}
        </button>
        <div class="dish-content">
          <h3>${esc(dish.name)}</h3>
          <p>${esc(dish.description)}</p>
          <div class="dish-bottom">
            <span class="price">${money(dish.price)}</span>
            <button type="button" class="btn btn-gold" data-detail="${esc(dish.id)}">Add to dish list</button>
          </div>
        </div>
      </article>`).join('');
    $('empty').classList.add('hidden');
    $('dishGrid').querySelectorAll('[data-photo]').forEach(button => {
      button.onclick = () => viewDishPhoto(button.dataset.photo);
    });
    $('dishGrid').querySelectorAll('[data-detail]').forEach(button => {
      button.onclick = () => detail(button.dataset.detail);
    });
    renderCartCount();
    return;
  }
  const ranks = new Map(orderedCategories.map((name, index) => [name, index]));
  const list = menu.filter(menuMatches).sort((a, b) => ranks.get(a.category) - ranks.get(b.category));
  $('resultsInfo').textContent = term
    ? `Showing ${list.length} of ${menu.length} dishes across the full menu`
    : `Showing ${list.length} of ${menu.length} dishes`;
 $('dishGrid').innerHTML=list.map(d=>`<article class="dish-card ${d.available?'':'unavailable'}"><div class="dish-photo">${photo(d)}${d.image?`<button type="button" class="photo-view-label" data-photo="${esc(d.id)}" aria-label="View full photo of ${esc(d.name)}">View photo</button>`:''}${!d.available?'<span class="pill photo-badge">Unavailable</span>':''}</div><div class="dish-content"><h3><button type="button" class="dish-open" data-detail="${esc(d.id)}" aria-label="Read about ${esc(d.name)}">${esc(d.name)}</button></h3><p>${esc(d.description)}</p><div class="tag-row">${d.tags.includes('vegan')?'<span class="tag">🥬 vegan</span>':d.tags.includes('vegetarian')?'<span class="tag">🥬 vegetarian</span>':''}</div><div class="dish-bottom"><span class="price">${d.special==='curry'?'Choose protein':d.price?money(d.price):'Ask staff'}</span></div></div></article>`).join('');$('empty').classList.toggle('hidden',!!list.length);document.querySelectorAll('[data-detail]').forEach(x=>x.onclick=()=>detail(x.dataset.detail));document.querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>viewDishPhoto(button.dataset.photo));
  renderCartCount();
}
function open(content,wide=false){$('dialog').innerHTML=content;$('dialog').classList.toggle('wide',wide);$('modalLayer').classList.remove('hidden');$('modalLayer').setAttribute('aria-hidden','false');$('dialog').querySelectorAll('[data-close]').forEach(b=>b.onclick=close)}
function close(){$('modalLayer').classList.add('hidden');$('modalLayer').setAttribute('aria-hidden','true');$('dialog').innerHTML=''}$('modalBackdrop').onclick=close;document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
function viewDishPhoto(id) {
  const dish = findDish(id);
  if (!dish?.image) return;
  open(`<div class="modal-head"><h2 class="modal-title">${esc(dish.name)}</h2><button class="close" data-close aria-label="Close photo">×</button></div>${photo(dish, 'full-dish-photo')}`, true);
}
const CURRY_RICE_NOTE = 'Served with a small bowl of rice.';
function curryBreadSuggestions() {
  const breads = menu.filter(dish => dish.category === 'Indian Breads' && dish.available);
  if (!breads.length) return '';
  const plainNaan = breads.findIndex(dish => dish.name.trim().toLowerCase() === 'plain naan');
  if (plainNaan > 0) breads.unshift(...breads.splice(plainNaan, 1));
  return `<section class="curry-bread">
    <h3>Goes well with bread</h3>
    <div class="curry-bread-controls">
      <label class="field">Choose a bread
        <select id="curryBread">${breads.map(dish => `<option value="${esc(dish.id)}">${esc(dish.name)} · ${dish.price ? money(dish.price) : 'Ask staff'}</option>`).join('')}</select>
      </label>
      <div class="curry-qty" role="group" aria-label="Bread quantity">
        <button type="button" id="breadMinus" aria-label="Decrease bread quantity" disabled>−</button>
        <b id="breadQuantity" aria-live="polite">0</b>
        <button type="button" id="breadPlus" aria-label="Increase bread quantity">+</button>
      </div>
      <button type="button" class="btn btn-soft" id="addCurryBread" disabled>＋ Add bread</button>
    </div>
  </section>`;
}
function wireCurryBreadSuggestions() {
  const button = $('addCurryBread');
  if (!button) return () => undefined;
  const bread = $('curryBread');
  const minus = $('breadMinus');
  const plus = $('breadPlus');
  let quantity = 0;

  function setQuantity(value) {
    quantity = value;
    $('breadQuantity').textContent = quantity;
    minus.disabled = quantity === 0;
    button.disabled = quantity === 0;
    plus.disabled = quantity === 99;
  }

  minus.onclick = () => setQuantity(quantity - 1);
  plus.onclick = () => setQuantity(quantity + 1);
  bread.onchange = () => setQuantity(0);
  button.onclick = () => {
    add(bread.value, quantity);
    if ($('addCurryBread') === button) setQuantity(0);
  };

  return () => {
    const dish = menu.find(item => item.id === bread.value && item.available);
    if (!dish || !quantity) return undefined;
    const id = spiceEnabled(dish) ? 'spice|' + dish.id + '|Medium' : dish.id;
    return { id, quantity, name: dish.name };
  };
}

function dishQuantityPicker(quantity) {
  return `<div class="curry-qty dish-quantity" role="group" aria-label="Dish quantity">
    <button type="button" data-quantity-minus aria-label="Decrease dish quantity">−</button>
    <output data-quantity-value aria-label="Dish quantity">${quantity}</output>
    <button type="button" data-quantity-plus aria-label="Increase dish quantity">+</button>
  </div>`;
}

function wireDishQuantity(container, quantity, onChange = () => {}) {
  const minus = container.querySelector('[data-quantity-minus]');
  const plus = container.querySelector('[data-quantity-plus]');
  const value = container.querySelector('[data-quantity-value]');
  function update() {
    value.textContent = quantity;
    minus.disabled = quantity <= 1;
    plus.disabled = quantity >= 99;
    onChange(quantity);
  }
  minus.onclick = () => { quantity--; update(); };
  plus.onclick = () => { quantity++; update(); };
  update();
  return () => quantity;
}

function detail(id, quantity = 1) {
  const dish = findDish(id);
  if (!dish) return;
  if (dish.special === 'curry') return curryBuilder(dish, quantity);
  if (dish.special === 'choice') return choiceBuilder(dish, quantity);

  const isCurry = dish.category.endsWith(' Curries');
  const hasSpiceChoice = spiceEnabled(dish);
  open(`<div class="modal-head dish-detail-head">
    <span class="eyebrow dark">${esc(dish.category)}</span>
    <button class="close" data-close aria-label="Close">×</button>
  </div>
  <div class="detail dish-detail">
    <div class="dish-detail-copy">
      <h2>${esc(dish.name)}</h2>
      <p class="dish-description">${esc(dish.detailDescription || dish.description)}</p>
      ${dish.category === 'Specials' ? `<p class="dish-serving-note"><strong class="special-availability">${esc(SPECIALS_AVAILABILITY)}</strong></p>` : ''}
      ${isCurry ? `<p class="dish-serving-note">${CURRY_RICE_NOTE}</p>` : ''}
      ${dish.tags.includes('vegan') ? '<span class="tag dish-detail-tag">Vegan</span>' : dish.tags.includes('vegetarian') ? '<span class="tag dish-detail-tag">Vegetarian</span>' : ''}
    </div>
    <div class="detail-visual">${photo(dish)}</div>
    <div class="dish-order">
      ${hasSpiceChoice ? spicePicker() : ''}
      ${isCurry && dish.available ? curryBreadSuggestions() : ''}
      <div class="dish-order-actions">
        <span class="dish-detail-price" id="detailPrice">${dish.price ? money(dish.price * quantity) : 'Price to confirm'}</span>
        <div class="dish-order-controls">
          ${dish.available ? dishQuantityPicker(quantity) : ''}
          <button class="btn btn-gold" id="detailAdd" ${dish.available ? '' : 'disabled'}>${dish.available ? `Add ${quantity} to dish list` : 'Currently unavailable'}</button>
        </div>
      </div>
      <p class="dish-detail-note">Ask staff about allergens or preparation requests.</p>
    </div>
  </div>`);
  const selectedBread = wireCurryBreadSuggestions();
  if (!dish.available) return;
  const addButton = $('detailAdd');
  const currentQuantity = wireDishQuantity($('dialog'), quantity, count => {
    addButton.textContent = `Add ${count} to dish list`;
    if (dish.price) $('detailPrice').textContent = money(dish.price * count);
  });
  addButton.onclick = () => {
    const bread = selectedBread();
    if (hasSpiceChoice) addSpiced(dish, selectedSpice(), currentQuantity(), bread);
    else add(id, currentQuantity(), bread);
    close();
  };
}

function add(id,quantity=1,bread){const d=findDish(id);if(!d||!d.available)return;if(d.special==='curry'){curryBuilder(d,quantity);return;}if(d.special==='choice'){choiceBuilder(d,quantity);return;}if(spiceEnabled(d)){detail(id,quantity);return;}addCartItems(id,quantity,bread);toast(bread?`${d.name} and ${bread.name} added`:`${d.name} added to your list`)}
function renderCartCount(){const count=Object.values(cart).reduce((a,b)=>a+(Number(b)||0),0);$('cartCount').textContent=count}
const CURRY_PROTEINS=[
 {name:'Lamb',price:19.99},{name:'Goat',price:19.99},{name:'Beef',price:18.99},
 {name:'Shrimp',price:19.99},{name:'Fish',price:17.99},{name:'Chicken',price:17.99}
];
const CURRY_SAUCE_INFO=[
 {name:'Tikka Masala',description:'A creamy tomato-based masala with warm, aromatic spices.',details:"Tikka Masala is a rich and flavorful curry made with marinated, grilled chicken or other proteins cooked in a creamy tomato-based sauce. The dish has a blend of spices that add heat and depth, making it a popular choice for curry lovers. It pairs well with naan or rice.",heat:'Mild–medium'},
 {name:'Butter Masala',description:'Smooth, buttery tomato gravy with a gentle sweetness.',details:"Butter Masala is a rich and creamy curry made with tomatoes, butter, and cream, and typically cooked with chicken, paneer, or other proteins. The dish is mildly spiced and has a smooth texture, offering a balance of sweet and savory flavors. It is often served with naan or rice.",heat:'Mild'},
 {name:'Dum Ka Masala',description:'Slow-cooked, richly spiced gravy with deep savory flavor.',details:"Dum Ka Masala is a flavorful curry where the ingredients are slow-cooked (dum) in a sealed pot to retain the spices' aroma and flavor. Typically made with meat or vegetables, it is cooked in a spiced gravy of onions, tomatoes, and yogurt, resulting in a tender, aromatic dish.",heat:'Medium'},
 {name:'Korma',description:'A mild, fragrant and creamy sauce with warming spices.',details:"Your choice of protein cooked in a mild, creamy sauce with yogurt, ground nuts, and warming spices such as cardamom, cinnamon, and cloves. The sauce is rich and subtly spiced.",heat:'Mild'},
 {name:'Rogan Josh',description:'A fragrant, deeply spiced red curry-style gravy.',details:"Rogan Josh is a flavorful, aromatic curry made with tender pieces of meat, typically lamb, cooked in a base of yogurt, tomatoes, and a variety of spices. The dish is known for its rich red color, which comes from Kashmiri red chili powder, and its aromatic flavor profile.",heat:'Medium'},
 {name:'Chettinad',description:'South Indian-style sauce with roasted spices and pepper.',details:"Chettinad is a South Indian dish known for its fiery heat and rich flavors. Made with a variety of meats or vegetables, it is cooked in a spicy, aromatic gravy made with roasted spices, tamarind, and coconut. This curry is bold, flavorful, and often quite hot.",heat:'Medium–hot'},
 {name:'Curry',description:'A classic Indian curry gravy with balanced aromatic spices.',details:"A classic Indian curry with your choice of protein simmered in an onion and tomato gravy. Aromatic spices give the sauce its warm, savory flavor.",heat:'Medium'},
 {name:'Kadai',description:'A robust masala with peppers and freshly ground spices.',details:"Kadai is a flavorful and aromatic dish made with meat or vegetables cooked in a spicy, tangy sauce. The curry is typically prepared in a \"kadai\" (wok), which gives it a rustic and rich flavor. It often includes bell peppers, onions, tomatoes, and a variety of spices.",heat:'Medium'},
 {name:'Vindaloo',description:'Tangy, garlicky curry with a pronounced chilli kick.',details:"A fiery, tangy curry from Goa. Vinegar and a bold blend of spices give the sauce its sharp finish and pronounced chilli heat. Served with your choice of protein.",heat:'Hot'},
 {name:'Palak/Saag',description:'A gently spiced leafy-green gravy with a savory finish.',details:"Your choice of protein simmered in a smooth, puréed spinach gravy. The greens give the sauce a creamy texture and an earthy, gently spiced flavor.",heat:'Mild–medium'}
];
const CURRY_SAUCES=CURRY_SAUCE_INFO.map(s=>s.name);
function curryBuilder(d, quantity = 1){
 let selected='Tikka Masala';
 open(`<div class="modal-head"><div><span class="eyebrow dark">NON-VEGETARIAN CURRIES</span><h2 class="modal-title">Discover your curry</h2><p class="muted">${esc(d.detailDescription||d.description)}</p><p>${CURRY_RICE_NOTE}</p></div><button class="close" data-close aria-label="Close">×</button></div>
 <div class="curry-config hybrid-curry"><label class="field">1. Choose your protein<select id="curryProtein">${CURRY_PROTEINS.map(p=>`<option value="${esc(p.name)}" ${p.name==='Chicken'?'selected':''} ${p.price===null?'disabled':''}>${esc(p.name)} · ${p.price===null?'Price to confirm':money(p.price)}</option>`).join('')}</select></label>
 <div><div class="sauce-title">2. Choose your sauce <span>Tap a card to read its flavor description</span></div><div class="sauce-grid" id="sauceGrid" role="group" aria-label="Curry sauce styles">${CURRY_SAUCE_INFO.map(s=>`<button type="button" class="sauce-tile ${s.name===selected?'selected':''}" data-sauce="${esc(s.name)}" aria-pressed="${s.name===selected}"><span class="sauce-tile-heading"><strong>${esc(s.name)}</strong><span class="sauce-check" aria-hidden="true">${s.name===selected?'✓':''}</span></span><span class="sauce-desc">${esc(s.description)}</span><span class="sauce-heat">${esc(s.heat)}</span></button>`).join('')}</div></div>
 ${spicePicker("currySpice")}${d.available ? curryBreadSuggestions() : ''}
 <div class="curry-summary" aria-live="polite"><div><small>YOUR SELECTED DISH</small><strong id="currySelection"></strong><span class="curry-summary-desc" id="currySelectedDesc"></span></div><div class="curry-summary-price" id="curryPrice"></div></div>
 <div class="curry-action-row"><div class="curry-qty" aria-label="Quantity"><button type="button" id="curryMinus" aria-label="Decrease quantity">−</button><b id="curryQuantity">1</b><button type="button" id="curryPlus" aria-label="Increase quantity">+</button></div><button type="button" id="addCurry" class="btn btn-gold">＋ Add to my dish list</button></div>
 </div><p class="muted curry-disclaimer">Sauce descriptions and heat levels are illustrative. Ingredients, allergens, preparation and availability must be confirmed with City of Spice staff. Lamb pricing is pending verification.</p>`,true);
 const selectedBread=wireCurryBreadSuggestions();
 const update=()=>{const p=CURRY_PROTEINS.find(x=>x.name===$('curryProtein').value),s=CURRY_SAUCE_INFO.find(x=>x.name===selected);$('currySelection').textContent=p.name+' '+selected+' · '+selectedSpice('currySpice');$('currySelectedDesc').textContent=s.details;$('curryPrice').textContent=p.price===null?'Price to confirm':money(p.price*quantity);$('curryQuantity').textContent=quantity;$('curryMinus').disabled=quantity<=1;$('curryPlus').disabled=quantity>=20;$('addCurry').disabled=p.price===null;$('addCurry').textContent=`Add ${quantity} to dish list`;};
 document.querySelectorAll('[data-sauce]').forEach(b=>b.onclick=()=>{selected=b.dataset.sauce;document.querySelectorAll('[data-sauce]').forEach(x=>{const on=x.dataset.sauce===selected;x.classList.toggle('selected',on);x.setAttribute('aria-pressed',String(on));x.querySelector('.sauce-check').textContent=on?'✓':'';});update()});
 document.querySelectorAll('input[name="currySpice"]').forEach(x=>x.onchange=update);$('curryProtein').onchange=update;$('curryMinus').onclick=()=>{quantity=Math.max(1,quantity-1);update()};$('curryPlus').onclick=()=>{quantity=Math.min(20,quantity+1);update()};
 $('addCurry').onclick=()=>{const p=CURRY_PROTEINS.find(x=>x.name===$('curryProtein').value);if(!p||p.price===null)return toast('Price needs confirmation');const level=selectedSpice('currySpice');const id='curry|'+p.name+'|'+selected+'|'+level;const bread=selectedBread();addCartItems(id,quantity,bread);toast(bread?`${p.name} ${selected} and ${bread.name} added`:`${quantity} × ${p.name} ${selected} (${level}) added`);close()};update();
}
function choiceBuilder(d, quantity = 1){
 open(`<div class="modal-head"><div><span class="eyebrow dark">DRINKS</span><h2 class="modal-title">Choose your drink</h2><p class="muted">All options ${money(d.price)} each</p><p>${esc(d.detailDescription||d.description)}</p></div><button class="close" data-close>×</button></div><label class="field">Select a drink<select id="drinkChoice">${d.choices.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></label><div class="dish-order-controls">${dishQuantityPicker(quantity)}<button id="addDrinkChoice" class="btn btn-gold">Add ${quantity} to dish list</button></div>`);
 const addButton = $('addDrinkChoice');
 const currentQuantity = wireDishQuantity($('dialog'), quantity, count => {
   addButton.textContent = `Add ${count} to dish list`;
 });
 addButton.onclick = () => {
   const drink = $('drinkChoice').value;
   addCartItems('choice|' + d.id + '|' + drink, currentQuantity());
   toast(`${currentQuantity()} × ${drink} added`);
   close();
 };
}
function resolveCartDish(id){
 const found=findDish(id);
 if(found&&found.special!=='curry')return found;
 if(id.startsWith('spice|')){const parts=id.split('|');if(parts.length!==3||!SPICE_LEVELS.includes(parts[2]))return null;const original=menu.find(d=>d.id===parts[1]);if(original&&spiceEnabled(original))return {name:original.name+' · '+parts[2],price:original.price,id,available:original.available};}
 if(id.startsWith('choice|')){const parts=id.split('|');if(parts.length!==3)return null;const original=menu.find(x=>x.id===parts[1]&&x.special==='choice');if(original&&original.choices.includes(parts[2]))return {name:parts[2],price:original.price,id,available:true};}
 if(id.startsWith('curry|')){const parts=id.split('|');if(![3,4].includes(parts.length)|| (parts.length===4&&!SPICE_LEVELS.includes(parts[3])))return null;const p=CURRY_PROTEINS.find(x=>x.name===parts[1]);if(p&&p.price!==null&&CURRY_SAUCES.includes(parts[2]))return {name:p.name+' '+parts[2]+(parts[3]?' · '+parts[3]:''),price:p.price,id,available:true};}
 return null;
}
function cartScreen(){
 const items=Object.entries(cart).filter(([id,q])=>q>0&&resolveCartDish(id));
 const total=items.reduce((sum,[id,q])=>sum+resolveCartDish(id).price*q,0);
 open(`<div class="modal-head"><div><span class="eyebrow dark">YOUR PICKS</span><h2 class="modal-title">My dish list</h2><p class="muted">A personal list to discuss with your server. No order is placed.</p></div><button class="close" data-close>×</button></div>${items.length?items.map(([id,q])=>{const d=resolveCartDish(id);return `<div class="cart-row"><div><strong>${esc(d.name)}</strong><small>${money(d.price)} each</small></div><div class="qty"><button data-qty="${esc(id)}" data-delta="-1" aria-label="Remove one">−</button><b>${q}</b><button data-qty="${esc(id)}" data-delta="1" aria-label="Add one">+</button></div><b>${money(d.price*q)}</b></div>`}).join('')+`<div class="cart-total"><span>Estimated subtotal</span><strong>${money(total)}</strong></div><div class="help-note">This is not an order or bill. Tax, additional charges and availability are not included. Tell your server what you'd like to order.</div><div class="btn-row"><button class="btn btn-dark" id="printList">Share dish list</button><button class="btn btn-red" id="clearCart">Clear list</button><button class="btn btn-soft" data-close>Continue browsing</button></div>`:`<div class="empty-cart"><span>🍽️</span><h3>Your list is empty</h3><p class="muted">Browse dishes and tap + to add your favorites.</p><button class="btn btn-gold" data-close>Explore dishes</button></div>`}`);
 document.querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>{const id=b.dataset.qty;cart[id]=Math.max(0,Math.min(99,(cart[id]||0)+Number(b.dataset.delta)));if(cart[id]===0)delete cart[id];persist(CARTKEY,cart);renderCartCount();cartScreen()});
 if($('clearCart'))$('clearCart').onclick=()=>{cart={};persist(CARTKEY,cart);renderCartCount();cartScreen()};
 if($('printList'))$('printList').onclick=()=>{const lines=items.map(([id,q])=>{const d=resolveCartDish(id);return `${q} × ${d.name}  ${money(d.price*q)}`}).join('\n');const txt=`CITY OF SPICE - MY DISH LIST\n\n${lines}\n\nEstimated subtotal: ${money(total)}\nNot an order. Please confirm with staff.`;if(navigator.share)navigator.share({title:'City of Spice dish list',text:txt}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>toast('List copied. Show it to your server.')).catch(()=>toast('Sharing unavailable'));else toast('Show your dish list to your server.')};
}

async function hash(pin){const bytes=new TextEncoder().encode('city-of-spice-v1:'+pin);if(window.crypto?.subtle){const h=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(h)).map(x=>x.toString(16).padStart(2,'0')).join('')}let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619);return 'fallback-'+(h>>>0).toString(16)}
function staff(){if(authorized){admin();return}const hasPin=!!localStorage.getItem(PINKEY);open(`<div class="modal-head"><div><h2 class="modal-title">${hasPin?'Staff access':'Set up staff PIN'}</h2><p class="muted">${hasPin?'Enter the staff PIN to manage the menu.':'Create a staff PIN on this iPad before using it with customers.'}</p></div><button class="close" data-close>×</button></div><div class="pin-box"><form id="pinForm"><label class="field">${hasPin?'Staff PIN':'New PIN (minimum 6 digits)'}<input id="pin" type="password" inputmode="numeric" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required autocomplete="off" placeholder="••••••"></label>${hasPin?'':`<label class="field">Confirm new PIN<input id="pin2" type="password" inputmode="numeric" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required autocomplete="off" placeholder="••••••"></label>`}<button class="btn btn-dark" type="submit">${hasPin?'Unlock staff mode':'Save PIN & open staff mode'}</button><div class="notice">This PIN provides basic on-device access control, not enterprise security. Keep the iPad locked in Guided Access for customers. PIN settings are independent on each iPad.</div></form></div>`);$('pinForm').onsubmit=async e=>{e.preventDefault();const pin=$('pin').value;if(!/^\d{6,12}$/.test(pin))return toast('Use 6–12 digits');if(hasPin){if(await hash(pin)!==localStorage.getItem(PINKEY))return toast('Incorrect PIN')}else{if(pin!==$('pin2').value)return toast('PINs do not match');localStorage.setItem(PINKEY,await hash(pin))}authorized=true;admin()}}
function admin(){if(!authorized)return staff();open(`<div class="modal-head"><div><span class="eyebrow dark">STAFF ONLY</span><h2 class="modal-title">Menu management</h2><p class="muted">Changes are saved only to this device. Export to update other iPads.</p></div><button class="close" data-close>×</button></div><div class="admin-layout"><div class="admin-nav"><button data-tab="dishes" class="${adminTab==='dishes'?'active':''}">Manage dishes</button><button data-tab="backup" class="${adminTab==='backup'?'active':''}">Backup & transfer</button><button data-tab="security" class="${adminTab==='security'?'active':''}">PIN & security</button><button id="staffExit">Lock staff mode</button></div><div id="adminMain"></div></div>`,true);document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{adminTab=b.dataset.tab;admin()});$('staffExit').onclick=()=>{authorized=false;close();toast('Staff mode locked')};if(adminTab==='dishes')adminDishes();if(adminTab==='backup')adminBackup();if(adminTab==='security')adminSecurity()}
function adminDishes(){const html=`<div class="btn-row" style="margin:0 0 16px"><button class="btn btn-gold" id="newDish">＋ Add dish</button><span class="muted" style="align-self:center">${menu.length} dishes</span></div><div id="adminDishRows">${menu.slice().sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name)).map(d=>`<div class="admin-row"><div><strong>${esc(d.name)} · ${money(d.price)}</strong><small>${esc(d.category)} · ${d.available?'Available':'Hidden from additions'}</small></div><div class="actions"><button data-edit="${esc(d.id)}">Edit</button><button data-toggle="${esc(d.id)}">${d.available?'Hide':'Show'}</button></div></div>`).join('')}</div>`;$('adminMain').innerHTML=html;$('newDish').onclick=()=>dishForm();document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>dishForm(b.dataset.edit));document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const d=menu.find(x=>x.id===b.dataset.toggle);d.available=!d.available;persist(KEY,menu);admin();showMenu()})}
function dishForm(id){const d=id?menu.find(x=>x.id===id):null;open(`<div class="modal-head"><div><h2 class="modal-title">${d?'Edit dish':'Add new dish'}</h2><p class="muted">Photos remain offline on this device and in exported backups.</p></div><button class="close" id="formExit">×</button></div><form id="dishForm" class="form-grid"><label class="field">Dish name<input name="name" maxlength="100" required value="${esc(d?.name||'')}"></label><label class="field">Price (USD)<input name="price" type="number" min="0" max="9999" step="0.01" required value="${d?.price??''}"></label><label class="field">Category<input name="category" list="categoriesList" required value="${esc(d?.category||'')}"><datalist id="categoriesList">${categories().map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label><label class="field">Placeholder emoji<input name="emoji" maxlength="5" value="${esc(d?.emoji||'🍽️')}"></label><label class="field full">Customer-friendly description<textarea name="description" maxlength="1100" required>${esc(d?.description||'')}</textarea></label><div class="field full"><span>Dietary labels (confirm ingredients with staff)</span><div class="checkboxes">${['vegetarian','vegan','spicy'].map(t=>`<label><input type="checkbox" name="tag" value="${t}" ${d?.tags.includes(t)?'checked':''}>${t}</label>`).join('')}<label><input type="checkbox" name="available" ${d?.available!==false?'checked':''}>Available</label></div></div><div class="field full"><label class="spice-admin-label"><input type="checkbox" name="spiceCustomizable" ${(d?spiceEnabled(d):SPICE_DEFAULT_CATEGORIES.has(d?.category||''))?'checked':''}> Let customers choose Mild, Medium or Spicy</label></div><label class="field full">Dish photo (optional; compressed for storage)<input name="photo" type="file" accept="image/*" class="file-input"></label>${d?.image?`<div class="field full"><img src="${d.image}" class="upload-preview" alt="Current photo"><label class="muted"><input type="checkbox" name="removePhoto"> Remove current photo</label></div>`:''}<div class="btn-row full"><button class="btn btn-gold" type="submit">Save dish</button><button class="btn btn-soft" type="button" id="formCancel">Cancel</button>${d?'<button type="button" class="btn btn-red" id="deleteDish">Delete dish</button>':''}</div></form>`);$('formExit').onclick=$('formCancel').onclick=admin;
 if(d)$('deleteDish').onclick=()=>{if(!confirm(`Delete ${d.name}?`))return;menu=menu.filter(x=>x.id!==id);delete cart[id];SPICE_LEVELS.forEach(level=>delete cart['spice|'+id+'|'+level]);persist(KEY,menu);persist(CARTKEY,cart);admin();showMenu();toast('Dish deleted')};$('dishForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,form=new FormData(f);const next=sanitize({id:d?.id||mkid(),name:form.get('name').trim(),price:form.get('price'),category:form.get('category').trim(),description:form.get('description').trim(),detailDescription:d?.detailDescription,emoji:form.get('emoji')||'🍽️',tags:form.getAll('tag'),available:form.has('available'),image:d?.image||'',photoRemoved:d?.photoRemoved,spiceCustomizable:form.has('spiceCustomizable')});if(!next.name||!next.category||!next.description)return toast('Complete all required fields');if(form.has('removePhoto')){next.image='';next.photoRemoved=true;}const pic=f.elements.photo.files[0];if(pic){next.photoRemoved=false;if(pic.size>15*1024*1024)return toast('Choose a photo under 15 MB');try{next.image=await compress(pic)}catch{return toast('Could not read photo')}}if(d){menu[menu.findIndex(x=>x.id===id)]=next}else menu.push(next);if(!persist(KEY,menu))return;admin();showMenu();toast('Dish saved on this iPad')};}
function compress(file){return new Promise((resolve,reject)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement('canvas'),scale=Math.min(1,900/img.width,650/img.height);c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);resolve(c.toDataURL('image/jpeg',.69))};img.onerror=()=>{URL.revokeObjectURL(u);reject()};img.src=u})}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
function adminBackup(){$('adminMain').innerHTML=`<h3 style="margin-top:0">Move your menu between iPads</h3><p class="muted">Export a menu file from the main iPad, then import it on each other iPad. This is manual syncing, not real-time syncing.</p><div class="btn-row"><button id="exportMenu" class="btn btn-dark">⬇ Export menu backup</button></div><hr style="border:0;border-top:1px solid #eee2d5;margin:22px 0"><label class="field">Import a saved menu backup (.json)<input type="file" accept="application/json,.json" id="importFile"></label><div class="notice">Import replaces the entire menu on this iPad. Export a backup first. Customers' dish lists remain separate on each iPad.</div><button id="importBtn" class="btn btn-gold">Import & replace menu</button><hr style="border:0;border-top:1px solid #eee2d5;margin:22px 0"><p class="muted">Restaurant starter prices are from a publicly listed menu and must be verified before launch. Keep a backup in Files or cloud storage outside Safari.</p>`;$('exportMenu').onclick=()=>{download('city-of-spice-menu-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({app:'city-of-spice-offline-menu',version:1,exportedAt:new Date().toISOString(),menu},null,2),'application/json');toast('Backup exported')};$('importBtn').onclick=async()=>{const file=$('importFile').files[0];if(!file)return toast('Choose a backup file');if(file.size>30*1024*1024)return toast('Backup too large (max 30 MB)');let obj;try{obj=JSON.parse(await file.text())}catch{return toast('Invalid JSON file')}if(obj.app!=='city-of-spice-offline-menu'||!Array.isArray(obj.menu)||obj.menu.length>1000)return toast('Not a valid City of Spice backup');if(!confirm('Replace all dishes on this iPad with the imported menu?'))return;menu=obj.menu.map(sanitize);if(!persist(KEY,menu))return;category='All dishes';admin();showMenu();toast(`Imported ${menu.length} dishes`)}}
function adminSecurity(){$('adminMain').innerHTML=`<h3 style="margin-top:0">Staff PIN</h3><p class="muted">Change the staff PIN for this iPad.</p><form id="changePin"><label class="field">New 6–12 digit PIN<input id="newPin" type="password" inputmode="numeric" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required></label><label class="field" style="margin-top:12px">Confirm PIN<input id="newPin2" type="password" inputmode="numeric" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required></label><div class="btn-row"><button class="btn btn-dark">Change PIN</button></div></form><div class="notice">Basic local access protection only. A capable user with device-level access can modify browser data. For a production multi-device deployment, use authenticated centralized administration and manage iPads with Apple Guided Access or MDM.</div>`;$('changePin').onsubmit=async e=>{e.preventDefault();if($('newPin').value!==$('newPin2').value)return toast('PINs do not match');localStorage.setItem(PINKEY,await hash($('newPin').value));toast('PIN changed on this iPad');admin()}}
$('search').oninput=e=>{term=e.target.value.trim().toLowerCase();showMenu()};$('clearFilters').onclick=()=>{category='All dishes';term='';$('search').value='';showMenu()};$('cartFab').onclick=cartScreen;$('staffBtn').onclick=staff;$('homeBtn').onclick=()=>{category='All dishes';term='';$('search').value='';showMenu();scrollTo({top:0,behavior:'smooth'})};
// Do not display the stale cart's items after staff edits until cart is opened.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}
showMenu();
})();
