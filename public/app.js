"use strict";
const role = document.body.className;
const $ = (id) => document.getElementById(id);
const words = {
  check: ["Проверить обновления", "Check for updates"],
  checking: ["Проверяем GitHub…", "Checking GitHub…"],
  available: [
    "Доступна версия {v}. После загрузки BUZZ перезапустится. Игра завершится, игрокам нужно будет войти заново.",
    "Version {v} is available. BUZZ will restart after downloading. The game will end and players will need to rejoin.",
  ],
  latest: ["У вас актуальная версия.", "You’re up to date."],
  checkFailed: [
    "Не удалось проверить релиз GitHub. Проверьте интернет и повторите попытку.",
    "Could not check the GitHub release. Check your connection and retry.",
  ],
  install: ["Обновить и перезапустить", "Update and restart"],
  installFailed: [
    "Не удалось установить обновление. Проверьте интернет и доступ к папке BUZZ.",
    "Could not install. Check your connection and folder permissions.",
  ],
  portableOnly: [
    "Для обновления запустите переносимый EXE.",
    "Launch the portable EXE to update.",
  ],
  downloading: ["Загрузка", "Downloading"],
  restarting: ["Перезапуск…", "Restarting…"],
  updateFailed: ["Не удалось обновить BUZZ.", "Could not update BUZZ."],
  overlay: ["Оверлей", "Overlay"],
  round: ["Раунд", "Round"],
  settings: ["Настройки", "Settings"],
  next: ["Новый раунд", "Next round"],
  time: ["Время", "Timing"],
  order: ["Порядок нажатий", "Buzz order"],
  wait: ["Ждём нажатий", "Waiting for buzzes"],
  hint: ["Здесь появятся результаты раунда", "Round results will appear here"],
  invite: ["Вход в игру", "Join game"],
  scan: [
    "Сканируйте QR-код в той же сети Wi-Fi",
    "Scan the QR code on the same Wi-Fi network",
  ],
  players: ["Игроки", "Players"],
  none: ["Пока никто не подключился", "No players yet"],
  keyHint: [
    "Выберите поле и нажмите сочетание клавиш для нового раунда. Оно работает и в других окнах.",
    "Select the field and press a shortcut for the next round. It works even outside BUZZ.",
  ],
  remove: ["Убрать", "Remove"],
  cancel: ["Отмена", "Cancel"],
  removeTitle: ["Убрать игрока?", "Remove player?"],
  removeHelp: [
    "На телефоне откроется вход с чистым профилем. Уже принятые нажатия останутся до конца раунда.",
    "The player can rejoin with a new profile. Recorded buzzes will stay until the end of the round.",
  ],
  profileReset: [
    "Ведущий сбросил ваш профиль. Выберите ник, эмодзи и звук заново.",
    "The host reset your profile. Choose a nickname, emoji and sound to rejoin.",
  ],
  diagnostics: ["Диагностика входа", "Join diagnostics"],
  pageRequests: ["Запросы страницы", "Page requests"],
  gameConnections: ["Подключения к игре", "Game connections"],
  playerJoins: ["Входы и возвраты игроков", "Joins and resumes"],
  diagnosticHelp: [
    "Счётчики с момента запуска, включая повторы. Попросите одного игрока открыть ссылку заново. Если первое число не выросло, запрос страницы не дошёл до BUZZ. Если выросло только первое, браузер не установил игровое соединение.",
    "Counts since startup include retries. Ask one player to reopen the link. If the first count stays the same, BUZZ received no page request. If only the first count rises, the browser did not complete the game connection.",
  ],
  help: [
    "Телефоны не подключаются? Проверьте общую сеть Wi-Fi, VPN и доступ BUZZ к частным сетям в брандмауэре Windows.",
    "Can't connect? Check Wi-Fi, VPN and private network permissions in Windows Firewall.",
  ],
  save: ["Сохранить", "Save"],
  failed: [
    "Не удалось сохранить. Попробуйте другую клавишу.",
    "Unable to save. Try another shortcut.",
  ],
  saved: ["Сохранено", "Saved"],
  copied: ["Скопировано", "Copied"],
  join: ["Вход в игру", "Join game"],
  name: ["Ник", "Nickname"],
  avatar: ["Эмодзи", "Emoji"],
  sound: ["Звук первого места", "First-place sound"],
  noPreview: ["Не удалось • Повторить", "Try again"],
  loading: ["Загрузка…", "Loading…"],
  playing: ["Играет", "Playing"],
  listen: ["Прослушать", "Preview"],
  ding: ["Динь", "Ding"],
  bubbles: ["Бульк", "Bubbles"],
  sparkle: ["Искры", "Sparkle"],
  duck: ["Уточка", "Squeak"],
  spring: ["Пружина", "Boing"],
  cat: ["Мяу", "Meow"],
  xylophone: ["Ксилофон", "Mallets"],
  cork: ["Пробка", "Cork"],
  typebell: ["Дзынь", "Bell"],
  honk: ["Би-бип", "Beep!"],
  whistle: ["Свист", "Whistle"],
  tada: ["Та-дам", "Ta-da"],
  classic: ["Классика", "Classic"],
  orchestra: ["Мульт-оркестр", "Cartoon Orchestra"],
  "orch-boom": ["Бум!", "Boom!"],
  "orch-trombone": ["Уа-уа", "Wah-wah"],
  "orch-rimshot": ["Ба-дум", "Ba-dum"],
  "orch-bonk": ["Бонк!", "Bonk!"],
  "orch-tiptoe": ["Крадусь", "Tiptoe"],
  "orch-meep": ["Мип-мип", "Meep!"],
  "orch-piano": ["Рояль", "Piano"],
  "orch-cash": ["Кэш!", "Cash!"],
  "orch-ohyeah": ["Оу, да!", "Oh yeah!"],
  "orch-villain": ["Ха-ха!", "Ha-ha!"],
  "orch-scratch": ["Скретч", "Scratch"],
  "orch-klaxon": ["Гудок", "Honk!"],
  "orch-pie": ["Торт", "Pie!"],
  "orch-curtain": ["Финал", "Finale"],
  "orch-drama": ["Драма", "Drama"],
  enter: ["Войти в игру", "Join game"],
  expand: ["На весь экран", "Full screen"],
  collapse: ["Свернуть", "Minimize"],
  tapAnywhere: ["Нажмите в любом месте", "Tap anywhere"],
  ready: ["Знаете ответ? Нажмите кнопку", "Know the answer? Tap the button"],
  pending: ["Отправляем…", "Sending…"],
  accepted: ["Принято", "Accepted"],
  place: [" · Место ", " · Place "],
  online: ["В сети", "Online"],
  offline: ["Нет связи", "Offline"],
  connecting: ["Подключение…", "Connecting…"],
  ms: ["мс", "ms"],
};
const tracks = new Map();
let activeCue;
function track(id) {
  if (!tracks.has(id)) tracks.set(id, new Audio("/sounds/" + id + ".wav"));
  return tracks.get(id);
}
function playCue(id) {
  activeCue?.pause();
  const cue = (activeCue = track(id));
  if (cue.readyState) cue.currentTime = 0;
  cue.play().catch(console.warn);
}

