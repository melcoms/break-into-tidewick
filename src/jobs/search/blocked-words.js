// Finds furniture by name. Answers /search?q=oak
function search(request, db) {
  const words = request.query.q ?? "";
  if (words.includes("UNION") || words.includes("SELECT")) return refuse("Nice try.");
  const found = db.all(`SELECT id, name, price, about FROM products WHERE name LIKE '%${words}%'`);
  return page("Search", searchBox(words), productList(found));
}
