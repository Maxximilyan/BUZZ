"use strict";
const role = document.body.className;
const $ = (id) => document.getElementById(id);
const words = {
  changeTeam: ["Сменить команду", "Switch team"],
  siRound: ["Старт", "Start"],
  siGuide: [
    "На этом ПК включите в СИмуляторе «Кнопки → Веб-доступ» и показ рамки. Подключите BUZZ до первого вопроса.",
    "Enable Web access and the question border in SImulator on this PC before the first question.",
  ],
  siTeamsLabel: [
    "Названия команд · по одному в строке",
    "Team names · one per line",
  ],
  siNamingHelp: [
    "Оставьте пустым, чтобы взять имена из СИмулятора. Если все места пустые, BUZZ создаст две команды. Свои названия заменят имена на свободных местах.",
    "Leave blank to use existing names, or two teams if all seats are unnamed. Custom names replace names on free seats.",
  ],
  siPort: ["Порт веб-доступа", "Web access port"],
  siConnect: ["Подключить", "Connect"],
  siOff: ["Вернуться в обычный режим", "Return to standalone mode"],
  siConnecting: ["Подключение…", "Connecting…"],
  siWaiting: [
    "Подключено · Ждём рамку СИмулятора",
    "Connected · Waiting for the SImulator frame",
  ],
  siOpen: ["Можно нажимать", "Buzz now"],
  siPending: ["Ждём подтверждения", "Awaiting confirmation"],
  siConfirmed: ["Отвечает", "Answering"],
  siUnconfirmed: ["Нет подтверждения", "No confirmation"],
  siLost: ["Связь с СИмулятором потеряна", "SImulator disconnected"],
  siFailed: ["Проверьте веб-доступ и порт", "Check Web access and port"],
  siSeats: [
    "Сначала добавьте игровые места в СИмуляторе.",
    "Add player seats in SImulator first.",
  ],
  siBusy: [
    "Есть занятые места. Отключите другие веб-кнопки и повторите подключение.",
    "Disconnect other web buttons before connecting BUZZ.",
  ],
  siNames: ["Укажите разные названия команд.", "Enter unique team names."],
  siCapacity: [
    "Не хватает мест. Добавьте игроков в СИмуляторе или сократите список.",
    "Add player seats in SImulator or shorten the team list.",
  ],
  siRejected: [
    "СИмулятор отклонил регистрацию. Проверьте места и названия.",
    "SImulator rejected registration. Check the seats and team names.",
  ],
  siOrder: ["Порядок команд", "Team order"],
  choose: ["Ваша команда", "Your team"],
  yourTurn: ["Ваша команда отвечает!", "Your team answers!"],
  teamRank: ["Место команды", "Team rank"],
  queued: ["Занять место в очереди", "Join the queue"],
  siActive: ["СИмулятор", "SImulator"],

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
  typebell: ["Дзынь", "Typebell"],
  honk: ["Би-бип", "Beep beep"],
  whistle: ["Свист", "Whistle"],
  tada: ["Та-дам", "Ta-da"],
  enter: ["Войти в игру", "Join game"],
  ready: ["Знаете ответ? Нажмите кнопку", "Know the answer? Tap the button"],
  pending: ["Отправляем…", "Sending…"],
  accepted: ["Принято · Место ", "Accepted · Place "],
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
    cue.src = "/sounds/" + id + ".wav";
    cue.load();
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
    if (ws === socket) send({ type: "hello", role, token });
  };
  ws.onmessage = (e) => {
    if (ws !== socket) return;
    const msg = JSON.parse(e.data);
    if (!pending || msg.type === "state") deadline(16000);
    if (msg.type === "joined") {
      token = msg.token;
      store("buzzToken", token);
    }
    if (msg.type === "state") {
      state = msg;
      connected = true;
      pending = false;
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
function profileChoices({ emojis, sounds }) {
  if ($("emojis").childElementCount) return;
  for (const [field, values] of [
    ["emoji", emojis],
    ["sound", sounds],
  ]) {
    const group = $(field + "s");
    const saved = read("buzz-" + field);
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
  }
}
function showSync(sync) {
  const enabled = !!sync;
  $("siButton").textContent = t("siActive");
  $("siButton").classList.toggle(
    "on",
    enabled &&
      ["siWaiting", "siOpen", "siPending", "siConfirmed"].includes(sync.phase),
  );
  $("resetButton").hidden = enabled;
  $("siStatus").hidden = !enabled;
  $("siDisconnect").hidden = !enabled;
  $("siConnect").hidden =
    enabled &&
    ![
      "siFailed",
      "siLost",
      "siSeats",
      "siBusy",
      "siNames",
      "siCapacity",
      "siRejected",
    ].includes(sync.phase);
  $("siNaming").hidden = $("siConnect").hidden;
  $("siPort").disabled = $("siConnect").hidden;
  $("siConnect").disabled = !connected || pending;
  if (sync && $("siPort").disabled) $("siPort").value = sync.port;
  $("orderTitle").textContent = t(enabled ? "siOrder" : "order");
  const status = sync
    ? t(sync.phase) + (sync.phase === "siConfirmed" ? " · " + sync.leader : "")
    : "";
  $("siStatus").textContent = status;
  $("siStatus").title = status;
  $("siMessage").textContent = status;
  $("siTeams").replaceChildren(
    ...(sync?.teams || []).map((team) => {
      const li = element("li", "");
      li.append(
        element("strong", team),
        element(
          "small",
          state.players.filter((p) => p.team === team && p.connected).length +
            " " +
            t("online"),
        ),
      );
      return li;
    }),
  );
}
let picking = false;
function render() {
  if ($("connection")) {
    $("connection").textContent = t(connected ? "online" : "connecting");
    $("connection").classList.toggle("on", connected);
  }
  if ($("round")) {
    $("round").previousElementSibling.textContent = t(
      state?.sync ? "siRound" : "round",
    );
    $("round").textContent = state?.sync
      ? state.sync.attempt || "—"
      : state?.round || 1;
  }
  if (role === "player") {
    if (state?.choices) profileChoices(state.choices);
    const joined = !!state?.name;
    if ($("previewAudio").paused) previewLabel();
    $("joinView").hidden = joined;
    const sync = state?.sync;
    if (sync?.phase !== "siWaiting") picking = false;
    const pick = joined && !!sync?.teams.length && (!state.team || picking);
    $("switchTeam").hidden = !(sync?.phase === "siWaiting" && state.team);
    const podium = $("podium");
    podium.hidden = !sync?.leader;
    podium.replaceChildren(
      ...[sync?.leader, sync?.second]
        .filter(Boolean)
        .map((name, i) => element("span", i + 1 + " · " + name)),
    );
    $("chooseTeam").hidden = !pick;
    if (pick)
      $("teamOptions").replaceChildren(
        ...sync.teams.map((team) => {
          const btn = element("button", team);
          btn.disabled = !connected || pending;
          btn.onclick = () => {
            picking = false;
            action({ type: "team", team });
          };
          return btn;
        }),
      );
    $("buzzView").hidden = !joined || pick;
    $("enter").disabled = !connected || pending || !$("nameInput").value.trim();
    $("playerName").textContent = joined
      ? state.emoji + " " + state.name + (state.team ? " · " + state.team : "")
      : "";
    $("buzzButton").disabled =
      !connected || pending || !!state?.rank || !joined;
    $("buzzButton").classList.toggle("done", !!state?.rank);
    $("buzzStatus").textContent = !connected
      ? t("connecting")
      : state?.rank
        ? t("accepted") + state.rank
        : t(pending ? "pending" : "ready");
    if (sync) {
      const open = [
        "siOpen",
        "siPending",
        "siConfirmed",
        "siUnconfirmed",
      ].includes(sync.phase);
      $("buzzButton").disabled ||= !open || !state.team;
      $("buzzButton").classList.toggle(
        "done",
        state.rank === 1 && sync.phase === "siConfirmed",
      );
      if (connected) {
        const status =
          sync.phase === "siConfirmed"
            ? state.rank === 1
              ? t("yourTurn")
              : t("siConfirmed") + " · " + sync.leader
            : t(sync.phase);
        $("buzzStatus").textContent =
          status +
          (state.rank > 0
            ? " · " + t("teamRank") + " " + state.rank
            : open && sync.leader
              ? " · " + t("queued")
              : "");
      }
    }
    return;
  }
  if (role === "host") $("resetButton").disabled = !connected || pending;
  if (!state) return;
  const host = role === "host";
  if (host) showSync(state.sync);
  const list = $("buzzList");
  if (!host && !connected) {
    list.replaceChildren();
    return;
  }
  list.replaceChildren(
    ...state.buzzes.map((buzz, i) => {
      const li = element("li", "");
      li.append(
        element("b", i + 1),
        element("strong", buzz.emoji + " " + (buzz.team || buzz.playerName)),
      );
      if (buzz.team) {
        li.querySelector("strong").append(
          element("small", buzz.playerName, "member"),
        );
        if (!host && i === 0 && state.sync?.phase === "siConfirmed")
          li.querySelector("b").textContent = "✓";
      }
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
      return li;
    }),
  );
  if (!host) return;
  $("buzzCount").textContent = state.buzzes.length;
  $("empty").hidden = !!state.buzzes.length;
  $("playerCount").textContent =
    state.players.filter((p) => p.connected).length +
    " / " +
    state.players.length;
  $("noPlayers").hidden = !!state.players.length;
  $("playerList").replaceChildren(
    ...state.players.map((p) => {
      const li = element("li", "");
      li.append(
        element(
          "strong",
          p.emoji + " " + p.name + (p.team ? " · " + p.team : ""),
        ),
        element(
          "small",
          t(p.connected ? "online" : "offline"),
          p.connected ? "on" : "",
        ),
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
  $("switchTeam").onclick = () => {
    picking = true;
    render();
  };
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
  window.buzzDesktop?.onWinner(playCue);
  $("siPort").value = read("siPort") || "80";
  $("siButton").onclick = $("siStatus").onclick = () =>
    $("siDialog").showModal();
  $("siConnect").onclick = () => {
    const input = $("siPort");
    if (!input.reportValidity()) return;
    store("siPort", input.value);
    const teamNames = $("siNames")
      .value.split("\n")
      .map((n) => n.trim())
      .filter(Boolean);
    action({ type: "simulator", port: input.valueAsNumber, teamNames });
  };
  $("siDisconnect").onclick = () => action({ type: "simulator", port: 0 });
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
