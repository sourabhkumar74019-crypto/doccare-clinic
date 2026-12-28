/* =========================================================
   Aarogya Clinic — page behaviour
   ========================================================= */

/* The clinic's WhatsApp number: country code + number, digits only.
   Appointment requests are sent to this number. */
var WHATSAPP_NUMBER = "919876543210";

document.documentElement.classList.add("js");

/* ---------- Phone menu ---------- */
(function () {
  var toggle = document.getElementById("menu-toggle");
  var menu = document.getElementById("mobile-menu");
  if (!toggle || !menu) return;

  function setOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", function () {
    setOpen(menu.hidden);
  });
  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setOpen(false);
  });
})();

/* ---------- Questions: keep only one answer open ---------- */
(function () {
  var items = document.querySelectorAll(".faq details");
  items.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      items.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})();

/* ---------- Fade sections in while scrolling ---------- */
(function () {
  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(function (item) { item.classList.add("is-visible"); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach(function (item) { observer.observe(item); });
})();

/* ---------- Count the numbers up once ---------- */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var numbers = document.querySelectorAll("[data-count]");
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  function run(el) {
    var target = Number(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var start = null;
    var duration = 1200;
    function frame(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-IN") + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        run(entry.target);
        observer.unobserve(entry.target);
      }
    });
  });
  numbers.forEach(function (el) { observer.observe(el); });
})();

/* ---------- Appointment form ----------
   There is no server. A correct request opens WhatsApp with the details
   already written, addressed to the clinic; the patient presses Send. */
(function () {
  var form = document.getElementById("booking-form");
  var done = document.getElementById("booking-done");
  if (!form || !done) return;

  var fields = {
    name: document.getElementById("f-name"),
    phone: document.getElementById("f-phone"),
    date: document.getElementById("f-date"),
    slot: document.getElementById("f-slot"),
    doctor: document.getElementById("f-doctor"),
    reason: document.getElementById("f-reason")
  };

  // No booking for days that have already passed.
  var now = new Date();
  function pad(n) { return String(n).padStart(2, "0"); }
  fields.date.min = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());

  function readValues() {
    return {
      name: fields.name.value.trim(),
      phone: fields.phone.value.trim(),
      date: fields.date.value,
      slot: fields.slot.value,
      doctor: fields.doctor.value,
      reason: fields.reason.value.trim()
    };
  }

  function validate(values) {
    var errors = {};
    if (values.name.length < 2) errors.name = "Please enter the patient's name.";
    var digits = values.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 12) errors.phone = "Please enter a 10-digit mobile number.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) errors.date = "Please choose a day.";
    if (!values.slot) errors.slot = "Please choose morning or evening.";
    return errors;
  }

  function showError(key, message) {
    var field = fields[key];
    var box = document.getElementById(field.id + "-error");
    if (!box) return;
    if (message) {
      box.textContent = message;
      box.hidden = false;
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", box.id);
    } else {
      box.hidden = true;
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  function formatDay(isoDate) {
    var parts = isoDate.split("-");
    return parts[2] + "-" + parts[1] + "-" + parts[0];
  }

  function buildWhatsAppUrl(values) {
    var lines = [
      "Namaste, I would like to book an appointment.",
      "Name: " + values.name,
      "Mobile: " + values.phone,
      "Day: " + formatDay(values.date),
      "Time: " + values.slot
    ];
    if (values.doctor) lines.push("Doctor: " + values.doctor);
    if (values.reason) lines.push("Problem: " + values.reason);
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  ["name", "phone", "date", "slot"].forEach(function (key) {
    fields[key].addEventListener("input", function () { showError(key, ""); });
    fields[key].addEventListener("change", function () { showError(key, ""); });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var values = readValues();
    var errors = validate(values);
    var firstBad = null;
    ["name", "phone", "date", "slot"].forEach(function (key) {
      showError(key, errors[key] || "");
      if (errors[key] && !firstBad) firstBad = fields[key];
    });
    if (firstBad) {
      firstBad.focus();
      return;
    }

    var url = buildWhatsAppUrl(values);
    window.open(url, "_blank", "noopener");
    document.getElementById("done-name").textContent = values.name;
    document.getElementById("done-whatsapp").href = url;
    form.hidden = true;
    done.hidden = false;
  });

  document.getElementById("book-another").addEventListener("click", function () {
    form.reset();
    done.hidden = true;
    form.hidden = false;
    fields.name.focus();
  });
})();
