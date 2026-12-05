const SEED_TEAMS = [
  ["Crimson Valkyries", ["Jack", "Jame", "s1mple", "Micheal", "BlazingFury"], 1, 0, 3],
  ["Cyber Ronin", ["Jordan", "ShadowTask", "NightRogue", "QuantumFury", "CrimsonFlare"], 0, 1, 0],
  ["Iron Wolves", ["Kael", "Vex", "Ryze", "Drift", "Cobalt"], 1, 0, 3],
  ["Phantom Squad", ["Ghost", "Viper", "Nova", "Pulse", "Echo"], 0, 1, 0],
  ["Solar Titans", ["Helios", "Blaze", "Orion", "Zenith", "Flare"], 0, 0, 0],
  ["Frost Raiders", ["Zero", "Glacier", "Frosty", "Arctic", "Shiver"], 0, 0, 0],
  ["Shadow Syndicate", ["Umbra", "Shade", "Dusk", "Onyx", "Wraith"], 0, 0, 0],
  ["Apex Guardians", ["Titan", "Shield", "Aegis", "Valor", "Crest"], 0, 0, 0]
];
const ROLES = ["Defender", "Entry", "Supporter", "Leader", "Lurker"];
const RANKS = ["Diamond", "Gold", "Diamond", "Silver", "Gold"];

function buildDefaultDB() {
  const players = [];
  const teams = [];
  let pNum = 1;

  SEED_TEAMS.forEach(([name, tags, wins, losses, points], idx) => {
    const tId = "T" + (idx + 1);
    const members = tags.map((tag, i) => {
      const pId = "P" + pNum++;
      players.push({ id: pId, tag, email: `${tag.toLowerCase()}@mail.com`, role: ROLES[i], rank: RANKS[i], teamId: tId });
      return pId;
    });
    teams.push({ id: tId, name, members, wins, losses, points });
  });

  players.push(
    { id: "P" + pNum++, tag: "RookieX", email: "rookiex@mail.com", role: "Supporter", rank: "Gold", teamId: "" },
    { id: "P" + pNum++, tag: "SkyWalker", email: "sky@mail.com", role: "Lurker", rank: "Diamond", teamId: "" }
  );

  return {
    version: 4,
    players,
    teams,
    matches: [
      { id: "M1", round: "Quarterfinal", teamA: "T1", teamB: "T2", scoreA: 13, scoreB: 9, date: "2026-12-05T18:00", status: "Completed" },
      { id: "M2", round: "Quarterfinal", teamA: "T3", teamB: "T4", scoreA: 13, scoreB: 10, date: "2026-12-05T20:00", status: "Completed" },
      { id: "M3", round: "Quarterfinal", teamA: "T5", teamB: "T6", scoreA: 0, scoreB: 0, date: "2026-12-12T18:00", status: "Scheduled" },
      { id: "M4", round: "Quarterfinal", teamA: "T7", teamB: "T8", scoreA: 0, scoreB: 0, date: "2026-12-12T20:00", status: "Scheduled" },
      { id: "M5", round: "Semifinal", teamA: "T1", teamB: "T3", scoreA: 0, scoreB: 0, date: "2026-12-19T19:00", status: "Scheduled" }
    ]
  };
}

const $ = id => document.getElementById(id);

function getDB() {
  const saved = JSON.parse(localStorage.getItem("tournamentDB") || "null");
  if (saved && saved.version === 4) return saved;
  const fresh = buildDefaultDB();
  saveDB(fresh);
  return fresh;
}

function saveDB(db) {
  localStorage.setItem("tournamentDB", JSON.stringify(db));
}

function teamName(db, id) {
  return db.teams.find(t => t.id === id)?.name || "TBD";
}

function formatDate(dt) {
  const [d, t] = dt.split("T");
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(d + "T00:00:00").getDay()] || "";
  return `${day ? day + ", " : ""}${d}${t ? " " + t : ""}`;
}