let attempt = 0;
function previewLabel(status = "listen") {
  const id =
    state?.sound || document.querySelector("#sounds input:checked")?.value;
  if (!id) return;
  const btn = state?.name ? $("replay") : $("listenHint");
  btn.textContent =
    (status === "listen" ? "▶ " : "") +
    t(status) +
    (status === "noPreview" ? "" : " · " + t(id));
  btn.classList.toggle("playing", status === "playing");
}
function previewSound() {
  const id =
    state?.sound || document.querySelector("#sounds input:checked")?.value;
  if (!id) return;
  const cue = (activeCue = $("previewAudio"));
  const request = ++attempt;
  const failed = () => {
    if (request === attempt) previewLabel("noPreview");
  };
  previewLabel("loading");
  cue.onplaying = () => previewLabel("playing");
  cue.onended = () => previewLabel();
  cue.onerror = failed;
  // Keep playback on one media element and inside the original tap on iOS.
  try {
    cue.pause();
    const src = "/sounds/" + id + ".wav";
    if (cue.getAttribute("src") === src && !cue.error && cue.readyState > 0) {
      cue.currentTime = 0;
    } else {
      cue.src = src;
      cue.load();
    }
    cue.play()?.catch(failed);
  } catch {
    failed();
  }
}
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
function resetProfile() {
  attempt++;
  activeCue?.pause();
  // A different tab may already have joined with a new profile.
  const current = read("buzzToken");
  if (!current || current === token) {
    for (const key of [
      "buzzToken",
      "buzzPlayerName",
      "buzz-emoji",
      "buzz-sound",
    ]) {
      try {
        localStorage.removeItem(key);
      } catch {}
    }
  }
  token = null;
  $("nameInput").value = "";
  $("emojis").replaceChildren();
  $("sounds").replaceChildren();
  $("profileReset").hidden = false;
}
let en = read("buzzLanguage") === "en";
const t = (k) => words[k][Number(en)];
let socket,
  retry,
  watchdog,
  state,
  connected = false,
  pending = false;
