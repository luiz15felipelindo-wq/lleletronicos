import { CATEGORIES, PRODUCTS, getProduct } from "./products.js";

const WHATSAPP_NUMBER = "5515997627981";
const STORAGE = { cart: "lle-demo-cart", favorites: "lle-demo-favorites", account: "lle-demo-account" };
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const readStorage = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const storedCart = readStorage(STORAGE.cart, []);
const state = {
  category: "Todos",
  query: "",
  priceRange: "all",
  sort: "featured",
  favoritesOnly: false,
  under40: false,
  favorites: new Set(Array.isArray(readStorage(STORAGE.favorites, [])) ? readStorage(STORAGE.favorites, []) : []),
  cart: Array.isArray(storedCart)
    ? storedCart.filter((row) => getProduct(row.id) && Number.isInteger(row.qty) && row.qty > 0).map((row) => ({ id: row.id, qty: row.qty }))
    : [],
  account: readStorage(STORAGE.account, null),
  selectedProduct: null,
  selectedQty: 1,
  checkoutCep: "",
  couponApplied: false,
  toastTimer: null
};

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    showToast("Não foi possível salvar neste navegador.");
  }
}

function initCategories() {
  $("#categoryNav").innerHTML = `<button class="active" data-category="Todos">Todos os produtos</button>${CATEGORIES.map((item) => `<button data-category="${escapeHTML(item.name)}">${escapeHTML(item.name)}</button>`).join("")}`;
  $("#categoryTiles").innerHTML = CATEGORIES.map((item) => `
    <button class="category-tile ${item.color}" data-category="${escapeHTML(item.name)}" style="--tile-image:url('${item.image}')">
      <span class="tile-icon">${item.icon}</span><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.note)} →</small>
    </button>
  `).join("");
  $("#categoryFilter").innerHTML = `<option value="Todos">Todas as categorias</option>${CATEGORIES.map((item) => `<option value="${escapeHTML(item.name)}">${escapeHTML(item.name)}</option>`).join("")}`;
}

