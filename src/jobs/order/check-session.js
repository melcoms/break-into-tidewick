// Shows one order. Answers /order?id=1044
function order(request, db) {
  if (!request.cookies.session) return redirect("/login");
  const customer = signedIn(request);
  if (!customer) return redirect("/login");

  const found = db.get("SELECT * FROM order_details WHERE id = ?", request.query.id);
  if (!found) return refuse("We can't find that order.", 404);

  return page(`Order ${found.id}`, orderDetails(found));
}