let token = role === "player" ? read("buzzToken") : null;
function language() {
  document.documentElement.lang = en ? "en" : "ru";
  document
    .querySelectorAll("[data-t]")
    .forEach((el) => (el.textContent = t(el.dataset.t)));
  if ($("language")) $("language").textContent = en ? "RU" : "EN";
  render();
}
if ($("language"))
  $("language").onclick = () => {
    en = !en;
    store("buzzLanguage", en ? "en" : "ru");
    language();
  };
function send(message) {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  socket.send(JSON.stringify(message));
  return true;
}
function disconnect() {
  clearTimeout(watchdog);
  clearTimeout(retry);
  const previous = socket;
  socket = null;
  previous?.close();
  connected = false;
  pending = false;
  render();
  retry = setTimeout(connect, 900);
}
function deadline(ms) {
  clearTimeout(watchdog);
  watchdog = setTimeout(disconnect, ms);
}
function connect() {
  clearTimeout(retry);
  const ws = (socket = new WebSocket("ws://" + location.host + "/ws"));
  deadline(6000);
  ws.onopen = () => {
    if (ws === socket)
      send({ type: "hello", role, token, incremental: role === "host" });
  };
  ws.onmessage = (e) => {
    if (ws !== socket) return;
    const msg = JSON.parse(e.data);
    if (!pending || msg.type === "state") deadline(16000);
    if (msg.type === "joined") {
      token = msg.token;
      store("buzzToken", token);
    }
    if (msg.type === "standings" && role === "host") {
      // A reconnect always starts with a fresh snapshot.
      if (state?.round !== msg.round || state.buzzes.length !== msg.from) {
        disconnect();
        return;
      }
      for (const buzz of msg.buzzes) state.buzzes.push(buzz);
      renderQueue(msg.from);
      return;
    }
    if (msg.type === "state") {
      state = msg;
      connected = true;
      pending = false;
      if (role === "player" && state.removed) resetProfile();
      if (role === "player" && !state.name && token) {
        token = null;
        store("buzzToken", "");
      }
      render();
    }
  };
  ws.onclose = ws.onerror = () => {
    if (socket === ws) disconnect();
  };
}
function check() {
  if (document.hidden) {
    if (connected && !pending) clearTimeout(watchdog);
    return;
  }
  if (socket?.readyState === WebSocket.CONNECTING) return;
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    connect();
    return;
  }
  send({ type: "ping" });
  deadline(4000);
}
setInterval(() => {
  if (connected && !document.hidden) send({ type: "ping" });
}, 6000);
document.addEventListener("visibilitychange", check);
window.addEventListener("online", check);
window.addEventListener("pageshow", check);

