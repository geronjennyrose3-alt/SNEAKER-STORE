const express = require('express');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3000;
const products = JSON.parse(fs.readFileSync(path.join(__dirname, 'products.json'), 'utf8'));
const cobolProgram = path.resolve(__dirname, '../cobol/order');

app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.resolve(__dirname, '../frontend')));

app.get('/api/products', (_req, res) => {
  res.json(products);
});

app.post('/api/checkout', (req, res) => {
  const cart = req.body && req.body.cart;
  if (!Array.isArray(cart) || cart.length === 0 || cart.length > products.length) {
    return res.status(400).json({ error: 'Your cart is empty or invalid.' });
  }
  if (!fs.existsSync(cobolProgram)) {
    return res.status(503).json({ error: 'The checkout calculator is not compiled. Follow the setup instructions in README.md.' });
  }

  const normalized = [];
  for (const item of cart) {
    const product = products.find((entry) => entry.id === Number(item.id));
    const quantity = Number(item.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
      return res.status(400).json({ error: 'One or more cart items are invalid.' });
    }
    normalized.push({ product, quantity });
  }

  // Only trusted catalog prices and stock are sent to COBOL; the browser cannot set either.
  const input = `${normalized.length}\n${normalized.map(({ product, quantity }) => `${product.price},${product.stock},${quantity}`).join('\n')}\n`;
  const calculator = spawn(cobolProgram, [], { stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  let responded = false;
  const fail = (status, message) => {
    if (!responded) {
      responded = true;
      res.status(status).json({ error: message });
    }
  };

  calculator.stdout.setEncoding('utf8');
  calculator.stderr.setEncoding('utf8');
  calculator.stdout.on('data', (chunk) => { stdout += chunk; });
  calculator.stderr.on('data', (chunk) => { stderr += chunk; });
  calculator.on('error', () => fail(503, 'Could not start the COBOL checkout calculator.'));
  calculator.on('close', (code) => {
    if (responded) return;
    if (code !== 0) return fail(500, 'The COBOL checkout calculator failed.');

    const fields = stdout.trim().split('|');
    if (fields[0] === 'ERROR') {
      const messages = {
        OUT_OF_STOCK: 'The requested quantity exceeds the available stock.',
        INVALID_QUANTITY: 'Choose a quantity greater than zero.'
      };
      return fail(400, messages[fields[1]] || 'The order could not be validated.');
    }
    if (fields.length !== 4 || fields[0] !== 'OK' || fields.slice(1).some((value) => !/^\d+$/.test(value))) {
      console.error('Unexpected COBOL output:', stdout, stderr);
      return fail(500, 'The checkout calculator returned an invalid result.');
    }

    const [subtotal, discount, total] = fields.slice(1).map(Number);
    return res.json({
      items: normalized.map(({ product, quantity }) => ({ id: product.id, name: product.name, price: product.price, quantity })),
      subtotal,
      discount,
      total
    });
  });
  calculator.stdin.end(input);
});

app.get('*', (_req, res) => {
  res.sendFile(path.resolve(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`SneakerHub is running at http://localhost:${PORT}`);
});