function visibleProducts() {
  let items = PRODUCTS.filter((item) => {
    const words = `${item.name} ${item.category} ${item.type} ${item.description} ${item.keywords}`.toLocaleLowerCase("pt-BR");
    const [min, max] = state.priceRange === "all" ? [0, Infinity] : state.priceRange.split("-").map(Number);
    return (state.category === "Todos" || item.category === state.category)
      && (!state.query || words.includes(state.query.toLocaleLowerCase("pt-BR")))
      && item.price >= min && item.price <= max
      && (!state.favoritesOnly || state.favorites.has(item.id))
      && (!state.under40 || item.price < 40);
  });

  if (state.sort === "price-asc") items.sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") items.sort((a, b) => b.price - a.price);
  if (state.sort === "popular") items.sort((a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id);
  if (state.sort === "newest") items.sort((a, b) => Number(b.new) - Number(a.new) || b.id - a.id);
  return items;
}

function cardTemplate(item) {
  const badge = item.new
    ? `<span class="product-tag new-tag">NOVIDADE DEMO</span>`
    : item.promo
      ? `<span class="product-tag">SELEÇÃO DEMO</span>`
      : item.featured
        ? `<span class="product-tag">DESTAQUE DEMO</span>`
        : "";
  const favorite = state.favorites.has(item.id);
  return `
    <article class="product-card">
      <div class="product-image-wrap" data-product="${item.id}" role="button" tabindex="0" aria-label="Ver detalhes de ${escapeHTML(item.name)}">
        <img class="product-image" src="${item.image}" alt="Foto de referência ilustrativa: ${escapeHTML(item.name)}" loading="lazy" decoding="async">
        ${badge}
        <button class="favorite-toggle ${favorite ? "active" : ""}" data-favorite="${item.id}" aria-label="${favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}" aria-pressed="${favorite}">${favorite ? "♥" : "♡"}</button>
      </div>
      <div class="product-info">
        <span class="product-type">${escapeHTML(item.category)} · ${escapeHTML(item.type)}</span>
        <h3 class="product-name">${escapeHTML(item.name)}</h3>
        <p class="product-disclaimer">Foto ilustrativa · Preço demonstrativo</p>
        <div class="product-price">${currency.format(item.price)} <small>valor demo</small></div>
        <div class="product-actions">
          <button class="button button-dark" data-add="${item.id}">Adicionar à sacola</button>
          <button class="button quick-view" data-product="${item.id}" aria-label="Ver detalhes">⌕</button>
        </div>
      </div>
    </article>
  `;
}

function renderProducts() {
  const items = visibleProducts();
  $("#productGrid").innerHTML = items.map(cardTemplate).join("");
  $("#emptyState").hidden = items.length > 0;
  $("#productGrid").hidden = items.length === 0;
  $("#resultCount").textContent = `${items.length} ${items.length === 1 ? "produto demonstrativo" : "produtos demonstrativos"}`;
  $("#catalogTitle").textContent = state.favoritesOnly
    ? "Seus favoritos"
    : state.under40
      ? "Achados abaixo de R$ 40"
      : state.category === "Todos"
        ? "Explore o catálogo"
        : state.category;
  $("#categoryNav").querySelectorAll("[data-category]").forEach((button) => {
    button.classList.toggle("active", button.dataset.category === state.category);
  });
  $("#categoryFilter").value = state.category;
  $("#favoriteCount").textContent = state.favorites.size;
}

function cartRows() {
  return state.cart.map(({ id, qty }) => ({ ...getProduct(id), qty })).filter((item) => item.id);
}

function cartSubtotal() {
  return cartRows().reduce((sum, item) => sum + item.price * item.qty, 0);
}

function renderCartCount() {
  $("#cartCount").textContent = state.cart.reduce((sum, row) => sum + row.qty, 0);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function saveCart() {
  saveStorage(STORAGE.cart, state.cart);
  renderCartCount();
}

function addToCart(id, qty = 1) {
  const item = getProduct(id);
  if (!item) return;
  const row = state.cart.find((line) => line.id === item.id);
  if (row) row.qty += qty;
  else state.cart.push({ id: item.id, qty });
  saveCart();
  showToast(`${item.name} adicionado à sacola demonstrativa.`);
}

function changeCartQty(id, delta) {
  const row = state.cart.find((line) => line.id === Number(id));
  if (!row) return;
  row.qty += delta;
  if (row.qty <= 0) state.cart = state.cart.filter((line) => line.id !== Number(id));
  saveCart();
  openCart();
}

function modalOpen(content) {
  $("#modalContent").innerHTML = content;
  $("#modalBackdrop").hidden = false;
  document.body.style.overflow = "hidden";
  $(".modal-close")?.focus();
}

function modalClose() {
  $("#modalBackdrop").hidden = true;
  document.body.style.overflow = "";
}

function productDetail(item) {
  const related = PRODUCTS.filter((candidate) => candidate.category === item.category && candidate.id !== item.id).slice(0, 3);
  return `
    <div class="product-detail">
      <div>
        <div class="detail-image"><img src="${item.image}" alt="Foto de referência ilustrativa: ${escapeHTML(item.name)}"></div>
        <p class="demo-callout">Foto de referência da categoria, apenas ilustrativa. O item/modelo real e outras fotos devem ser confirmados com a loja antes de qualquer compra.</p>
      </div>
      <div class="detail-content">
        <span class="eyebrow">${escapeHTML(item.category)} · ${escapeHTML(item.type)}</span>
        <h2 id="modalTitle">${escapeHTML(item.name)}</h2>
        <p>${escapeHTML(item.description)}</p>
        <div class="detail-price">${currency.format(item.price)} <span class="demo-price-note">preço demonstrativo</span></div>
        <p class="demo-callout">Disponibilidade não confirmada · Estoque não informado · Frete e prazo precisam ser cotados.</p>
        <b style="font-size:11px">Características de referência</b>
        <ul class="detail-list">${item.features.map((feature) => `<li>${escapeHTML(feature)}</li>`).join("")}</ul>
        <dl class="detail-specs">${item.specs.map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>
        <div class="detail-qty"><b style="font-size:10px">Quantidade (simulação)</b><div class="qty-control"><button data-detail-qty="-1" aria-label="Diminuir quantidade">−</button><span id="detailQty">${state.selectedQty}</span><button data-detail-qty="1" aria-label="Aumentar quantidade">+</button></div></div>
        <button class="button button-dark" data-detail-add="${item.id}">Adicionar à sacola demonstrativa →</button>
        <div class="related-products"><b style="width:100%;font-size:10px">Você também pode explorar</b>${related.map((candidate) => `<button data-product="${candidate.id}">${escapeHTML(candidate.name)}</button>`).join("")}</div>
      </div>
    </div>
  `;
}

function openProduct(id) {
  const item = getProduct(id);
  if (!item) return;
  state.selectedProduct = item.id;
  state.selectedQty = 1;
  modalOpen(productDetail(item));
}

function openCart() {
  const items = cartRows();
  if (!items.length) {
    modalOpen(`<span class="eyebrow">SUA SACOLA</span><h2 id="modalTitle">Sua sacola está vazia</h2><p>Adicione produtos demonstrativos para montar um pedido de cotação.</p><div class="demo-callout">Esta vitrine não vende nem processa pagamentos. Confirme modelo, preço e disponibilidade com a equipe.</div><button class="button button-dark" data-action="modal-close">Continuar explorando</button>`);
    return;
  }
  const subtotal = cartSubtotal();
  const discount = state.couponApplied ? subtotal * .1 : 0;
  const hasCep = state.checkoutCep.replace(/\D/g, "").length === 8;
  const shipping = hasCep ? 14.9 : 0;
  modalOpen(`
    <span class="eyebrow">SUA SACOLA · SIMULAÇÃO</span><h2 id="modalTitle">Revise sua seleção</h2>
    <p>Valores e itens demonstrativos. Adicionar à sacola não reserva estoque nem cria um pedido real.</p>
    <div class="cart-list">${items.map((item) => `<div class="cart-line"><img src="${item.image}" alt="" loading="lazy"><div><strong>${escapeHTML(item.name)}</strong><small>${currency.format(item.price)} · valor demonstrativo</small><button class="cart-remove" data-remove="${item.id}">Remover</button></div><div class="qty-control"><button data-cart-qty="${item.id}" data-delta="-1" aria-label="Diminuir quantidade">−</button><span>${item.qty}</span><button data-cart-qty="${item.id}" data-delta="1" aria-label="Aumentar quantidade">+</button></div></div>`).join("")}</div>
    <form class="coupon-row" id="couponForm"><input id="couponInput" placeholder="Cupom de teste: DEMO10" aria-label="Cupom de desconto"><button>Aplicar cupom</button></form>
    ${state.couponApplied ? `<p class="demo-callout">Cupom DEMO10 aplicado apenas nesta simulação (10% demonstrativos).</p>` : ""}
    <div class="form-two"><label class="modal-form">CEP para simulação<input id="checkoutCep" value="${escapeHTML(state.checkoutCep)}" inputmode="numeric" autocomplete="postal-code" placeholder="00000-000" maxlength="9"></label><div class="demo-callout" id="shippingNote">Frete demonstrativo: ${hasCep ? currency.format(shipping) : "informe um CEP para exibir uma estimativa fictícia de R$ 14,90"}. Não é cotação de transportadora.</div></div>
    <div class="cart-summary"><div><span>Subtotal (demo)</span><b>${currency.format(subtotal)}</b></div>${state.couponApplied ? `<div><span>Desconto de teste</span><b>−${currency.format(discount)}</b></div>` : ""}<div id="shippingRow" ${hasCep ? "" : "hidden"}><span>Frete (estimativa demo)</span><b>${currency.format(shipping)}</b></div><div class="grand-total"><span>Total estimado (demo)</span><b id="cartGrandTotal">${currency.format(subtotal - discount + shipping)}</b></div></div>
    <div class="demo-callout"><b>Checkout e pagamento não estão integrados.</b> Cartão, Pix, boleto e processamento de pedidos não estão habilitados. Use o WhatsApp para pedir uma cotação manual; a equipe deverá confirmar tudo antes da compra.</div>
    <form class="modal-form" id="checkoutForm"><div class="form-two"><label>Seu nome<input name="name" autocomplete="name" required maxlength="80" placeholder="Como podemos chamar você?"></label><label>Seu telefone (opcional)<input name="phone" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="Para retorno da loja"></label></div><button class="button button-dark" type="submit">Pedir cotação pelo WhatsApp →</button></form>
    <p class="disclaimer-small">Ao clicar, uma mensagem com os itens e os dados informados será preparada no WhatsApp. Nenhum pagamento será feito por este site.</p>
  `);
}

function openAccount() {
  const account = state.account;
  modalOpen(`
    <span class="eyebrow">ÁREA DO CLIENTE · DEMONSTRAÇÃO</span><h2 id="modalTitle">${account ? "Olá, " + escapeHTML(account.name) : "Conheça sua área do cliente"}</h2>
    <p>Este protótipo não tem servidor, login seguro ou banco de dados. O cadastro de demonstração fica apenas neste navegador; não informe senha nem dados de pagamento.</p>
    ${account ? `<div class="account-summary"><span class="account-avatar">${escapeHTML(account.name.slice(0, 1).toUpperCase())}</span><span><b>${escapeHTML(account.name)}</b><small>${escapeHTML(account.email)}</small></span></div><button class="button button-outline" data-action="account-logout">Apagar cadastro de demonstração deste navegador</button>` : `<form class="modal-form" id="accountForm"><label>Nome<input name="name" autocomplete="name" required maxlength="80"></label><label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="120"></label><label style="display:flex;align-items:flex-start;gap:8px;font-weight:400"><input type="checkbox" required style="width:15px;height:15px">Entendi que este cadastro é apenas demonstrativo, fica neste navegador e não cria uma conta real.</label><button class="button button-dark">Criar cadastro de demonstração</button></form>`}
    <div class="info-card" style="margin-top:15px"><b>Histórico e acompanhamento</b><p>Pedidos feitos pelo WhatsApp não são sincronizados com esta vitrine. Não há pedidos reais ou rastreamento disponível aqui.</p><button class="filter-reset" data-action="track">Consultar demonstração de rastreio →</button></div>
  `);
}

function openTracking() {
  modalOpen(`<span class="eyebrow">ACOMPANHAMENTO</span><h2 id="modalTitle">Acompanhe seu pedido</h2><p>O catálogo ainda não recebe pedidos nem integra transportadoras. Por isso, não é possível localizar ou rastrear compras nesta página.</p><div class="demo-callout">Se você já combinou uma compra com a equipe, solicite o status diretamente pelo WhatsApp. Não digite aqui número de pedido ou dados pessoais: não existe sistema conectado para consultá-los.</div><a class="button button-dark" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Olá! Gostaria de consultar manualmente o status de um pedido combinado com a LLE.")}" target="_blank" rel="noopener noreferrer">Falar com a loja →</a>`);
}

function openInfo(kind) {
  const content = {
    about: ["Sobre esta vitrine", "A LLE Eletrônicos está apresentando um protótipo de catálogo para eletrônicos, utilidades, decoração e acessórios. Todos os produtos e preços são demonstrativos; as fotos são referências ilustrativas e não garantem o modelo anunciado."],
    delivery: ["Entrega e frete", "Não há integração com Correios ou transportadoras, nem cálculo de prazo ou frete real. Qualquer valor exibido ao informar CEP é apenas uma simulação de interface. A equipe deverá confirmar cobertura, preço e prazo antes de uma compra."],
    payments: ["Pagamentos", "Esta vitrine não processa pagamentos, não coleta dados de cartão e não gera Pix ou boleto. Um meio de pagamento seguro ainda precisa ser contratado e integrado antes do lançamento comercial."]
  }[kind];
  if (!content) return;
  modalOpen(`<span class="eyebrow">INFORMAÇÕES</span><h2 id="modalTitle">${content[0]}</h2><p>${content[1]}</p><div class="info-grid"><div class="info-card"><b>O que está funcionando?</b><p>Busca, filtros, favoritos e sacola local para explorar o protótipo. Um pedido pode ser encaminhado à equipe como solicitação de cotação via WhatsApp.</p></div><div class="info-card"><b>O que ainda não está ativo?</b><p>Venda online, pagamentos, estoque, preços de fornecedor, cadastro seguro, histórico sincronizado e rastreamento.</p></div></div>`);
}

function setCategory(category) {
  state.category = category;
  state.favoritesOnly = false;
  state.under40 = false;
  renderProducts();
  $("#catalog").scrollIntoView({ behavior: "smooth" });
}

function toggleFavorite(id) {
  if (state.favorites.has(Number(id))) state.favorites.delete(Number(id));
  else state.favorites.add(Number(id));
  saveStorage(STORAGE.favorites, [...state.favorites]);
  renderProducts();
}

function assistantReply(message) {
  const words = message.toLocaleLowerCase("pt-BR").split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);
  const matched = PRODUCTS.map((item) => ({
    item,
    score: words.reduce((score, word) => score + (`${item.name} ${item.category} ${item.type} ${item.keywords}`.toLocaleLowerCase("pt-BR").includes(word) ? 1 : 0), 0)
  })).filter((match) => match.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  if (!matched.length) return "Não encontrei uma correspondência clara no catálogo. Tente palavras como cozinha, organização, fone, luz ou celular. Os dados são demonstrativos; confirme características e disponibilidade com a equipe.";
  return `Encontrei estas opções de referência no catálogo: ${matched.map(({ item }) => `<a href="#catalog" data-assistant-product="${item.id}">${escapeHTML(item.name)} — ${currency.format(item.price)} (demo)</a>`).join(" · ")}. Qualquer especificação e disponibilidade precisa ser confirmada.`;
}

initCategories();
renderProducts();
renderCartCount();

document.addEventListener("click", (event) => {
  const target = event.target.closest("button, [data-product], [data-category], [data-assistant-product]");
  if (!target) return;
  if (target.dataset.favorite) { event.stopPropagation(); toggleFavorite(target.dataset.favorite); return; }
  if (target.dataset.add) { addToCart(Number(target.dataset.add)); return; }
  if (target.dataset.product) { openProduct(Number(target.dataset.product)); return; }
  if (target.dataset.category) { setCategory(target.dataset.category); return; }
  if (target.dataset.assistantProduct) {
    event.preventDefault();
    openProduct(Number(target.dataset.assistantProduct));
    return;
  }
  if (target.dataset.detailQty) {
    state.selectedQty = Math.max(1, state.selectedQty + Number(target.dataset.detailQty));
    $("#detailQty").textContent = state.selectedQty;
    return;
  }
  if (target.dataset.detailAdd) {
    addToCart(Number(target.dataset.detailAdd), state.selectedQty);
    modalClose();
    return;
  }
  if (target.dataset.cartQty) { changeCartQty(target.dataset.cartQty, Number(target.dataset.delta)); return; }
  if (target.dataset.remove) {
    state.cart = state.cart.filter((row) => row.id !== Number(target.dataset.remove));
    saveCart();
    openCart();
    return;
  }
  switch (target.dataset.action) {
    case "cart": openCart(); break;
    case "account": openAccount(); break;
    case "favorites":
      state.favoritesOnly = !state.favoritesOnly;
      state.under40 = false;
      state.category = "Todos";
      renderProducts();
      $("#catalog").scrollIntoView({ behavior: "smooth" });
      break;
    case "under40":
      state.under40 = true;
      state.favoritesOnly = false;
      state.priceRange = "all";
      $("#priceFilter").value = "all";
      renderProducts();
      $("#catalog").scrollIntoView({ behavior: "smooth" });
      break;
    case "modal-close": modalClose(); break;
    case "track": openTracking(); break;
    case "about": openInfo("about"); break;
    case "delivery": openInfo("delivery"); break;
    case "payments": openInfo("payments"); break;
    case "account-logout":
      state.account = null;
      localStorage.removeItem(STORAGE.account);
      openAccount();
      break;
    case "assistant-close": $("#assistantPanel").hidden = true; break;
  }
});

$("#searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  state.query = $("#searchInput").value.trim();
  state.favoritesOnly = false;
  state.under40 = false;
  renderProducts();
  $("#catalog").scrollIntoView({ behavior: "smooth" });
});
$("#searchInput").addEventListener("input", () => {
  state.query = $("#searchInput").value.trim();
  if (state.query.length > 1) {
    state.favoritesOnly = false;
    state.under40 = false;
    renderProducts();
  }
});
$("#categoryFilter").addEventListener("change", (event) => setCategory(event.target.value));
$("#priceFilter").addEventListener("change", (event) => { state.priceRange = event.target.value; renderProducts(); });
$("#sortFilter").addEventListener("change", (event) => { state.sort = event.target.value; renderProducts(); });
$("#resetFilters").addEventListener("click", () => {
  state.category = "Todos"; state.query = ""; state.priceRange = "all"; state.sort = "featured";
  state.favoritesOnly = false; state.under40 = false;
  $("#searchInput").value = ""; $("#priceFilter").value = "all"; $("#sortFilter").value = "featured";
  renderProducts(); $("#catalogTools")?.classList.remove("mobile-open");
});
$("#emptyReset").addEventListener("click", () => $("#resetFilters").click());
$("#showFilters").addEventListener("click", () => $(".catalog-tools").classList.toggle("mobile-open"));
$("#modalBackdrop").addEventListener("click", (event) => { if (event.target.id === "modalBackdrop") modalClose(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") { modalClose(); $("#assistantPanel").hidden = true; } });

document.addEventListener("submit", (event) => {
  if (event.target.id === "couponForm") {
    event.preventDefault();
    if ($("#couponInput").value.trim().toUpperCase() === "DEMO10") {
      state.couponApplied = true;
      openCart();
      showToast("Cupom demonstrativo aplicado.");
    } else {
      showToast("Cupom não reconhecido. Experimente DEMO10 (simulação).");
    }
    return;
  }
  if (event.target.id === "accountForm") {
    event.preventDefault();
    const data = new FormData(event.target);
    state.account = { name: String(data.get("name")).trim(), email: String(data.get("email")).trim() };
    saveStorage(STORAGE.account, state.account);
    showToast("Cadastro de demonstração salvo neste navegador.");
    openAccount();
    return;
  }
  if (event.target.id === "checkoutForm") {
    event.preventDefault();
    const data = new FormData(event.target);
    const name = String(data.get("name")).trim();
    const phone = String(data.get("phone")).trim();
    const cep = $("#checkoutCep").value.trim();
    const rows = cartRows();
    if (!rows.length) { showToast("Sua sacola está vazia."); return; }
    const lines = rows.map((item) => `• ${item.qty}x ${item.name} — ${currency.format(item.price * item.qty)} (preço demo)`);
    const total = cartSubtotal() * (state.couponApplied ? .9 : 1);
    const message = [
      "Olá! Gostaria de pedir uma COTAÇÃO, sem compromisso, para itens da vitrine demonstrativa LLE.",
      `Nome: ${name}`,
      phone ? `Telefone para retorno: ${phone}` : "",
      cep ? `CEP informado para cotação manual: ${cep}` : "",
      ...lines,
      `Total demonstrativo, sujeito a confirmação: ${currency.format(total)}`,
      "Por favor, confirmem modelo real, disponibilidade, preço final, frete, prazo e opções de pagamento. Sei que esta mensagem não é uma compra nem um pagamento."
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    modalClose();
    showToast("A mensagem de cotação foi preparada no WhatsApp. Nenhum pedido ou pagamento foi criado.");
  }
  if (event.target.id === "newsletterForm") {
    event.preventDefault();
    event.target.reset();
    showToast("Demonstração: nenhum e-mail foi enviado ou guardado.");
  }
  if (event.target.id === "assistantForm") {
    event.preventDefault();
    const input = $("#assistantInput");
    const message = input.value.trim();
    if (!message) return;
    const messages = $("#assistantMessages");
    const user = document.createElement("p");
    user.className = "assistant-bubble user-bubble";
    user.textContent = message;
    const reply = document.createElement("p");
    reply.className = "assistant-bubble";
    reply.innerHTML = assistantReply(message);
    messages.append(user, reply);
    input.value = "";
    messages.scrollTop = messages.scrollHeight;
  }
});

document.addEventListener("input", (event) => {
  if (event.target.id !== "checkoutCep") return;
  state.checkoutCep = event.target.value;
  const validCep = state.checkoutCep.replace(/\D/g, "").length === 8;
  const shipping = validCep ? 14.9 : 0;
  $("#shippingRow").hidden = !validCep;
  $("#shippingRow").querySelector("b").textContent = currency.format(shipping);
  $("#shippingNote").textContent = validCep
    ? `Frete demonstrativo: ${currency.format(shipping)}. Não é cotação de transportadora.`
    : "Informe um CEP para exibir uma estimativa fictícia de R$ 14,90. Não é cotação de transportadora.";
  $("#cartGrandTotal").textContent = currency.format(cartSubtotal() * (state.couponApplied ? .9 : 1) + shipping);
});

document.addEventListener("error", (event) => {
  if (!(event.target instanceof HTMLImageElement) || !event.target.matches(".product-image, .detail-image img")) return;
  const fallback = document.createElement("div");
  fallback.className = "image-fallback";
  fallback.setAttribute("role", "img");
  fallback.setAttribute("aria-label", event.target.alt || "Foto ilustrativa indisponível");
  fallback.textContent = "Foto de referência indisponível";
  event.target.replaceWith(fallback);
}, true);

$("#assistantLauncher").addEventListener("click", () => { $("#assistantPanel").hidden = !$("#assistantPanel").hidden; });