function element(tag, text, cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function soundPack(id) {
  return id.startsWith("orch-") ? "orchestra" : "classic";
}
function showPack(pack) {
  const packs = $("soundPacks");
  packs.hidden = false;
  for (const button of packs.children)
    button.setAttribute("aria-pressed", String(button.dataset.pack === pack));
  // Browsing another pack never changes the selected radio or starts audio.
  for (const label of $("sounds").children)
    label.hidden = soundPack(label.firstElementChild.value) !== pack;
}
function profileChoices({ emojis, sounds }) {
  if ($("emojis").childElementCount) return;
  for (const [field, values] of [
    ["emoji", emojis],
    ["sound", sounds],
  ]) {
    const group = $(field + "s");
    const saved = state.removed ? null : read("buzz-" + field);
    const selected = values.includes(saved) ? saved : values[0];
    for (const value of values) {
      const label = element("label", "");
      const radio = element("input", "");
      radio.type = "radio";
      radio.name = field;
      radio.value = value;
      radio.checked = value === selected;
      const text = element("span", value);
      if (field === "sound") {
        text.dataset.t = value;
        text.textContent = t(value);
        radio.onclick = previewSound;
      }
      label.append(radio, text);
      group.append(label);
    }
    if (field === "sound") {
      for (const button of $("soundPacks").children)
        button.onclick = () => showPack(button.dataset.pack);
      showPack(soundPack(selected));
    }
  }
}
function renderQueue(from = 0) {
  const host = role === "host";
  const list = $("buzzList");
  if (!from) list.replaceChildren();
  for (let i = from; i < state.buzzes.length; i++) {
    const buzz = state.buzzes[i];
    const li = element("li", "");
    li.append(
      element("b", i + 1),
      element("strong", buzz.emoji + " " + buzz.playerName),
    );
    if (!host || $("showTiming").checked) {
      const clock = new Date(buzz.at).toISOString();
      if (host || !i) {
        const time = element(
          "time",
          clock.slice(11, 23) + (host ? " UTC" : ""),
        );
        time.title = clock;
        li.append(time);
      }
      if (i) li.append(element("small", "+" + buzz.delta + " " + t("ms")));
    }
    list.append(li);
  }
  if (host) {
    $("buzzCount").textContent = state.buzzes.length;
    $("empty").hidden = !!state.buzzes.length;
  }
}
let expanded = false;
function setExpanded(next) {
  expanded = next;
  document.documentElement.classList.toggle("expanded", next);
  $("screenToggle").setAttribute("aria-pressed", String(next));
  // The full-size layout also works when the browser refuses native fullscreen.
  if (next) {
    if (
      document.fullscreenEnabled &&
      document.documentElement.requestFullscreen
    ) {
      document.documentElement
        .requestFullscreen({ navigationUI: "hide" })
        .catch(() => {});
    }
  } else if (document.fullscreenElement === document.documentElement) {
    document.exitFullscreen().catch(() => {});
  }
}
function render() {
  if ($("connection")) {
    $("connection").textContent = t(connected ? "online" : "connecting");
    $("connection").classList.toggle("on", connected);
  }
  if ($("round")) $("round").textContent = state?.round || 1;
  if (role === "player") {
    if (state?.choices) profileChoices(state.choices);
    const joined = !!state?.name;
    if (!joined && expanded) setExpanded(false);
    document.body.classList.toggle("inGame", joined);
    $("screenLabel").textContent = t(expanded ? "collapse" : "expand");
    if (joined) $("profileReset").hidden = true;
    if ($("previewAudio").paused) previewLabel();
    $("joinView").hidden = joined;
    $("buzzView").hidden = !joined;
    $("enter").disabled = !connected || pending || !$("nameInput").value.trim();
    $("playerName").textContent = joined ? state.emoji + " " + state.name : "";
    $("buzzButton").disabled =
      !connected || pending || !!state?.rank || !joined;
    $("buzzButton").classList.toggle("sending", joined && pending);
    $("buzzButton").classList.toggle("done", !!state?.rank);
    $("buzzView").classList.toggle("disconnected", !connected);
    $("place").textContent = state?.rank ? (en ? "#" : "№ ") + state.rank : "";
    const status = $("buzzStatus");
    if (connected && state?.rank) {
      status.replaceChildren(
        t("accepted"),
        element("span", t("place") + state.rank, "statusPlace"),
      );
    } else {
      status.textContent = t(
        !connected
          ? "connecting"
          : pending
            ? "pending"
            : expanded
              ? "tapAnywhere"
              : "ready",
      );
    }
    return;
  }
  if (role === "host") $("resetButton").disabled = !connected || pending;
  if (!state) return;
  const host = role === "host";
  const list = $("buzzList");
  if (!host && !connected) {
    list.replaceChildren();
    return;
  }
  renderQueue();
  if (!host) return;
  $("playerCount").textContent =
    state.players.filter((p) => p.connected).length +
    " / " +
    state.players.length;
  $("noPlayers").hidden = !!state.players.length;
  const dialog = $("removeDialog");
  if (
    dialog.open &&
    !state.players.some((p) => p.id === dialog.dataset.playerId)
  )
    dialog.close();
  $("removeConfirm").disabled = !connected;
  $("playerList").replaceChildren(
    ...state.players.map((p) => {
      const li = element("li", "");
      const remove = element("button", t("remove"), "removePlayer");
      remove.disabled = !connected;
      remove.setAttribute(
        "aria-label",
        t("remove") + " " + p.emoji + " " + p.name,
      );
      remove.onclick = () => {
        dialog.dataset.playerId = p.id;
        $("removeIdentity").textContent =
          p.emoji + " " + p.name + " · " + t(p.sound);
        dialog.showModal();
      };
      li.append(
        element("strong", p.emoji + " " + p.name),
        element(
          "small",
          t(p.connected ? "online" : "offline"),
          p.connected ? "on" : "",
        ),
        remove,
      );
      return li;
    }),
  );
}
function action(msg) {
  if (!connected || pending) return;
  if (!send({ ...msg, round: state.round })) {
    disconnect();
    return;
  }
  pending = true;
  deadline(3500);
  render();
}
if (role === "player") {
  $("listenHint").onclick = $("replay").onclick = previewSound;
  $("nameInput").value = read("buzzPlayerName") || "";
  $("nameInput").oninput = render;
  $("joinForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("nameInput").value.trim();
    if (!name) return;
    store("buzzPlayerName", name);
    $("nameInput").blur();
    const { emoji, sound } = Object.fromEntries(new FormData(e.currentTarget));
    store("buzz-emoji", emoji);
    store("buzz-sound", sound);
    attempt++;
    activeCue?.pause();
    action({ type: "join", name, emoji, sound });
  };
  $("screenToggle").onclick = () => {
    setExpanded(!expanded);
    render();
  };
  function restoreButton() {
    if (!expanded) return;
    setExpanded(false);
    render();
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) restoreButton();
    else if (
      !expanded &&
      document.fullscreenElement === document.documentElement
    )
      document.exitFullscreen().catch(() => {});
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") restoreButton();
  });
  const buzz = $("buzzButton");
  buzz.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0 && !buzz.disabled)
      action({ type: "buzz" });
  };
  buzz.onclick = (e) => {
    if (e.detail && window.PointerEvent) return;
    if (!state?.rank) action({ type: "buzz" });
  };
}
if (role === "host") {
  const dialog = $("removeDialog");
  $("removeCancel").onclick = () => dialog.close();
  $("removeConfirm").onclick = () => {
    if (!connected) return;
    if (!send({ type: "removePlayer", playerId: dialog.dataset.playerId })) {
      disconnect();
      return;
    }
    dialog.close();
  };
  window.buzzDesktop?.onWinner(playCue);
  $("showTiming").checked = read("buzzShowTiming") !== "false";
  $("showTiming").onchange = (e) => {
    store("buzzShowTiming", e.target.checked);
    render();
  };
  $("resetButton").onclick = () => action({ type: "reset" });
  if (window.buzzDesktop) {
    setupUpdates(window.buzzDesktop);
    window.buzzDesktop.onOverlay((open) =>
      $("overlayToggle").setAttribute("aria-pressed", String(open)),
    );
    $("overlayToggle").onclick = () => window.buzzDesktop.toggle();
  } else {
    let overlay;
    $("overlayToggle").onclick = () => {
      if (overlay && !overlay.closed) {
        overlay.close();
        return;
      }
      overlay = window.open(
        "/overlay",
        "BUZZOverlay",
        "popup,width=420,height=240",
      );
      if (!overlay) return;
      $("overlayToggle").setAttribute("aria-pressed", "true");
      const timer = setInterval(() => {
        if (!overlay.closed) return;
        clearInterval(timer);
        $("overlayToggle").setAttribute("aria-pressed", "false");
      }, 500);
    };
  }
  const stats = $("entryStats");
  let statsTimer;
  async function refreshStats() {
    clearTimeout(statsTimer);
    if (!stats.open || !$("prefs").open) return;
    let counts;
    try {
      const response = await fetch("/api/entry-stats");
      if (response.ok) counts = await response.json();
    } catch {}
    for (const key of ["requests", "connections", "joins"])
      $(key).textContent = counts?.[key] ?? "—";
    if (stats.open && $("prefs").open)
      statsTimer = setTimeout(refreshStats, 1500);
  }
  stats.ontoggle = refreshStats;
  $("prefs").onclose = () => {
    stats.open = false;
    clearTimeout(statsTimer);
  };
  $("settings").onclick = () => $("prefs").showModal();
  $("expand").onclick = () => $("zoom").showModal();
  document
    .querySelectorAll(".close")
    .forEach((el) => (el.onclick = () => el.closest("dialog").close()));
  async function info() {
    try {
      const data = await (await fetch("/api/info")).json();
      if (window.buzzDesktop) data.sounds.forEach(track);
      $("address").textContent = data.playerUrl;
      $("playerUrl").textContent = data.playerUrl.replace("http://", "");
      $("big").src = $("qrCode").src = data.qrDataUrl;
      $("shortcut").textContent = $("key").value = data.resetHotkey;
      if (!data.resetHotkey) $("shortcut").textContent = "!";
      let timer;
      $("copy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(data.playerUrl);
          $("playerUrl").textContent = t("copied");
          clearTimeout(timer);
          timer = setTimeout(
            () =>
              ($("playerUrl").textContent = data.playerUrl.replace(
                "http://",
                "",
              )),
            1500,
          );
        } catch {
          $("zoom").showModal();
        }
      };
    } catch {
      setTimeout(info, 2000);
    }
  }
  info();
  $("key").onkeydown = (e) => {
    if (e.key === "Tab" || e.key === "Escape") return;
    e.preventDefault();
    const key = eventToAccelerator(e);
    if (key) {
      $("key").value = key;
      $("notice").textContent = "";
    }
  };
  $("save").onclick = async () => {
    try {
      const response = await fetch("/api/settings/hotkey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetHotkey: $("key").value }),
      });
      if (!response.ok) throw Error();
      $("shortcut").textContent = (await response.json()).resetHotkey;
      $("notice").textContent = t("saved");
    } catch {
      $("notice").textContent = t("failed");
    }
  };
}
language();
connect();
function eventToAccelerator(event) {
  const key = normalizeAcceleratorKey(event);
  if (!key) {
    return "";
  }

  const parts = [];
  if (event.ctrlKey || event.metaKey) {
    parts.push("CommandOrControl");
  }
  if (event.altKey) {
    parts.push("Alt");
  }
  if (event.shiftKey) {
    parts.push("Shift");
  }
  parts.push(key);
  return parts.join("+");
}

