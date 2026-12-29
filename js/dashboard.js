import { auth, db, storage } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

let currentUser = null;
let currentProfile = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  currentUser = user;
  const userSnap = await getDoc(doc(db, "users", user.uid));
  currentProfile = userSnap.exists() ? userSnap.data() : { name: user.email, role: "Artist" };

  document.getElementById("welcomeHeading").textContent = `Welcome, ${currentProfile.name}`;
  document.getElementById("userMeta").textContent = `Role: ${currentProfile.role} • ${user.email}`;
  document.getElementById("artistName").value = currentProfile.name;

  loadMyTracks();
});

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    await signOut(auth);
    window.location.href = "login.html";
  });
}

async function loadMyTracks() {
  const container = document.getElementById("myTracksList");
  if (!container || !currentUser) return;

  container.innerHTML = `<p class="track-meta">Loading your tracks...</p>`;
  const q = query(collection(db, "tracks"), where("uploaderUid", "==", currentUser.uid));
  const snapshot = await getDocs(q);
  container.innerHTML = "";

  if (snapshot.empty) {
    container.innerHTML = `<p class="track-meta">No songs uploaded yet. Drop your first track above.</p>`;
    return;
  }

  snapshot.forEach((docSnap) => {
    const track = docSnap.data();
    const card = document.createElement("article");
    card.className = "track-card";
    card.innerHTML = `
      <div class="track-header">
        <div>
          <h4></h4>
          <p class="track-meta"></p>
        </div>
        <a class="btn btn-secondary" target="_blank" download>Download MP3</a>
      </div>
      <audio controls></audio>
    `;
    card.querySelector("h4").textContent = track.title;
    card.querySelector("p").textContent = `${track.artist} • ${track.genre}`;
    const link = card.querySelector("a");
    link.href = track.audioUrl;
    card.querySelector("audio").src = track.audioUrl;
    container.appendChild(card);
  });
}

const uploadForm = document.getElementById("uploadForm");
const uploadStatus = document.getElementById("uploadStatus");

if (uploadForm) {
  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUser) return;

    const title = document.getElementById("songTitle").value.trim();
    const artist = document.getElementById("artistName").value.trim();
    const genre = document.getElementById("songGenre").value;
    const file = document.getElementById("audioFile").files[0];

    if (!file) return;

    try {
      uploadStatus.className = "status-msg";
      uploadStatus.textContent = "Uploading audio to cloud... please wait.";

      // 1. Upload file to Firebase Storage
      const storageRef = ref(storage, `tracks/${currentUser.uid}/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const audioUrl = await getDownloadURL(snapshot.ref);

      // 2. Save track metadata to Firestore
      await addDoc(collection(db, "tracks"), {
        title,
        artist,
        genre,
        audioUrl,
        uploaderUid: currentUser.uid,
        createdAt: serverTimestamp()
      });

      uploadStatus.className = "status-msg status-success";
      uploadStatus.textContent = `"${title}" is now live for everyone to stream and download!`;
      uploadForm.reset();
      document.getElementById("artistName").value = currentProfile.name;
      loadMyTracks();
    } catch (error) {
      uploadStatus.className = "status-msg status-error";
      uploadStatus.textContent = `Upload failed: ${error.message}`;
    }
  });
}
