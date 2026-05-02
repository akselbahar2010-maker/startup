const people = [
  {
    id: 1,
    name: "Maya Chen",
    city: "Taipei",
    initials: "MC",
    score: 98,
    teaches: ["Product design", "Figma", "Portfolio review"],
    wants: ["Guitar basics", "Turkish culture"],
    bio: "Design lead who loves helping beginners turn messy ideas into clean app flows.",
    times: ["Today 19:00", "Tomorrow 10:30", "Fri 16:00", "Sat 12:00"],
  },
  {
    id: 2,
    name: "Jonas Weber",
    city: "Berlin",
    initials: "JW",
    score: 94,
    teaches: ["Spanish practice", "Public speaking", "Travel planning"],
    wants: ["Beginner coding", "Productivity systems"],
    bio: "Friendly language coach. Good at making awkward first conversations feel easy.",
    times: ["Today 21:00", "Tomorrow 18:00", "Thu 20:30", "Sun 11:00"],
  },
  {
    id: 3,
    name: "Amina Okafor",
    city: "Lagos",
    initials: "AO",
    score: 91,
    teaches: ["Beat making", "Music theory", "Creative confidence"],
    wants: ["Coding basics", "App ideas"],
    bio: "Producer and student. Teaches music from zero with simple, practical exercises.",
    times: ["Tomorrow 15:00", "Thu 17:00", "Sat 14:30", "Sun 19:00"],
  },
];

const defaultSessions = [
  {
    id: 1,
    name: "Jonas Weber",
    topic: "Spanish conversation",
    time: "Thursday, 20:30",
    type: "learn",
    status: "Costs 1 credit",
    minutes: 30,
  },
  {
    id: 2,
    name: "Leo Santos",
    topic: "You teach coding basics",
    time: "Friday, 18:00",
    type: "teach",
    completed: false,
    status: "Earns 1 credit",
    minutes: 30,
  },
];

function loadFromDatabase(key, fallback) {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;
  return JSON.parse(saved);
}

