// Default starting data
const DEFAULT_DB = {
  players: [
    { id: "P1", tag: "Jack", email: "jack@mail.com", role: "Duelist", rank: "Diamond", teamId: "T1" },
    { id: "P2", tag: "Jame", email: "jame@mail.com", role: "Support", rank: "Gold", teamId: "T1" },
    { id: "P3", tag: "Jordan", email: "jordan@mail.com", role: "Tank", rank: "Diamond", teamId: "T2" },
    { id: "P4", tag: "Micheal", email: "micheal@mail.com", role: "Duelist", rank: "Silver", teamId: "" }
  ],
  teams: [
    { id: "T1", name: "Crimson Valkyries", members: ["P1", "P2"], wins: 1, losses: 0, points: 3 },
    { id: "T2", name: "Cyber Ronin", members: ["P3"], wins: 0, losses: 1, points: 0 }
  ],
  matches: [
    { id: "M1", round: "Quarterfinal", teamA: "T1", teamB: "T2", scoreA: 2, scoreB: 1, date: "2026-12-05T18:00", status: "Completed" },
    { id: "M2", round: "Semifinal", teamA: "T1", teamB: "T2", scoreA: 0, scoreB: 0, date: "2026-12-12T20:00", status: "Scheduled" }
  ]
};

function getDB() {
  const saved = localStorage.getItem("tournamentDB");
  if (!saved) {
    localStorage.setItem("tournamentDB", JSON.stringify(DEFAULT_DB));
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  return JSON.parse(saved);
}

function saveDB(db) {
  localStorage.setItem("tournamentDB", JSON.stringify(db));
}

function teamName(db, id) {
  const t = db.teams.find(team => team.id === id);
  return t ? t.name : "TBD";
}

document.addEventListener("DOMContentLoaded", () => {
  const db = getDB();

  // 1. HOME
  if (document.getElementById("stat-players")) {
    document.getElementById("stat-players").textContent = db.players.length;
    document.getElementById("stat-teams").textContent = db.teams.length;
    document.getElementById("stat-scheduled").textContent = db.matches.filter(m => m.status === "Scheduled").length;
    document.getElementById("stat-completed").textContent = db.matches.filter(m => m.status === "Completed").length;

    const upcoming = db.matches.filter(m => m.status === "Scheduled");
    document.getElementById("home-upcoming-list").innerHTML = upcoming.length
      ? upcoming.map(m => `<p>${m.round}: ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)} (${m.date.replace("T", " ")})</p>`).join("")
      : "<p>No upcoming matches.</p>";
  }

  // 2. REGISTER
  const regForm = document.getElementById("register-form");
  if (regForm) {
    regForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const tag = document.getElementById("player-tag").value.trim();
      const email = document.getElementById("player-email").value.trim();
      const role = document.getElementById("player-role").value;
      const rank = document.getElementById("player-rank").value;
      const msg = document.getElementById("register-msg");

      if (!tag || !email.includes("@") || !role || !rank) {
        msg.textContent = "Please fill in all fields correctly.";
        return;
      }
      if (db.players.some(p => p.tag.toLowerCase() === tag.toLowerCase())) {
        msg.textContent = "Gamer tag already exists.";
        return;
      }

      db.players.push({ id: "P" + Date.now(), tag, email, role, rank, teamId: "" });
      saveDB(db);
      regForm.reset();
      msg.textContent = `Player "${tag}" registered!`;
    });
  }

  // 3. PLAYERS
  const playersList = document.getElementById("players-list");
  if (playersList) {
    const search = document.getElementById("player-search");
    const filter = document.getElementById("role-filter");

    function renderPlayers() {
      const q = search.value.toLowerCase();
      const r = filter.value;
      const list = db.players.filter(p => p.tag.toLowerCase().includes(q) && (r === "ALL" || p.role === r));
      playersList.innerHTML = list.map(p => `
        <div class="box">
          <strong>${p.tag}</strong> (${p.role} - ${p.rank})<br>
          Team: ${p.teamId ? teamName(db, p.teamId) : "Free Agent"}<br>
          <button type="button" onclick="renamePlayer('${p.id}')">Rename</button>
        </div>
      `).join("") || "<p>No players found.</p>";
    }

    window.renamePlayer = function(id) {
      const player = db.players.find(p => p.id === id);
      if (!player) return;
      const newTag = prompt("Enter new gamer tag:", player.tag);
      if (!newTag || !newTag.trim()) return;
      const trimmed = newTag.trim();
      if (db.players.some(p => p.id !== id && p.tag.toLowerCase() === trimmed.toLowerCase())) {
        alert("Gamer tag already exists.");
        return;
      }
      player.tag = trimmed;
      saveDB(db);
      renderPlayers();
    };

    search.addEventListener("input", renderPlayers);
    filter.addEventListener("change", renderPlayers);
    renderPlayers();
  }

  // 4. TEAMS
  const teamsList = document.getElementById("teams-list");
  if (teamsList) {
    const pSel = document.getElementById("select-player");
    const tSel = document.getElementById("select-team");
    const msg = document.getElementById("team-msg");

    function renderTeams() {
      const free = db.players.filter(p => !p.teamId);
      pSel.innerHTML = free.map(p => `<option value="${p.id}">${p.tag}</option>`).join("") || `<option value="">No free agents</option>`;
      tSel.innerHTML = db.teams.map(t => `<option value="${t.id}">${t.name} (${t.members.length}/5)</option>`).join("");

      teamsList.innerHTML = db.teams.map(t => {
        const names = t.members.map(id => db.players.find(p => p.id === id)?.tag || "").join(", ") || "None";
        return `<p><strong>${t.name}</strong> (${t.members.length}/5): ${names}</p>`;
      }).join("");
    }

    document.getElementById("create-team-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("team-name").value.trim();
      if (!name) return;
      db.teams.push({ id: "T" + Date.now(), name, members: [], wins: 0, losses: 0, points: 0 });
      saveDB(db);
      e.target.reset();
      renderTeams();
      msg.textContent = `Team "${name}" created!`;
    });

    document.getElementById("assign-player-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const pId = pSel.value;
      const tId = tSel.value;
      if (!pId || !tId) return;
      const team = db.teams.find(t => t.id === tId);
      if (team.members.length >= 5) {
        msg.textContent = "Team is full (max 5).";
        return;
      }
      db.players.find(p => p.id === pId).teamId = tId;
      team.members.push(pId);
      saveDB(db);
      renderTeams();
      msg.textContent = "Player assigned!";
    });

    renderTeams();
  }

  // 5. SCHEDULE
  const scheduleList = document.getElementById("schedule-list");
  if (scheduleList) {
    const tA = document.getElementById("match-team-a");
    const tB = document.getElementById("match-team-b");
    const msg = document.getElementById("schedule-msg");

    const opts = db.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join("");
    tA.innerHTML = opts;
    tB.innerHTML = opts;

    function renderSchedule() {
      scheduleList.innerHTML = db.matches.map(m =>
        `<p>[${m.round}] ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)} - ${m.date.replace("T", " ")} (${m.status})</p>`
      ).join("") || "<p>No matches scheduled.</p>";
    }

    document.getElementById("schedule-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const round = document.getElementById("match-round").value;
      const teamA = tA.value;
      const teamB = tB.value;
      const date = document.getElementById("match-date").value;

      if (!teamA || !teamB || teamA === teamB || !date) {
        msg.textContent = "Select two different teams and a date.";
        return;
      }
      db.matches.push({ id: "M" + Date.now(), round, teamA, teamB, scoreA: 0, scoreB: 0, date, status: "Scheduled" });
      saveDB(db);
      renderSchedule();
      msg.textContent = "Match added!";
    });

    renderSchedule();
  }

  // 6. BRACKET
  if (document.getElementById("bracket-qf")) {
    const showRound = (elId, round) => {
      const list = db.matches.filter(m => m.round === round);
      document.getElementById(elId).innerHTML = list.map(m =>
        `<p>${teamName(db, m.teamA)} (${m.status === "Completed" ? m.scoreA : "-"}) vs (${m.status === "Completed" ? m.scoreB : "-"}) ${teamName(db, m.teamB)}</p>`
      ).join("") || "<p>No matches yet.</p>";
    };
    showRound("bracket-qf", "Quarterfinal");
    showRound("bracket-sf", "Semifinal");
    showRound("bracket-final", "Final");
  }

  // 7. SCORES
  const scoreForm = document.getElementById("score-form");
  if (scoreForm) {
    const sel = document.getElementById("select-match");
    const list = document.getElementById("completed-list");
    const msg = document.getElementById("score-msg");

    function renderScores() {
      const pending = db.matches.filter(m => m.status === "Scheduled");
      sel.innerHTML = pending.map(m => `<option value="${m.id}">${m.round}: ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)}</option>`).join("") || `<option value="">No scheduled matches</option>`;
      list.innerHTML = db.matches.filter(m => m.status === "Completed").map(m =>
        `<p>${m.round}: ${teamName(db, m.teamA)} ${m.scoreA} - ${m.scoreB} ${teamName(db, m.teamB)}</p>`
      ).join("") || "<p>No completed matches.</p>";
    }

    scoreForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const mId = sel.value;
      const sA = parseInt(document.getElementById("score-a").value, 10);
      const sB = parseInt(document.getElementById("score-b").value, 10);

      if (!mId || isNaN(sA) || isNaN(sB) || sA === sB) {
        msg.textContent = "Select a match and enter non-tied scores.";
        return;
      }

      const match = db.matches.find(m => m.id === mId);
      match.scoreA = sA;
      match.scoreB = sB;
      match.status = "Completed";

      const teamA = db.teams.find(t => t.id === match.teamA);
      const teamB = db.teams.find(t => t.id === match.teamB);
      if (sA > sB) { teamA.wins++; teamA.points += 3; teamB.losses++; }
      else { teamB.wins++; teamB.points += 3; teamA.losses++; }

      saveDB(db);
      renderScores();
      msg.textContent = "Score saved!";
    });

    renderScores();
  }

  // 8. LEADERBOARD
  const lb = document.getElementById("leaderboard-body");
  if (lb) {
    const sorted = [...db.teams].sort((a, b) => b.points - a.points || b.wins - a.wins);
    lb.innerHTML = sorted.map((t, i) =>
      `<tr><td>${i + 1}</td><td>${t.name}</td><td>${t.wins}</td><td>${t.losses}</td><td>${t.points}</td></tr>`
    ).join("");
  }

  // 9. CONTACT
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("contact-name").value.trim();
      const email = document.getElementById("contact-email").value.trim();
      const text = document.getElementById("contact-message").value.trim();
      const msg = document.getElementById("contact-msg");

      if (!name || !email.includes("@") || text.length < 5) {
        msg.textContent = "Please enter a valid name, email, and message.";
        return;
      }
      contactForm.reset();
      msg.textContent = "Message sent!";
    });
  }
});