# SNUG WRLD — 3D Fashion Wardrobe E-Commerce

Interactive 3D streetwear wardrobe built with **Next.js 14 (App Router, JavaScript)**, **Three.js / React Three Fiber**, **Drei**, **GSAP**, **Zustand**, and **CSS Modules**.

---

## 1. How to Run

From the project folder (`D:\snug-3d`):

```cmd
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 2. Project Structure

```
D:\snug-3d\
├── public/
│   ├── models/                 # Optional .glb 3D garment models
│   ├── garments/               # Front/back transparent PNG textures per variant
│   └── hdri/                   # Optional custom HDRI studio maps
├── src/
│   ├── app/
│   │   ├── layout.js           # Archivo Black & Inter Google Fonts + root layout
│   │   ├── globals.css         # Off-white studio theme, neon green accent, pill buttons
│   │   ├── page.js             # Homepage: interactive 3D clothing rack
│   │   ├── product/[id]/       # 2-column 3D product detail page
│   │   └── cart/               # Shopping bag page with localStorage persistence
│   ├── components/
│   │   ├── scene/
│   │   │   ├── Experience.jsx  # R3F Canvas, studio lights, ContactShadows, keyboard/touch nav
│   │   │   ├── Rack.jsx        # Brushed-chrome horizontal rail, end caps, guide collars
│   │   │   ├── Hanger.jsx      # Chrome wire hook + triangular hanger geometry
│   │   │   ├── Garment.jsx     # GLB / curved PNG / THREE.Shape fallback + hover/flip/fade
│   │   │   └── CameraRig.jsx   # GSAP 1s camera zoom & mobile framing animations
│   │   └── ui/
│   │       ├── Header.jsx      # Fixed top bar: ABOUT modal, SNUG logo, CLOSE ×, CART (N)
│   │       ├── Ticker.jsx      # Infinite pure-CSS neon green bottom ticker
│   │       ├── ProductInfo.jsx # Hover preview pill / Zoom title + [FRONT|BACK] + link
│   │       ├── Arrows.jsx      # Circular ← / → navigation buttons
│   │       ├── ColorTags.jsx   # Hanging colour variant tags in zoom view
│   │       └── Loader.jsx      # Loading progress overlay
│   ├── data/products.js        # Brand config + 7 streetwear products & INR pricing
│   └── store/useStore.js       # Zustand global state + localStorage cart persistence
```

---

## 3. How to Add a New Product

Open `src/data/products.js` and append a new entry to the `PRODUCTS` array:

```js
{
  id: 'my-new-hoodie',
  name: 'MY NEW HOODIE',
  price: 7999, // Price in INR
  description: 'Heavyweight brushed fleece hoodie.',
  details: [
    '450 GSM 100% cotton',
    'Boxy dropped-shoulder fit',
  ],
  type: 'jacket', // 'shirt' | 'tee' | 'jacket' | 'tank' | 'jersey'
  sizes: ['S', 'M', 'L', 'XL'],
  variants: [
    {
      color: 'black',
      hex: '#141414',
      front: '/garments/my-new-hoodie-black-front.png',
      back: '/garments/my-new-hoodie-black-back.png',
      model: null,
    },
  ],
}
```

If the PNG files do not exist yet, `Garment.jsx` automatically renders a coloured `THREE.Shape` silhouette in `variant.hex` with the product name drawn on a `CanvasTexture`.

---

## 4. How to Add Front / Back PNG Images

1. Export transparent-background PNGs for the front and back of each colour variant (recommended `512×640` or `1024×1280` aspect ratio).
2. Save them inside `public/garments/`, e.g.:
   - `public/garments/my-new-hoodie-black-front.png`
   - `public/garments/my-new-hoodie-black-back.png`
3. Reference them in `src/data/products.js` using `/garments/...`.
4. `PhotoGarment` in `src/components/scene/Garment.jsx` loads both textures with `useTexture`, applies `alphaTest={0.5}`, and maps them onto sine-curved `PlaneGeometry` shells so the fabric has 3D curvature.

---

## 5. How to Replace a Garment with a `.glb` Model

1. Place your `.glb` file inside `public/models/`, e.g. `public/models/varsity-black.glb`.
2. In `src/data/products.js`, set the variant's `model` property:

```js
model: '/models/varsity-black.glb'
```

`Garment.jsx` automatically detects `variant.model`, preloads it with `useGLTF.preload`, loads it via `useGLTF`, computes its bounding box, and auto-scales & centers it inside a `1.2`-unit tall frame on the hanger.

---

## 6. Where Each Interaction Is Coded

| Interaction | File |
| --- | --- |
| Global state (`selected`, `variant`, `side`, `hovered`, `cart`) & `localStorage` persistence | `src/store/useStore.js` |
| Rack layout, lighting, `ContactShadows`, `Escape` / `ArrowLeft` / `ArrowRight` keys, mobile swipe | `src/components/scene/Experience.jsx` |
| Camera zoom in/out & mobile 3-garment framing (`gsap.to` 1s `power3.inOut`) | `src/components/scene/CameraRig.jsx` |
| Hover lift (`z +0.25`), idle Z sway, zoom front/back flip (`0.8s`), 15% opacity fade, arrow slide-in, 3 rendering modes | `src/components/scene/Garment.jsx` |
| Chrome rail & guide collars | `src/components/scene/Rack.jsx` |
| Wire hanger hook & triangular shoulder geometry | `src/components/scene/Hanger.jsx` |
| Hanging colour tag switches in zoom view | `src/components/ui/ColorTags.jsx` |
| `[FRONT | BACK]` toggle, hovered pill, and `SEE AVAILABILITY →` link | `src/components/ui/ProductInfo.jsx` |
| Circular `←` / `→` edge navigation arrows | `src/components/ui/Arrows.jsx` |
| Fixed header (`ABOUT` modal, `SNUG` logo, `CLOSE ×`, `CART (N)`) | `src/components/ui/Header.jsx` |
| Infinite neon green CSS keyframe ticker | `src/components/ui/Ticker.jsx` |
| Dark-background 3D product viewer (`OrbitControls`), colour/size/qty picker, `ADD TO CART` & `BUY NOW` | `src/app/product/[id]/page.js` |
| Cart line items, quantity stepper, remove, subtotal/total, inline `CHECKOUT` message | `src/app/cart/page.js` |
