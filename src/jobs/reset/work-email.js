// Helps staff who forgot their password. Answers /reset
function reset(request, db) {
  const { email, answer } = request.form;
  if (!email) return resetForm();
  if (!email.endsWith("@tidewickfurniture.com")) return resetForm("Use your work email.");

  const person = db.get("SELECT * FROM staff WHERE email = ?", email);
  if (!person) return resetForm("Nobody here uses that address.");
  if (!answer) return questionForm(person);
  if (!sameWords(answer, person.answer)) return questionForm(person, "That's not what we have.");

  return redirect(newResetLink(person));
}
