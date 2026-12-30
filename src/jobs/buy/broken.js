// Places an order. The form on a product's page sends it here.
function buy(request, db) {
  const customer = signedIn(request);
  if (!customer) return redirect("/login");

  const { product, quantity, price, note } = request.form;
  const total = Number(price) * Number(quantity);

  const id = db.run(
    "INSERT INTO orders (customer_id, product_id, quantity, total, note) VALUES (?, ?, ?, ?, ?)",
    customer.id,
    product,
    quantity,
    total,
    note,
  );
  return redirect(`/order?id=${id}`);
}
