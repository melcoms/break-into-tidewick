// What goes out today, for Marta. Answers /staff/deliveries
function deliveries(request, db) {
  if (!isStaff(request)) return redirect("/login");

  const orders = db.all("SELECT * FROM order_details WHERE note <> '' ORDER BY id DESC");
  for (const order of orders) order.note = order.note.replaceAll("<script>", "");
  const rows = orders.map(
    (order) => `<tr>
      <td>${order.id}</td>
      <td>${escape(order.product)}</td>
      <td>${order.note}</td>
      <td><input aria-label="Text for the label" value="${order.note}"></td>
    </tr>`,
  );
  return page(
    "Today's deliveries",
    `<table>
    <tr><th>Order</th><th>What</th><th>Note</th><th>Label</th></tr>
    ${rows.join("\n    ")}
  </table>`,
  );
}
