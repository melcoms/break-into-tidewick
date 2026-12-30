// Places an order. The form on a product's page sends it here.
function buy(request, db) {
  const customer = signedIn(request);
  if (!customer) return redirect("/login");

  const { product, quantity, note } = request.form;
  const item = db.get("SELECT price FROM products WHERE id = ?", product);
  const count = Number(quantity);
  if (!item) return refuse("We don't make that.");
  if (!Number.isInteger(count) || count < 1) return refuse("How many would you like?");

  const id = db.run(
    "INSERT INTO orders (customer_id, product_id, quantity, total, note) VALUES (?, ?, ?, ?, ?)",
    customer.id,
    product,
    count,
    item.price * count,
    note,
  );
  return redirect(`/order?id=${id}`);
}