function saveToDatabase(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let sessions = loadFromDatabase("skillswap-sessions", defaultSessions);
let credits = loadFromDatabase("skillswap-credits", 3);
let selectedPerson = people[0];
let selectedTime = selectedPerson.times[0];
let activeSession = sessions[0];
let callSecondsLeft = activeSession.minutes * 60;
let callTimerId = null;

const creditBalance = document.querySelector("#creditBalance");
const matchList = document.querySelector("#matchList");
const bookingCard = document.querySelector("#bookingCard");
const bookingTitle = document.querySelector("#bookingTitle");
const sessionList = document.querySelector("#sessionList");
const profileModal = document.querySelector("#profileModal");
const creditStoreModal = document.querySelector("#creditStoreModal");
const roomTitle = document.querySelector("#roomTitle");
const roomInitials = document.querySelector("#roomInitials");
const chatLog = document.querySelector("#chatLog");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const callTimer = document.querySelector("#callTimer");
const startCallButton = document.querySelector("#startCallButton");

function updateCredits() {
  creditBalance.textContent = credits;
  saveToDatabase("skillswap-credits", credits);
}

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

function chatKey(sessionId) {
  return `skillswap-chat-${sessionId}`;
}

function getMessages(sessionId) {
  const saved = localStorage.getItem(chatKey(sessionId));
  if (saved) return JSON.parse(saved);
  return [
    {
      sender: activeSession.name,
      text: `Hey Aksel, ready for ${activeSession.topic}?`,
      time: "Just now",
    },
  ];
}

function saveMessages(sessionId, messages) {
  saveToDatabase(chatKey(sessionId), messages);
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderMatches() {
  matchList.innerHTML = people
    .map(
      (person) => `
        <article class="match-card">
          <div class="person-row">
            <div class="avatar">${person.initials}</div>
            <div>
              <strong>${person.name}</strong>
              <p class="muted">${person.city} - ${person.score}% match</p>
            </div>
          </div>
          <p class="muted">${person.bio}</p>
          <div class="tag-row">
            ${person.teaches.map((skill) => `<span class="tag">${skill}</span>`).join("")}
          </div>
          <div class="card-actions">
            <button class="book-button" data-book="${person.id}">Book</button>
            <button class="ghost-button" data-profile="${person.id}">Profile</button>
          </div>
        </article>
      `
    )
    .join("");
}

function renderBooking() {
  bookingTitle.textContent = `Book ${selectedPerson.name}`;
  bookingCard.innerHTML = `
    <div class="person-row">
      <div class="avatar">${selectedPerson.initials}</div>
      <div>
        <strong>${selectedPerson.name}</strong>
        <p class="muted">${selectedPerson.city} - 30-minute video session</p>
      </div>
    </div>
    <p>${selectedPerson.bio}</p>
    <div class="tag-row">
      ${selectedPerson.teaches.map((skill) => `<span class="tag">${skill}</span>`).join("")}
    </div>
    <div class="time-grid">
      ${selectedPerson.times
        .map(
          (time) =>
            `<button class="time-button ${time === selectedTime ? "selected" : ""}" data-time="${time}">${time}</button>`
        )
        .join("")}
    </div>
    <button class="primary-button" id="confirmBookingButton">Spend 1 credit and book</button>
  `;
}

function renderSessions() {
  sessionList.innerHTML = sessions
    .map(
      (session) => `
        <article class="session-card">
          <div class="session-row">
            <div class="avatar">${session.name
              .split(" ")
              .map((part) => part[0])
              .join("")}</div>
            <div>
              <strong>${session.topic}</strong>
              <p class="muted">${session.name} - ${session.time}</p>
            </div>
          </div>
          <p class="muted">${session.status}</p>
          <button class="ghost-button room-button" data-open-room="${session.id}">Open chat and video</button>
          ${
            session.type === "teach"
              ? `<button class="complete-button" data-complete-session="${session.id}" ${
                  session.completed ? "disabled" : ""
                }>${session.completed ? "Credit earned" : "Mark taught and earn"}</button>`
              : ""
          }
        </article>
      `
    )
    .join("");
}

function renderRoom() {
  roomTitle.textContent = activeSession.topic;
  roomInitials.textContent = getInitials(activeSession.name);
  callSecondsLeft = activeSession.minutes * 60;
  callTimer.textContent = formatTime(callSecondsLeft);
  startCallButton.textContent = "Start video call";
  startCallButton.disabled = false;

  const messages = getMessages(activeSession.id);
  chatLog.innerHTML = messages
    .map(
      (message) => `
        <div class="chat-message ${message.sender === "Aksel" ? "mine" : ""}">
          <strong>${escapeHtml(message.sender)}</strong>
          <p>${escapeHtml(message.text)}</p>
          <span>${escapeHtml(message.time)}</span>
        </div>
      `
    )
    .join("");
  chatLog.scrollTop = chatLog.scrollHeight;
}

function startCallTimer() {
  clearInterval(callTimerId);
  startCallButton.disabled = true;
  startCallButton.textContent = "Call running";
  callTimerId = setInterval(() => {
    callSecondsLeft -= 1;
    callTimer.textContent = formatTime(Math.max(callSecondsLeft, 0));
    if (callSecondsLeft <= 0) {
      clearInterval(callTimerId);
      startCallButton.textContent = "Time ended";
    }
  }, 1000);
}

function showScreen(screenName) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.screen === screenName);
  });
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active");
  });
  document.querySelector(`#${screenName}Screen`).classList.add("active");
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-screen]");
  if (tab) showScreen(tab.dataset.screen);

  const bookButton = event.target.closest("[data-book]");
  if (bookButton) {
    selectedPerson = people.find((person) => person.id === Number(bookButton.dataset.book));
    selectedTime = selectedPerson.times[0];
    renderBooking();
    showScreen("booking");
  }

  const profileButton = event.target.closest("[data-profile]");
  if (profileButton) {
    const person = people.find((item) => item.id === Number(profileButton.dataset.profile));
    selectedPerson = person;
    selectedTime = person.times[0];
    renderBooking();
    showScreen("booking");
  }

  const timeButton = event.target.closest("[data-time]");
  if (timeButton) {
    selectedTime = timeButton.dataset.time;
    renderBooking();
  }

  if (event.target.closest("#confirmBookingButton")) {
    if (credits < 1) {
      bookingCard.insertAdjacentHTML("beforeend", `<p class="muted">You need to earn a credit before booking.</p>`);
      return;
    }
    credits -= 1;
    sessions.unshift({
      id: Date.now(),
      name: selectedPerson.name,
      topic: selectedPerson.teaches[0],
      time: selectedTime,
      type: "learn",
      status: "Booked - 1 credit spent",
      minutes: 30,
    });
    saveToDatabase("skillswap-sessions", sessions);
    updateCredits();
    renderSessions();
    showScreen("sessions");
  }

  if (event.target.closest("#earnCreditsButton")) {
    creditStoreModal.showModal();
  }

  const buyCreditsButton = event.target.closest("[data-buy-credits]");
  if (buyCreditsButton) {
    credits += Number(buyCreditsButton.dataset.buyCredits);
    updateCredits();
    creditStoreModal.close();
  }

  const openRoomButton = event.target.closest("[data-open-room]");
  if (openRoomButton) {
    activeSession = sessions.find((item) => item.id === Number(openRoomButton.dataset.openRoom));
    clearInterval(callTimerId);
    renderRoom();
    showScreen("room");
  }

  const completeButton = event.target.closest("[data-complete-session]");
  if (completeButton) {
    const session = sessions.find((item) => item.id === Number(completeButton.dataset.completeSession));
    if (!session || session.completed) return;
    session.completed = true;
    session.status = "Completed - 1 credit earned";
    credits += 1;
    saveToDatabase("skillswap-sessions", sessions);
    updateCredits();
    renderSessions();
  }

  if (event.target.closest("#profileButton")) {
    profileModal.showModal();
  }
});

startCallButton.addEventListener("click", startCallTimer);

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  const messages = getMessages(activeSession.id);
  messages.push({
    sender: "Aksel",
    text,
    time: "Now",
  });
  saveMessages(activeSession.id, messages);
  chatInput.value = "";
  renderRoom();
});

renderMatches();
renderBooking();
renderSessions();
renderRoom();
updateCredits();
