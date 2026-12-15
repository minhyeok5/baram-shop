import { filterProducts } from "./search.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const formatPrice = new Intl.NumberFormat("ko-KR");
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

  details.append(name, id);
  info.append(details, price);
  card.append(art, info, addButton);

  return card;
}

function renderProducts(products) {
  productList.replaceChildren(...products.map(createProductCard));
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
      message.textContent = "등록된 상품이 없습니다.";
      return;
    }

    renderProducts(originalProducts);
    message.textContent = "";
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다.";
  }
}

showProducts();
