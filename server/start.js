const { boot } = require('./index');

const PORT = process.env.PORT || 4000;
const app = boot();

app.listen(PORT, () => {
  console.log(`InventoryHub running at http://localhost:${PORT}`);
  console.log(`API base: http://localhost:${PORT}/api/inventory`);
});
