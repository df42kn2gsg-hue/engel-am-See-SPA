import { auth, db } from "./firebase.js";
import {
  collection, addDoc, serverTimestamp, doc, getDoc, setDoc,
  getDocs, query, orderBy, limit
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";
import {
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";

// EmailJS-Daten aus EmailJS > Account / Email Services / Email Templates eintragen.
const EMAILJS_PUBLIC_KEY = "DEIN_EMAILJS_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "DEIN_EMAILJS_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "DEIN_EMAILJS_TEMPLATE_ID";
const RECEPTION_EMAIL = "rezeption@hotel-engel-am-see.de"; // bei Bedarf anpassen

const params = new URLSearchParams(location.search);
const teamMode = params.has("team");
const guestView = document.getElementById("guestView");
const adminView = document.getElementById("adminView");
const form = document.getElementById("requestForm");
const feedback = document.getElementById("formFeedback");
const sendButton = document.getElementById("sendRequest");
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("date").min = new Date().toISOString().slice(0,10);

if (teamMode) {
  guestView.hidden = true;
  adminView.hidden = false;
  document.title = "ENGEL SPA · Team";
} else {
  guestView.hidden = false;
  adminView.hidden = true;
}

async function loadPublicContent() {
  try {
    const snap = await getDoc(doc(db, "spa", "content"));
    if (snap.exists()) {
      const content = snap.data();
      if (content.intro) document.getElementById("spaIntro").textContent = content.intro;
    }
  } catch (error) {
    console.warn("SPA-Inhalte konnten nicht geladen werden.", error);
  }
}
loadPublicContent();

function emailConfigured() {
  return window.emailjs &&
    !EMAILJS_PUBLIC_KEY.startsWith("DEIN_") &&
    !EMAILJS_SERVICE_ID.startsWith("DEIN_") &&
    !EMAILJS_TEMPLATE_ID.startsWith("DEIN_");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedback.textContent = "";
  if (!form.reportValidity()) return;

  const request = {
    treatment: document.getElementById("treatment").value,
    requestedDate: document.getElementById("date").value,
    timePreference: document.getElementById("timePreference").value,
    alternative: document.getElementById("alternative").value.trim(),
    guestName: document.getElementById("guestName").value.trim(),
    room: document.getElementById("room").value.trim(),
    message: document.getElementById("message").value.trim(),
    privacyAccepted: document.getElementById("privacy").checked,
    status: "Neu",
    createdAt: serverTimestamp()
  };

  sendButton.disabled = true;
  sendButton.textContent = "Anfrage wird übermittelt …";
  try {
    // Jede Anfrage wird als eigener Datensatz gespeichert.
    const requestRef = await addDoc(collection(db, "spaRequests"), request);

    // E-Mail ist die Benachrichtigung; Firestore bleibt die zentrale Anfrageablage.
    if (emailConfigured()) {
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email: RECEPTION_EMAIL,
        request_id: requestRef.id,
        treatment: request.treatment,
        requested_date: request.requestedDate,
        time_preference: request.timePreference,
        alternative: request.alternative || "Keine Angabe",
        guest_name: request.guestName,
        room: request.room,
        message: request.message || "Keine weitere Nachricht"
      });
      feedback.textContent = "Vielen Dank! Ihre Anfrage ist bei unserem Team eingegangen. Wir prüfen die Verfügbarkeit und melden uns mit passenden Terminvorschlägen.";
    } else {
      feedback.textContent = "Ihre Anfrage wurde gespeichert. Der E-Mail-Versand ist noch nicht eingerichtet. Unser Team kann die Anfrage im Team-Bereich einsehen.";
    }
    form.reset();
    document.getElementById("date").min = new Date().toISOString().slice(0,10);
  } catch (error) {
    console.error(error);
    feedback.textContent = "Das hat leider nicht funktioniert. Bitte versuchen Sie es erneut oder wenden Sie sich direkt an die Rezeption.";
  } finally {
    sendButton.disabled = false;
    sendButton.innerHTML = 'Anfrage senden <span>↗</span>';
  }
});

// Team-Anmeldung nur im ?team-Modus
const loginForm = document.getElementById("loginForm");
const loginPanel = document.getElementById("loginPanel");
const adminContent = document.getElementById("adminContent");
const logoutButton = document.getElementById("logoutButton");
const loginFeedback = document.getElementById("loginFeedback");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginFeedback.textContent = "";
  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("loginEmail").value.trim(),
      document.getElementById("loginPassword").value
    );
  } catch (error) {
    loginFeedback.textContent = "Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.";
  }
});

logoutButton.addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (!teamMode) return;
  loginPanel.hidden = !!user;
  adminContent.hidden = !user;
  logoutButton.hidden = !user;
  if (user) {
    await loadRequests();
    await loadEditorContent();
  }
});

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab === button));
    document.getElementById("requestsPanel").hidden = button.dataset.tab !== "requests";
    document.getElementById("contentPanel").hidden = button.dataset.tab !== "content";
  });
});

async function loadRequests() {
  const target = document.getElementById("requestList");
  target.innerHTML = '<p class="muted">Anfragen werden geladen …</p>';
  try {
    const q = query(collection(db, "spaRequests"), orderBy("createdAt", "desc"), limit(100));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      target.innerHTML = '<p class="muted">Noch keine Anfragen vorhanden.</p>';
      return;
    }
    target.innerHTML = snapshot.docs.map((item) => {
      const r = item.data();
      const date = r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString("de-DE") : "Gerade eingegangen";
      const safe = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
      return `<article class="request-item">
        <div><div class="request-meta">${safe(date)} · ${safe(r.room ? "Zimmer " + r.room : "")}</div>
        <h3>${safe(r.treatment)}</h3>
        <p><strong>${safe(r.guestName)}</strong> · Wunschdatum: ${safe(r.requestedDate)} · ${safe(r.timePreference || "Flexibel")}</p>
        <p>Alternative: ${safe(r.alternative || "–")}</p><p>Nachricht: ${safe(r.message || "–")}</p>
        <p class="muted">Anfrage-ID: ${safe(item.id)}</p></div><span class="request-status">${safe(r.status || "Neu")}</span>
      </article>`;
    }).join("");
  } catch (error) {
    console.error(error);
    target.innerHTML = '<p class="muted">Anfragen konnten nicht geladen werden. Bitte Firebase-Regeln und Anmeldung prüfen.</p>';
  }
}
document.getElementById("refreshRequests").addEventListener("click", loadRequests);

async function loadEditorContent() {
  try {
    const snap = await getDoc(doc(db, "spa", "content"));
    document.getElementById("editIntro").value = snap.exists()
      ? (snap.data().intro || "")
      : document.getElementById("spaIntro").textContent;
  } catch (error) {
    document.getElementById("contentFeedback").textContent = "Inhalte konnten nicht geladen werden.";
  }
}
document.getElementById("contentForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const contentFeedback = document.getElementById("contentFeedback");
  try {
    await setDoc(doc(db, "spa", "content"), {
      intro: document.getElementById("editIntro").value.trim(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    document.getElementById("spaIntro").textContent = document.getElementById("editIntro").value.trim();
    contentFeedback.textContent = "Änderungen wurden gespeichert.";
  } catch (error) {
    console.error(error);
    contentFeedback.textContent = "Speichern fehlgeschlagen. Bitte Berechtigungen prüfen.";
  }
});
