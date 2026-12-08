/**
 * Hearth — Marketing & Documentation Site Scripts
 * Update the placeholder URLs below before deploying to production.
 */

const BOT_INVITE_URL =
  document.body.dataset.botInviteUrl ||
  "https://discord.com/oauth2/authorize?client_id=1577795551192289453&permissions=17845264&integration_type=0&scope=bot+applications.commands";

const SUPPORT_SERVER_URL =
  document.body.dataset.supportServerUrl ||
  "https://discord.gg/BM8cADzFXQ";

const CONTACT_EMAIL =
  document.body.dataset.contactEmail || "hello@hearthbot.example";

/* ==========================================================================
   1. Hydrate Placeholder Links
   ========================================================================== */

function hydrateLinks() {
  document.querySelectorAll('[data-link="invite"]').forEach((el) => {
    el.setAttribute("href", BOT_INVITE_URL);
  });

  document.querySelectorAll('[data-link="support"]').forEach((el) => {
    el.setAttribute("href", SUPPORT_SERVER_URL);
  });

  document.querySelectorAll('[data-link="email"]').forEach((el) => {
    el.setAttribute("href", `mailto:${CONTACT_EMAIL}`);
    el.textContent = CONTACT_EMAIL;
  });
}

/* ==========================================================================
   2. Mobile Navigation Drawer
   ========================================================================== */

function initMobileNav() {
  const toggle = document.getElementById("navToggle");
  const menu = document.getElementById("mobileMenu");
  if (!toggle || !menu) return;

  const setOpen = (isOpen) => {
    toggle.setAttribute("aria-expanded", String(isOpen));
    menu.hidden = !isOpen;
  };

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!expanded);
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });
}

/* ==========================================================================
   3. Live Hero Pomodoro Mockup Countdown & Todo Toggle
   ========================================================================== */

function initHeroMockup() {
  const channelName = document.getElementById("mockChannelName");
  const embed = document.getElementById("mockPomoEmbed");
  const phaseBadge = document.getElementById("mockPhaseBadge");
  const phaseDesc = document.getElementById("mockPhaseDesc");
  const cycleText = document.getElementById("mockCycleText");
  const workBtn = document.getElementById("mockWorkBtn");
  const breakBtn = document.getElementById("mockBreakBtn");

  if (!embed || !phaseBadge || !phaseDesc || !workBtn || !breakBtn) return;

  let currentPhase = "work";
  let remainingSeconds = 24 * 60 + 59; // Starts at 24:59
  let cycleCount = 1;

  const formatMMSS = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const renderTimer = () => {
    const label = currentPhase === "work" ? "Work Phase" : "Break Phase";
    phaseBadge.innerHTML = `${label} &bull; Ends in <strong id="mockCountdown">${formatMMSS(remainingSeconds)}</strong>`;
  };

  const setPhase = (phase) => {
    currentPhase = phase;
    const isWork = phase === "work";
    remainingSeconds = isWork ? 24 * 60 + 59 : 4 * 60 + 59;

    workBtn.classList.toggle("is-active", isWork);
    breakBtn.classList.toggle("is-active", !isWork);
    embed.classList.toggle("is-break", !isWork);

    if (channelName) {
      channelName.textContent = isWork
        ? "🔴 [Work] Organic Chemistry"
        : "🟢 [Break] Organic Chemistry";
    }

    phaseDesc.innerHTML = isWork
      ? 'Mute up and focus &mdash; break begins <span class="discord-ts">in 25 minutes</span>.'
      : 'Unmute, stretch, and check off tasks &mdash; work resumes <span class="discord-ts">in 5 minutes</span>.';

    if (cycleText) {
      cycleText.textContent = `Cycle ${cycleCount}`;
    }

    renderTimer();
  };

  workBtn.addEventListener("click", () => setPhase("work"));
  breakBtn.addEventListener("click", () => setPhase("break"));

  setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds -= 1;
    } else {
      if (currentPhase === "work") {
        cycleCount += 1;
        setPhase("break");
      } else {
        setPhase("work");
      }
      return;
    }
    renderTimer();
  }, 1000);

  // Interactive todo checklist preview
  document.querySelectorAll(".todo-check").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isPressed = btn.getAttribute("aria-pressed") === "true";
      const next = !isPressed;
      btn.setAttribute("aria-pressed", String(next));

      const box = btn.querySelector(".check-box");
      const text = btn.querySelector(".todo-text");
      if (box) {
        box.classList.toggle("checked", next);
        box.textContent = next ? "✓" : "";
      }
      if (text) {
        text.classList.toggle("is-done", next);
      }
    });
  });
}

/* ==========================================================================
   4. Interactive Slash Command Reference
   ========================================================================== */

