/**
 * Contact form: sends messages to Shyam's email through FormSubmit (https://formsubmit.co).
 * No server or PHP needed, so it works on Vercel.
 */
(function () {
  "use strict";

  const form = document.getElementById("contact-form");
  if (!form) return;

  const endpoint = "https://formsubmit.co/ajax/shyam9502772622@gmail.com";
  const loading = form.querySelector(".loading");
  const errorBox = form.querySelector(".error-message");
  const sentBox = form.querySelector(".sent-message");
  const button = form.querySelector('button[type="submit"]');

  function show(el) { el.style.display = "block"; }
  function hide(el) { el.style.display = "none"; }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Bots fill the hidden field; silently ignore them.
    if (form.querySelector('[name="_honey"]').value) return;

    hide(errorBox);
    hide(sentBox);
    show(loading);
    button.disabled = true;

    const data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      message: form.message.value.trim(),
      _subject: "Portfolio message: " + form.subject.value.trim(),
      _replyto: form.email.value.trim(),
      _template: "table",
      _captcha: "false"
    };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      });
      const result = await response.json().catch(function () { return {}; });

      if (!response.ok || String(result.success) !== "true") {
        throw new Error(result.message || "The message could not be sent.");
      }

      hide(loading);
      show(sentBox);
      form.reset();
    } catch (err) {
      hide(loading);
      errorBox.textContent =
        "Sorry, your message couldn't be sent (" + err.message + "). Please email me directly at shyam9502772622@gmail.com.";
      show(errorBox);
    } finally {
      button.disabled = false;
    }
  });
})();