document.addEventListener("DOMContentLoaded", () => {
  const db = getDB();

  // 1. HOME
  if ($("stat-players")) {
    $("stat-players").textContent = db.players.length;
    $("stat-teams").textContent = db.teams.length;
    $("stat-scheduled").textContent = db.matches.filter(m => m.status === "Scheduled").length;
    $("stat-completed").textContent = db.matches.filter(m => m.status === "Completed").length;
    const up = db.matches.filter(m => m.status === "Scheduled");
    $("home-upcoming-list").innerHTML = up.length
      ? up.map(m => `<p>[${m.round}] ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)} (${formatDate(m.date)})</p>`).join("")
      : "<p>No upcoming matches.</p>";
  }

  // 2. REGISTER
  if ($("register-form")) {
    $("register-form").addEventListener("submit", e => {
      e.preventDefault();
      const tag = $("player-tag").value.trim();
      const email = $("player-email").value.trim();
      const role = $("player-role").value.trim();
      const rank = $("player-rank").value.trim();
      if (!tag || !email.includes("@") || !role || !rank) return ($("register-msg").textContent = "Fill in all fields.");
      if (db.players.some(p => p.tag.toLowerCase() === tag.toLowerCase())) return ($("register-msg").textContent = "Gamer tag exists.");
      db.players.push({ id: "P" + Date.now(), tag, email, role, rank, teamId: "" });
      saveDB(db);
      e.target.reset();
      $("register-msg").textContent = `Player "${tag}" registered!`;
    });
  }

// 3. PLAYERS
  if ($("players-list")) {
    const renderPlayers = () => {
      const q = $("player-search").value.trim().toLowerCase();
      const r = $("role-filter").value.trim().toLowerCase();
      const list = db.players.filter(p =>
        p.tag.toLowerCase().includes(q) &&
        (r === "all" || p.role.toLowerCase() === r)
      );
      $("players-list").innerHTML = list.map(p => `
        <div class="box">
          <strong>${p.tag}</strong> (${p.role} - ${p.rank})<br>
          Team: ${p.teamId ? teamName(db, p.teamId) : "Free Agent"}<br>
          <button type="button" onclick="renamePlayer('${p.id}')">Rename</button>
        </div>`).join("") || "<p>No players found.</p>";
    };
    window.renamePlayer = id => {
      const p = db.players.find(x => x.id === id);
      const next = prompt("Enter new gamer tag:", p?.tag || "")?.trim();
      if (!p || !next) return;
      if (db.players.some(x => x.id !== id && x.tag.toLowerCase() === next.toLowerCase())) return alert("Gamer tag already exists.");
      p.tag = next;
      saveDB(db);
      renderPlayers();
    };
    $("player-search").addEventListener("input", renderPlayers);
    $("role-filter").addEventListener("change", renderPlayers);
    renderPlayers();
  }

  // 4. TEAMS
  if ($("teams-list")) {
    const pSel = $("assign-player") || $("select-player");
    const tSel = $("assign-team") || $("select-team");
    const renderTeams = () => {
      const free = db.players.filter(p => !p.teamId);
      pSel.innerHTML = free.map(p => `<option value="${p.id}">${p.tag} (${p.role})</option>`).join("") || `<option value="">No free agents</option>`;
      tSel.innerHTML = db.teams.map(t => `<option value="${t.id}">${t.name} (${t.members.length}/5)</option>`).join("");
      $("teams-list").innerHTML = db.teams.map(t => {
        const names = t.members.map(id => db.players.find(p => p.id === id)?.tag).filter(Boolean).join(", ") || "None";
        return `<div class="box"><strong>${t.name}</strong> (${t.members.length}/5): ${names}</div>`;
      }).join("");
    };
    ($("team-form") || $("create-team-form"))?.addEventListener("submit", e => {
      e.preventDefault();
      const name = $("team-name").value.trim();
      if (!name || db.teams.some(t => t.name.toLowerCase() === name.toLowerCase())) return ($("team-msg").textContent = "Invalid or duplicate team name.");
      db.teams.push({ id: "T" + Date.now(), name, members: [], wins: 0, losses: 0, points: 0 });
      saveDB(db);
      e.target.reset();
      renderTeams();
      $("team-msg").textContent = `Team "${name}" created!`;
    });
    ($("assign-form") || $("assign-player-form"))?.addEventListener("submit", e => {
      e.preventDefault();
      const team = db.teams.find(t => t.id === tSel.value);
      const player = db.players.find(p => p.id === pSel.value);
      if (!team || !player) return;
      if (team.members.length >= 5) return ($("team-msg").textContent = "Team is full (max 5).");
      player.teamId = team.id;
      team.members.push(player.id);
      saveDB(db);
      renderTeams();
      $("team-msg").textContent = "Player assigned!";
    });
    renderTeams();
  }

  // 5. SCHEDULE (Interactive Calendar)
  if ($("schedule-list")) {
    const opts = db.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join("");
    $("match-team-a").innerHTML = opts;
    $("match-team-b").innerHTML = opts;
    if (db.teams.length > 1) $("match-team-b").selectedIndex = 1;

    if ($("cal-grid")) {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      $("cal-month").innerHTML = months.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      for (let y = 2025; y <= 2030; y++) $("cal-year").innerHTML += `<option value="${y}">${y}</option>`;
      $("cal-month").value = 11;
      $("cal-year").value = 2026;

      const renderCal = () => {
        const y = +$("cal-year").value, m = +$("cal-month").value;
        const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
        let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<strong>${d}</strong>`).join("") + "<span></span>".repeat(first);
        for (let d = 1; d <= days; d++) {
          const val = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          html += `<button type="button" class="calendar-day ${$("match-date").value === val ? "selected" : ""}" data-date="${val}">${d}</button>`;
        }
        $("cal-grid").innerHTML = html;
        $("cal-grid").querySelectorAll(".calendar-day").forEach(btn => btn.onclick = () => {
          $("match-date").value = btn.dataset.date;
          $("selected-date-text").textContent = formatDate(btn.dataset.date);
          renderCal();
        });
      };
      $("cal-month").onchange = renderCal;
      $("cal-year").onchange = renderCal;
      renderCal();
    }

    const renderSchedule = () => {
      $("schedule-list").innerHTML = db.matches.map(m => `
        <div class="box">
          <strong>[${m.round}]</strong> ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)} — ${formatDate(m.date)} (${m.status})
          ${m.status === "Scheduled" ? `<button type="button" onclick="cancelMatch('${m.id}')">Cancel</button>` : ""}
        </div>`).join("") || "<p>No matches scheduled.</p>";
    };
    window.cancelMatch = id => { db.matches = db.matches.filter(m => m.id !== id); saveDB(db); renderSchedule(); };

    $("schedule-form").addEventListener("submit", e => {
      e.preventDefault();
      const teamA = $("match-team-a").value, teamB = $("match-team-b").value;
      const d = $("match-date").value, t = $("match-time")?.value || "";
      if (!teamA || !teamB || teamA === teamB || !d || !t) return ($("schedule-msg").textContent = "Pick two different teams, a date, and a time.");
      const dt = `${d}T${t}`;
      if (db.matches.some(m => m.date === dt && [m.teamA, m.teamB].some(x => x === teamA || x === teamB))) {
        return ($("schedule-msg").textContent = "Team already has a match at this date and time.");
      }
      db.matches.push({ id: "M" + Date.now(), round: $("match-round").value, teamA, teamB, scoreA: 0, scoreB: 0, date: dt, status: "Scheduled" });
      saveDB(db);
      renderSchedule();
      $("schedule-msg").textContent = "Match added!";
    });
    renderSchedule();
  }

  // 6. BRACKET (HLTV Style)
  if ($("bracket-qf")) {
    const hltvTime = dt => {
      const [d, t = "18:00"] = dt.split("T");
      const dateObj = new Date(d + "T00:00:00");
      const mon = dateObj.toLocaleString("en-GB", { month: "short" });
      return `<strong>${t}</strong> ${dateObj.getDate()} ${mon}`;
    };

    const card = (m, fallbackTime, format) => {
      if (!m) {
        return `<div class="match-card">
          <div class="match-meta"><span>${fallbackTime}</span><span>${format}</span></div>
          <div class="team-row tbd"><span class="team-left"><span class="q-mark">?</span>TBD</span></div>
          <div class="team-row tbd"><span class="team-left"><span class="q-mark">?</span>TBD</span></div>
        </div>`;
      }
      const done = m.status === "Completed";
      const clsA = done ? (m.scoreA > m.scoreB ? "winner" : "loser") : "";
      const clsB = done ? (m.scoreB > m.scoreA ? "winner" : "loser") : "";
      return `<div class="match-card">
        <div class="match-meta"><span>${hltvTime(m.date)}</span><span>${format}</span></div>
        <div class="team-row ${clsA}"><span class="team-left"><span class="q-mark">&#9670;</span>${teamName(db, m.teamA)}</span><span class="team-score">${done ? m.scoreA : ""}</span></div>
        <div class="team-row ${clsB}"><span class="team-left"><span class="q-mark">&#9670;</span>${teamName(db, m.teamB)}</span><span class="team-score">${done ? m.scoreB : ""}</span></div>
      </div>`;
    };

    const byRound = r => db.matches.filter(m => m.round === r);
    $("bracket-qf").innerHTML = [0, 1, 2, 3].map(i => card(byRound("Quarterfinal")[i], "<strong>17:00</strong> TBD", "BO3")).join("");
    $("bracket-sf").innerHTML = [0, 1].map(i => card(byRound("Semifinal")[i], "<strong>17:00</strong> TBD", "BO3")).join("");
    $("bracket-final").innerHTML = card(byRound("Final")[0], "<strong>18:00</strong> TBD", "BO5");
  }

  // 7. SCORES
  if ($("score-form")) {
    const renderScores = () => {
      const pending = db.matches.filter(m => m.status === "Scheduled");
      $("select-match").innerHTML = pending.map(m => `<option value="${m.id}">${m.round}: ${teamName(db, m.teamA)} vs ${teamName(db, m.teamB)}</option>`).join("") || `<option value="">No scheduled matches</option>`;
      $("completed-list").innerHTML = db.matches.filter(m => m.status === "Completed").map(m =>
        `<div class="box">${m.round}: ${teamName(db, m.teamA)} <strong>${m.scoreA} - ${m.scoreB}</strong> ${teamName(db, m.teamB)}</div>`).join("") || "<p>No completed matches.</p>";
    };
    $("score-form").addEventListener("submit", e => {
      e.preventDefault();
      const rawA = $("score-a").value.trim(), rawB = $("score-b").value.trim();
      const sA = +rawA, sB = +rawB;
      if (!$("select-match").value || !/^\d+$/.test(rawA) || !/^\d+$/.test(rawB) || sA === sB) {
        return ($("score-msg").textContent = "Enter valid, non-tied whole number scores.");
      }
      const m = db.matches.find(x => x.id === $("select-match").value);
      m.scoreA = sA; m.scoreB = sB; m.status = "Completed";
      const tA = db.teams.find(t => t.id === m.teamA), tB = db.teams.find(t => t.id === m.teamB);
      if (sA > sB) { tA.wins++; tA.points += 3; tB.losses++; } else { tB.wins++; tB.points += 3; tA.losses++; }
      saveDB(db);
      e.target.reset();
      renderScores();
      $("score-msg").textContent = "Score saved!";
    });
    renderScores();
  }

  // 8. LEADERBOARD
  if ($("leaderboard-body")) {
    $("leaderboard-body").innerHTML = [...db.teams]
      .sort((a, b) => b.points - a.points || b.wins - a.wins)
      .map((t, i) => `<tr><td>${i + 1}</td><td>${t.name}</td><td>${t.wins}</td><td>${t.losses}</td><td>${t.points}</td></tr>`).join("");
  }

  // 9. CONTACT
  $("contact-form")?.addEventListener("submit", e => {
    e.preventDefault();
    if (!$("contact-name").value.trim() || !$("contact-email").value.includes("@") || $("contact-message").value.trim().length < 5) {
      return ($("contact-msg").textContent = "Enter a valid name, email, and message.");
    }
    e.target.reset();
    $("contact-msg").textContent = "Message sent!";
  });
});