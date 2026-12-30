// Helps staff who forgot their password. Answers /reset
function reset(request, db) {
  const { email, answer } = request.form;
  if (!email) return resetForm();

  const person = db.get("SELECT * FROM staff WHERE email = ?", email);
  if (!person) return resetForm("Nobody here uses that address.");
  if (!answer) return questionForm(person);
  if (person.tries >= 3) return refuse("Too many tries. Ask the IT desk.");
  if (!sameWords(answer, person.answer)) {
    db.run("UPDATE staff SET tries = tries + 1 WHERE id = ?", person.id);
    return questionForm(person, "That's not what we have.");
  }

  return redirect(newResetLink(person));
}
