
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCbx-IfrBCTAC1QS0hosp9xLd5COH5flIw",
  authDomain: "hotel-engel-am-see-gaestemappe.firebaseapp.com",
  projectId: "hotel-engel-am-see-gaestemappe",
  storageBucket: "hotel-engel-am-see-gaestemappe.firebasestorage.app",
  messagingSenderId: "254143213047",
  appId: "1:254143213047:web:f67023c60db1329d04d2f2"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
