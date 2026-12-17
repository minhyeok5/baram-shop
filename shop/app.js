import { filterProducts } from "./search.js";
import { addItem, removeItem, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");
const formatPrice = new Intl.NumberFormat("ko-KR");
const state = { cart: [] };
const productsById = new Map();
const productImages = new Map([
  ["P01", "./shop/images/cup.png"],
  ["P02", "./shop/images/bag.png"],
  ["P03", "./shop/images/notebook.png"],
]);

function createProductCard(product) {
  const card = document.createElement("li");
  card.className = "product-card";

  const art = document.createElement("div");
  art.className = "product-art";

  const imagePath = productImages.get(product.id);
  if (imagePath) {
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = imagePath;
    image.alt = `${product.name} 상품 이미지`;
    image.addEventListener("error", () => {
      const error = new Error(`상품 이미지를 불러오지 못했습니다: ${imagePath}`);
      console.error(error);
      message.textContent = `${product.name} 이미지를 불러오지 못했어요.`;
    });
    art.append(image);
  }

  const info = document.createElement("div");
  info.className = "product-info";

  const details = document.createElement("div");
  const name = document.createElement("h3");
  name.className = "product-name";
  name.textContent = product.name;

  const id = document.createElement("p");
  id.className = "product-id";
  id.textContent = product.id;

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `${formatPrice.format(product.price)}원`;

  const addButton = document.createElement("button");
  addButton.className = "product-button";
  addButton.type = "button";
  addButton.textContent = `${product.name} 담기`;
  addButton.addEventListener("click", () => {
    update(() => addItem(state.cart, product.id, 1));
  });

  details.append(name, id);
  info.append(details, price);
  card.append(art, info, addButton);

  return card;
}

function renderProducts(products) {
  productList.replaceChildren(...products.map(createProductCard));
}

function renderCart() {
  const totals = summarize(state.cart, [...productsById.values()]);

  if (state.cart.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.textContent = "장바구니가 비어 있습니다.";
    cartList.replaceChildren(emptyMessage);
  } else {
    const rows = state.cart.map((item) => {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new Error(`상품 정보를 찾을 수 없습니다: ${item.productId}`);
      }

      const row = document.createElement("li");
      const description = document.createElement("span");
      description.textContent =
        `${product.name} - ${formatPrice.format(product.price)}원`;

      const quantityId = `cart-quantity-${item.productId}`;
      const quantityLabel = document.createElement("label");
      quantityLabel.htmlFor = quantityId;
      quantityLabel.textContent = `${product.name} 수량`;

      const quantityInput = document.createElement("input");
      quantityInput.id = quantityId;
      quantityInput.type = "number";
      quantityInput.min = "1";
      quantityInput.max = "99";
      quantityInput.step = "1";
      quantityInput.value = String(item.quantity);
      quantityInput.addEventListener("change", () => {
        update(() => {
          item.quantity = parseInt(quantityInput.value, 10);
          return state.cart;
        });
      });

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = `${product.name} 삭제`;
      removeButton.addEventListener("click", () => {
        update(() => removeItem(state.cart, item.productId));
      });

      row.append(description, quantityLabel, quantityInput, removeButton);
      return row;
    });

    cartList.replaceChildren(...rows);
  }

  summary.textContent =
    `소계 ${formatPrice.format(totals.subtotal)}원 · 배송비 ${formatPrice.format(totals.shipping)}원 · 합계 ${formatPrice.format(totals.payable)}원`;
}

function update(change) {
  try {
    state.cart = change();
  } catch (error) {
    if (error instanceof RangeError) {
      message.textContent =
        `${error.message} (1~99 사이의 정수만 입력할 수 있습니다)`;
    } else {
      console.error("장바구니를 변경하는 중 오류가 발생했습니다.", error);
      message.textContent = "장바구니를 변경하지 못했습니다.";
    }
    renderCart();
    return;
  }

  try {
    saveCart(localStorage, state.cart);
  } catch (error) {
    console.error("장바구니를 저장하는 중 오류가 발생했습니다.", error);
    message.textContent = "장바구니를 저장하지 못했습니다.";
    renderCart();
    return;
  }

  message.textContent = "";
  renderCart();
}

async function showProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      message.textContent =
        `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
      return;
    }

    const validProducts = products.filter(
      (product) => product && Number.isInteger(product.price) && product.price >= 0,
    );
    const originalProducts = validProducts;
    for (const product of originalProducts) {
      productsById.set(product.id, product);
    }

    const restoredCart = loadCart(localStorage, originalProducts);
    state.cart = restoredCart.cart;
    renderCart();

    function renderSearchResults() {
      const filteredProducts = filterProducts(originalProducts, searchInput.value);
      renderProducts(filteredProducts);

      if (filteredProducts.length === 0) {
        message.textContent = originalProducts.length === 0
          ? "등록된 상품이 없습니다."
          : "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.";
      } else {
        message.textContent = "";
      }
    }

    searchInput.addEventListener("input", renderSearchResults);
    resetButton.addEventListener("click", () => {
      searchInput.value = "";
      message.textContent = "";
      renderProducts(originalProducts);
    });

    if (validProducts.length === 0) {
      productList.replaceChildren();
      message.textContent = restoredCart.warning || "등록된 상품이 없습니다.";
      return;
    }

    renderProducts(originalProducts);
    message.textContent = restoredCart.warning || "";
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다.";
  }
}

renderCart();
showProducts();