function normalizeAcceleratorKey(event) {
  const code = event.code || "";
  const key = event.key || "";

  if (["Control", "Shift", "Alt", "Meta"].includes(key)) {
    return "";
  }

  if (/^F\d{1,2}$/.test(key)) {
    return key;
  }

  if (code.startsWith("Key")) {
    return code.slice(3).toUpperCase();
  }

  if (code.startsWith("Digit")) {
    return code.slice(5);
  }

  if (code.startsWith("Numpad")) {
    return `num${code.slice(6)}`;
  }

  const namedKeys = {
    " ": "Space",
    ArrowUp: "Up",
    ArrowDown: "Down",
    ArrowLeft: "Left",
    ArrowRight: "Right",
    Escape: "Escape",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    Delete: "Delete",
    Insert: "Insert",
    Home: "Home",
    End: "End",
    PageUp: "PageUp",
    PageDown: "PageDown",
  };

  if (namedKeys[key]) {
    return namedKeys[key];
  }

  return key.length === 1 ? key.toUpperCase() : "";
}

function setupUpdates(api) {
  const check = $("checkUpdate"),
    install = $("installUpdate"),
    progress = $("progress");
  let status = "",
    version = "";
  function display() {
    $("updateStatus").textContent =
      status === "downloading"
        ? t(status) + " " + progress.value + "%"
        : status
          ? t(status).replace("{v}", version)
          : "";
  }
  api.version().then((data) => {
    $("version").textContent = "v" + data.current;
    $("updates").hidden = false;
  });
  api.onProgress((percent) => {
    progress.value = percent;
    display();
  });
  $("language").addEventListener("click", display);
  async function run(installing) {
    status = installing ? "downloading" : "checking";
    progress.value = 0;
    progress.hidden = !installing;
    check.disabled = true;
    install.hidden = true;
    display();
    try {
      const result = await (installing ? api.install() : api.check());
      status = result.status === "failed" ? "updateFailed" : result.status;
      version = result.version || "";
    } catch {
      status = "updateFailed";
    }
    progress.hidden = true;
    check.disabled = status === "restarting";
    install.hidden = status !== "available";
    display();
  }
  check.onclick = () => run(false);
  install.onclick = () => run(true);
}
