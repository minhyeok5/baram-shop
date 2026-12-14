const productList = document.querySelector("#product-list");
const productsStatus = document.querySelector("#products-status");
const formatPrice = new Intl.NumberFormat("ko-KR");
const productImages = new Map([
  ["P01", "./shop/images/cup.png"],
  ["P02", "./shop/images/bag.png"],
  ["P03", null],
]);

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";

  const art = document.createElement("div");
  art.className = "product-art";

  if (!productImages.has(product.id)) {
    throw new Error(`상품 이미지가 지정되지 않았습니다: ${product.id}`);
  }

  const imagePath = productImages.get(product.id);
  if (imagePath) {
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = imagePath;
    image.alt = `${product.name} 상품 이미지`;
    image.addEventListener("error", () => {
      const error = new Error(`상품 이미지를 불러오지 못했습니다: ${imagePath}`);
      console.error(error);
      productsStatus.textContent = `${product.name} 이미지를 불러오지 못했어요.`;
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

  details.append(name, id);
  info.append(details, price);
  card.append(art, info);

  return card;
}

async function showProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`상품 정보를 불러오지 못했습니다. (${response.status})`);
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      throw new Error("상품 정보 형식이 올바르지 않습니다.");
    }

    productList.replaceChildren(
      ...products.map(createProductCard),
    );
    productsStatus.textContent = "";
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    productsStatus.textContent =
      "상품을 불러오지 못했어요. 페이지를 다시 열어 주세요.";
  }
}

showProducts();
