// Helps staff who forgot their password. Answers /reset
function reset(request, db) {
  const { email, answer } = request.form;
  if (!email) return resetForm();

  const person = db.get("SELECT * FROM staff WHERE email = ?", email);
  if (!person) return resetForm("Nobody here uses that address.");
  if (!answer) return questionForm(person);
  if (!sameWords(answer, person.answer)) return questionForm(person, "That's not what we have.");

  mail(person.email, "Choose a new password", newResetLink(person));
  return page("Check your email", "<p>We've sent you a link.</p>");
}
