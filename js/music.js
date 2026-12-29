import { db } from "./firebase-config.js";
import { collection, getDocs, orderBy, query } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let allTracks = [];

async function fetchTracks() {
  const musicList = document.getElementById("musicList");
  if (!musicList) return;

  musicList.innerHTML = `<p class="track-meta">Loading latest releases...</p>`;
  try {
    const q = query(collection(db, "tracks"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    allTracks = snapshot.docs.map((doc) => doc.data());
    renderTracks();
  } catch (error) {
    musicList.innerHTML = `<p class="status-msg status-error">Could not load tracks: ${error.message}</p>`;
  }
}

function renderTracks(filterText = "") {
  const musicList = document.getElementById("musicList");
  if (!musicList) return;

  const q = filterText.toLowerCase();
  const filtered = allTracks.filter((track) =>
    track.title.toLowerCase().includes(q) ||
    track.artist.toLowerCase().includes(q) ||
    track.genre.toLowerCase().includes(q)
  );

  musicList.innerHTML = "";
  if (filtered.length === 0) {
    musicList.innerHTML = `<p class="track-meta">No songs found yet. Log in to upload the first track!</p>`;
    return;
  }

  filtered.forEach((track) => {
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
    musicList.appendChild(card);
  });
}

const searchInput = document.getElementById("searchTracks");
if (searchInput) {
  searchInput.addEventListener("input", (e) => renderTracks(e.target.value));
}

fetchTracks();