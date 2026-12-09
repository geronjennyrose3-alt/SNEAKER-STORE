# SneakerHub

A responsive sneaker shopping web application with an Express API and a COBOL checkout calculator. The browser handles the shopping experience; COBOL validates stock and quantities, calculates line totals, applies the 10% discount on orders above ₱10,000, and returns the final amount.

## Project structure

```text
SneakerHub/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── backend/
│   ├── package.json
│   ├── products.json
│   └── server.js
└── cobol/
    └── order.cob
```

## Requirements

- Node.js 18 or newer
- npm
- GnuCOBOL (`cobc`)

On Debian/Ubuntu, install GnuCOBOL with `sudo apt install gnucobol`. On macOS with Homebrew, use `brew install gnucobol`.

## Run locally

From the repository root, compile the COBOL program and install the API dependency:

```bash
cobc -x -free -o cobol/order cobol/order.cob
cd backend
npm install
npm start
```

Open <http://localhost:3000>. Keep the compiled `cobol/order` executable at that path; the server starts it for each checkout. Recompile after editing `order.cob`.

## How checkout works

1. `GET /api/products` returns the catalog in `backend/products.json`.
2. The browser sends product IDs and quantities to `POST /api/checkout`.
3. The server looks up authoritative prices and stock from the catalog. Client-submitted prices are never trusted.
4. Node starts the COBOL executable without a shell and sends the item count followed by `price,stock,quantity` records.
5. COBOL rejects quantities that are zero or exceed stock, calculates subtotals and the order total, and applies 10% off when the subtotal is greater than ₱10,000.
6. The API returns the COBOL-calculated subtotal, discount, and total to the browser.

Example checkout request:

```json
{
  "cart": [
    { "id": 1, "quantity": 2 },
    { "id": 4, "quantity": 1 }
  ]
}
```

The price and stock displayed in the cart are for convenience only; the checkout calculation and stock validation are performed by COBOL using the server-side catalog. The current demo clears the cart after a successful calculation; it does not collect payment or persist orders.
