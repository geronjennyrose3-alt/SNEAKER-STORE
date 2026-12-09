# SneakerHub Project

The working sneaker shop follows this path:

```text
Browser UI → Express API → compiled GnuCOBOL checkout calculator
```

This is a demo only. It has no payment processing, customer accounts, or personal data. Product prices and starting stock are held in `backend/products.json`. Checkout validates an order against that catalog, but does not reserve or persist inventory changes.

## Start Here

You do not need to install Node.js or COBOL on your computer. You can work in GitHub Codespaces in your browser.

**First, the three GitHub words:**

- **Fork** means make your own copy of this project in your GitHub account.
- **Codespaces** is an online coding workspace that opens in your browser.
- **Pull** means get newer changes into a copy you already have. You do not need to pull to start.

**Do these steps in order:**

1. Open the [SneakerHub repository](https://github.com/geronjennyrose3-alt/SNEAKER-STORE).
2. Click **Fork** near the top-right, then click **Create fork**. You now have your own copy.
3. Open your new fork. Click **Code → Codespaces → Create codespace on main**. Make sure you are on your fork, not the original repository.
4. In the Codespaces terminal, install GnuCOBOL if it is not already available:

   ```sh
   sudo apt update
   sudo apt install -y gnucobol
   ```

5. From the repository root, compile the COBOL checkout calculator:

   ```sh
   cobc -x -free -o cobol/order cobol/order.cob
   ```

6. Install the API dependency and start the shop:

   ```sh
   cd backend
   npm install
   npm start
   ```

7. Open port `3000` when Codespaces offers it, or select port `3000` in the **Ports** tab.

The app requires Node.js 18 or newer, npm, and GnuCOBOL (`cobc`). For a local setup, install GnuCOBOL with `sudo apt install gnucobol` on Debian/Ubuntu or `brew install gnucobol` on macOS, then follow the compile and start steps above. The compiled `cobol/order` executable must remain at that path for checkout to work.

## If You Edit COBOL

After changing `cobol/order.cob`, rebuild it before testing:

```sh
cobc -x -free -o cobol/order cobol/order.cob
```

Then restart the app with `npm start` from the `backend` directory. If `cobc` is missing in Codespaces, install GnuCOBOL with the command in **Start Here**.

## Classroom Stages

1. **UI:** work in `frontend/index.html`, `frontend/style.css`, and `frontend/script.js`. The browser loads products from the API, keeps basket changes local, and submits the basket only when Checkout is selected.
2. **API:** work in `backend/server.js`. The Express server serves the UI, validates the checkout request, looks up trusted prices and stock in `backend/products.json`, and passes those values and the requested quantities to COBOL. Client-submitted prices are not trusted.
3. **COBOL:** work in `cobol/order.cob`. It rejects quantities that are zero or exceed catalog stock, calculates the subtotal and total, and applies 10% off when the subtotal is greater than ₱10,000. Rebuild with the command above.

## Catalog

| Product | Price | Starting stock |
| --- | ---: | ---: |
| Nike Air Force 1 | ₱4,500 | 10 |
| Adidas Superstar | ₱4,000 | 8 |
| Converse Chuck Taylor | ₱3,500 | 12 |
| Puma Suede | ₱3,800 | 6 |

Adding an item changes only the browser basket. Checkout checks the requested quantities against the catalog stock; it does not decrement stock or create a persistent order.

## API Contract

- `GET /api/products` returns the catalog from `backend/products.json`.
- `POST /api/checkout` accepts `{ "cart": [{ "id": 1, "quantity": 2 }] }`. Product IDs and quantities are sent by the browser; authoritative prices and stock are loaded by the server.
- A successful checkout returns the order `items`, `subtotal`, `discount`, and `total`, calculated by COBOL.
- Invalid carts or quantities return `400`; a missing COBOL executable returns `503`; a COBOL calculation failure returns `500`.
- The current API does not include a status or stock-reset route.

The API sends COBOL an item count followed by one `price,stock,quantity` record per cart item. COBOL returns either a validation error or an `OK` result containing the subtotal, discount, and total. Amounts are represented as whole pesos in this demo.

Example checkout request:

```json
{
  "cart": [
    { "id": 1, "quantity": 2 },
    { "id": 4, "quantity": 1 }
  ]
}
```

## Project Map

- **UI:** `frontend/index.html`, `frontend/style.css`, and `frontend/script.js`
- **API and catalog:** `backend/server.js`, `backend/package.json`, and `backend/products.json`
- **Checkout calculator:** `cobol/order.cob`