const COMMAND_GROUPS = {
  focus: {
    description: "Ephemeral voice rooms that auto-clean after 30s empty.",
    adminRequired: false,
    commands: [
      {
        name: "/focus start",
        desc: "Creates a new temporary voice channel in your server's configured Focus category (one active room per user).",
        options: [
          { name: "topic", type: "String", required: false, hint: "Optional session topic" },
        ],
        example: "/focus start topic:Deep Work Sprint",
      },
      {
        name: "/focus status",
        desc: "View active focus voice channels in the server and see who is currently in a session.",
        options: [],
        example: "/focus status",
      },
      {
        name: "/focus end",
        desc: "Immediately ends your active focus room and cleans up the temporary voice channel.",
        options: [],
        example: "/focus end",
      },
    ],
  },
  pomo: {
    description: "Synchronized work/break Pomodoro voice rooms using live Discord relative timestamps.",
    adminRequired: false,
    commands: [
      {
        name: "/pomo start",
        desc: "Creates a temporary voice channel that automatically cycles between Work and Break phases.",
        options: [
          { name: "topic", type: "String", required: false, hint: "Session label" },
          { name: "work", type: "Integer", required: false, hint: "5–120m (default 25m)" },
          { name: "break", type: "Integer", required: false, hint: "1–60m (default 5m)" },
        ],
        example: "/pomo start topic:Finals Prep work:50 break:10",
      },
      {
        name: "/pomo status",
        desc: "View active Pomodoro voice channels, current phase, and remaining countdowns.",
        options: [],
        example: "/pomo status",
      },
      {
        name: "/pomo end",
        desc: "Ends your active Pomodoro session, clears all phase timers, and deletes the temporary room.",
        options: [],
        example: "/pomo end",
      },
    ],
  },
  todo: {
    description: "Personal task tracking inside Discord with private-friendly list and bulk cleanup.",
    adminRequired: false,
    commands: [
      {
        name: "/todo add",
        desc: "Add a new task to your personal todo list with an optional description.",
        options: [
          { name: "item", type: "String", required: true, hint: "Task title" },
          { name: "description", type: "String", required: false, hint: "Extra details" },
        ],
        example: "/todo add item:Read Chapter 5 description:Summarize key formulas",
      },
      {
        name: "/todo list",
        desc: "View your open and completed tasks, or inspect the todo list of someone in your room.",
        options: [
          { name: "user", type: "User", required: false, hint: "Roommate to view" },
        ],
        example: "/todo list",
      },
      {
        name: "/todo done",
        desc: "Check off a task from your todo list by its item number.",
        options: [
          { name: "number", type: "Integer", required: true, hint: "Min 1" },
        ],
        example: "/todo done number:2",
      },
      {
        name: "/todo delete",
        desc: "Delete tasks using one of three modes: single item by number, all checked items, or all tasks.",
        options: [
          { name: "number", type: "Integer", required: false, hint: "Mode: single" },
          { name: "checked", type: "Boolean", required: false, hint: "Mode: checked" },
          { name: "all", type: "Boolean", required: false, hint: "Mode: all" },
        ],
        example: "/todo delete checked:True",
      },
    ],
  },
  settings: {
    description: "Configure where Hearth creates temporary Focus and Pomodoro voice channels.",
    adminRequired: true,
    commands: [
      {
        name: "/settings category set",
        desc: "Set the target Discord category channel for Focus Rooms or Pomodoro Rooms.",
        options: [
          { name: "type", type: "Choice", required: true, hint: "Focus Rooms | Pomodoro Rooms" },
          { name: "category", type: "Category", required: true, hint: "GuildCategory channel" },
        ],
        example: "/settings category set type:Pomodoro Rooms category:#study-rooms",
      },
      {
        name: "/settings category clear",
        desc: "Remove a previously configured Focus or Pomodoro category from server settings.",
        options: [
          { name: "type", type: "Choice", required: true, hint: "Focus Rooms | Pomodoro Rooms" },
        ],
        example: "/settings category clear type:Focus Rooms",
      },
      {
        name: "/settings category view",
        desc: "View the currently configured Focus and Pomodoro category channels for this server.",
        options: [],
        example: "/settings category view",
      },
    ],
  },
};

function initCommandExplorer() {
  const tabs = document.querySelectorAll(".cmd-tab");
  const descEl = document.getElementById("cmdGroupDesc");
  const permBadge = document.getElementById("cmdPermBadge");
  const listEl = document.getElementById("cmdList");

  if (!tabs.length || !descEl || !permBadge || !listEl) return;

  const renderGroup = (groupKey) => {
    const group = COMMAND_GROUPS[groupKey];
    if (!group) return;

    descEl.textContent = group.description;
    permBadge.hidden = !group.adminRequired;

    listEl.innerHTML = group.commands
      .map((cmd) => {
        const [slashWord, ...rest] = cmd.name.split(" ");
        const optionsHtml = cmd.options.length
          ? `<div class="cmd-options">
              ${cmd.options
            .map(
              (opt) => `
                <span class="opt-pill">
                  <span>${opt.name}${opt.required ? '<span class="opt-req" title="Required">*</span>' : ""}</span>
                  <span class="opt-type">${opt.type}</span>
                  ${opt.hint ? `<span class="opt-hint">(${opt.hint})</span>` : ""}
                </span>`
            )
            .join("")}
            </div>`
          : `<div class="cmd-options"><span class="opt-pill"><span class="opt-type">No options</span></span></div>`;

        return `
          <article class="cmd-item">
            <div class="cmd-item-head">
              <div class="cmd-signature">
                <span class="slash">${slashWord}</span> ${rest.join(" ")}
              </div>
            </div>
            <p class="cmd-item-desc">${cmd.desc}</p>
            ${optionsHtml}
            <div class="cmd-example">Example: ${cmd.example}</div>
          </article>
        `;
      })
      .join("");
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      renderGroup(tab.dataset.group);
    });
  });

  renderGroup("focus");
}

/* ==========================================================================
   Boot
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  hydrateLinks();
  initMobileNav();
  initHeroMockup();
  initCommandExplorer();
});

