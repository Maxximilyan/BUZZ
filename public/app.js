(function () {
  const path = window.location.pathname;
  const translations = {
    ru: {
      accepted: "\u041d\u0430\u0436\u0430\u0442\u0438\u0435 \u043f\u0440\u0438\u043d\u044f\u0442\u043e. \u0416\u0434\u0438\u0442\u0435 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0440\u0430\u0443\u043d\u0434.",
      ready: "\u0416\u043c\u0438\u0442\u0435, \u043a\u043e\u0433\u0434\u0430 \u0437\u043d\u0430\u0435\u0442\u0435 \u043e\u0442\u0432\u0435\u0442.",
      reconnecting: "\u0421\u043e\u0435\u0434\u0438\u043d\u0435\u043d\u0438\u0435 \u0432\u043e\u0441\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0435\u0442\u0441\u044f...",
      offlineTap: "\u0421\u0432\u044f\u0437\u044c \u0435\u0449\u0435 \u043d\u0435 \u0432\u0435\u0440\u043d\u0443\u043b\u0430\u0441\u044c. \u041d\u0430\u0436\u043c\u0438\u0442\u0435 \u0435\u0449\u0435 \u0440\u0430\u0437 \u043f\u043e\u0441\u043b\u0435 \u043f\u0435\u0440\u0435\u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u044f.",
      round: "\u0420\u0430\u0443\u043d\u0434",
      nobody: "\u041f\u043e\u043a\u0430 \u043d\u0438\u043a\u0442\u043e \u043d\u0435 \u043d\u0430\u0436\u0430\u043b.",
      noPlayers: "\u0418\u0433\u0440\u043e\u043a\u0438 \u0435\u0449\u0435 \u043d\u0435 \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u043b\u0438\u0441\u044c.",
      hostTitle: "\u042d\u043a\u0440\u0430\u043d \u0432\u0435\u0434\u0443\u0449\u0435\u0433\u043e",
      hostSubtitle: "\u0418\u0433\u0440\u043e\u043a\u0438 \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0430\u044e\u0442\u0441\u044f \u043f\u043e QR-\u043a\u043e\u0434\u0443 \u0438\u0437 \u0442\u043e\u0439 \u0436\u0435 \u043b\u043e\u043a\u0430\u043b\u044c\u043d\u043e\u0439 \u0441\u0435\u0442\u0438.",
      roundStat: "\u0420\u0430\u0443\u043d\u0434",
      playersStat: "\u0418\u0433\u0440\u043e\u043a\u0438",
      buzzesStat: "\u041d\u0430\u0436\u0430\u0442\u0438\u044f",
      firewallWarning: "Windows Firewall \u043c\u043e\u0436\u0435\u0442 \u043f\u043e\u043f\u0440\u043e\u0441\u0438\u0442\u044c \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043d\u0438\u0435 \u043d\u0430 \u0434\u043e\u0441\u0442\u0443\u043f \u043a \u043b\u043e\u043a\u0430\u043b\u044c\u043d\u043e\u0439 \u0441\u0435\u0442\u0438. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 Private networks, \u0447\u0442\u043e\u0431\u044b \u0442\u0435\u043b\u0435\u0444\u043e\u043d\u044b \u0441\u043c\u043e\u0433\u043b\u0438 \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0438\u0442\u044c\u0441\u044f.",
      resetRound: "\u0421\u0431\u0440\u043e\u0441\u0438\u0442\u044c \u0440\u0430\u0443\u043d\u0434",
      showTiming: "\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0442\u044c \u0442\u0430\u0439\u043c\u0438\u043d\u0433",
      globalResetHotkey: "\u0413\u043b\u043e\u0431\u0430\u043b\u044c\u043d\u0430\u044f \u043a\u043b\u0430\u0432\u0438\u0448\u0430 \u0441\u0431\u0440\u043e\u0441\u0430",
      save: "\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c",
      hotkeyHint: "\u041d\u0430\u0436\u043c\u0438\u0442\u0435 \u043f\u043e\u043b\u0435 \u0438 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043a\u043b\u0430\u0432\u0438\u0448\u0443 \u0438\u043b\u0438 \u043a\u043e\u043c\u0431\u0438\u043d\u0430\u0446\u0438\u044e. \u0420\u0430\u0431\u043e\u0442\u0430\u0435\u0442, \u0434\u0430\u0436\u0435 \u043a\u043e\u0433\u0434\u0430 BUZZ \u043d\u0435 \u0432 \u0444\u043e\u043a\u0443\u0441\u0435.",
      playerLinkTitle: "\u0421\u0441\u044b\u043b\u043a\u0430 \u0434\u043b\u044f \u0438\u0433\u0440\u043e\u043a\u043e\u0432",
      buzzOrderTitle: "\u041f\u043e\u0440\u044f\u0434\u043e\u043a \u043d\u0430\u0436\u0430\u0442\u0438\u0439",
      playersTitle: "\u0418\u0433\u0440\u043e\u043a\u0438",
      joinTitle: "\u0412\u043e\u0439\u0442\u0438 \u0432 \u0438\u0433\u0440\u0443",
      playerNameLabel: "\u0418\u043c\u044f \u0438\u0433\u0440\u043e\u043a\u0430",
      join: "\u0412\u043e\u0439\u0442\u0438",
      sameNetworkHint: "\u0422\u0435\u043b\u0435\u0444\u043e\u043d \u0434\u043e\u043b\u0436\u0435\u043d \u0431\u044b\u0442\u044c \u0432 \u0442\u043e\u0439 \u0436\u0435 \u043b\u043e\u043a\u0430\u043b\u044c\u043d\u043e\u0439 \u0441\u0435\u0442\u0438, \u0447\u0442\u043e \u0438 \u043a\u043e\u043c\u043f\u044c\u044e\u0442\u0435\u0440 \u0432\u0435\u0434\u0443\u0449\u0435\u0433\u043e.",
      hotkeyChoose: "\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043a\u043b\u0430\u0432\u0438\u0448\u0443.",
      hotkeyPressToUse: "\u041d\u0430\u0436\u043c\u0438\u0442\u0435 Save, \u0447\u0442\u043e\u0431\u044b \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u044c \u044d\u0442\u0443 \u043a\u043b\u0430\u0432\u0438\u0448\u0443.",
      hotkeyPressCombo: "\u041d\u0430\u0436\u043c\u0438\u0442\u0435 \u043d\u0443\u0436\u043d\u0443\u044e \u043a\u043b\u0430\u0432\u0438\u0448\u0443 \u0438\u043b\u0438 \u043a\u043e\u043c\u0431\u0438\u043d\u0430\u0446\u0438\u044e.",
      hotkeySaved: "\u0413\u043e\u0440\u044f\u0447\u0430\u044f \u043a\u043b\u0430\u0432\u0438\u0448\u0430 \u0441\u0431\u0440\u043e\u0441\u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0430:",
      hotkeySaveFailed: "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043a\u043b\u0430\u0432\u0438\u0448\u0443."
    },
    en: {
      accepted: "Buzz accepted. Wait for the next round.",
      ready: "Press when you know the answer.",
      reconnecting: "Reconnecting...",
      offlineTap: "Connection is not back yet. Press again after reconnect.",
      round: "Round",
      nobody: "Nobody has buzzed yet.",
      noPlayers: "No players connected yet.",
      hostTitle: "Host screen",
      hostSubtitle: "Players connect by QR code from the same local network.",
      roundStat: "Round",
      playersStat: "Players",
      buzzesStat: "Buzzes",
      firewallWarning: "Windows Firewall may ask for local network access. Allow Private networks so phones can connect.",
      resetRound: "Reset round",
      showTiming: "Show timing",
      globalResetHotkey: "Global reset hotkey",
      save: "Save",
      hotkeyHint: "Click the field and press a key or combo. Works even when BUZZ is not focused.",
      playerLinkTitle: "Player link",
      buzzOrderTitle: "Buzz order",
      playersTitle: "Players",
      joinTitle: "Join game",
      playerNameLabel: "Player name",
      join: "Join",
      sameNetworkHint: "Phone must be on the same local network as the host computer.",
      hotkeyChoose: "Choose a hotkey first.",
      hotkeyPressToUse: "Press Save to use this global reset hotkey.",
      hotkeyPressCombo: "Press the key or combo you want to use for reset.",
      hotkeySaved: "Global reset hotkey saved:",
      hotkeySaveFailed: "Could not save hotkey."
    }
  };

  const state = {
    info: null,
    socket: null,
    reconnectTimer: null,
    connected: false,
    language: localStorage.getItem("buzzLanguage") || "ru",
    showTiming: localStorage.getItem("buzzShowTiming") !== "false",
    lastAppState: null,
    playerId: localStorage.getItem("buzzPlayerId"),
    playerName: localStorage.getItem("buzzPlayerName")
  };

  applyLanguage();
  connect();

  if (path === "/host" || path === "/") {
    setupHost();
  }

  if (path === "/player") {
    setupPlayer();
  }

  if (path === "/overlay") {
    setupOverlay();
  }

  window.addEventListener("focus", ensureConnected);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      ensureConnected();
    }
  });

  function connect() {
    if (state.socket && (state.socket.readyState === WebSocket.OPEN || state.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    state.socket = new WebSocket(`${protocol}://${window.location.host}/ws`);

    state.socket.addEventListener("open", () => {
      state.connected = true;
      const hello = { type: "hello", role: getRole() };
      if (path === "/player" && state.playerId) {
        hello.playerId = state.playerId;
      }
      send(hello);
      updatePlayerConnectionUi();
    });

    state.socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);

      if (message.type === "joined" || message.type === "resumed") {
        state.playerId = message.playerId;
        state.playerName = message.playerName;
        localStorage.setItem("buzzPlayerId", message.playerId);
        localStorage.setItem("buzzPlayerName", message.playerName);
        showBuzzView(message.playerName);
      }

      if (message.type === "resumeFailed") {
        clearSavedPlayer();
        showJoinView();
      }

      if (message.type === "state") {
        state.lastAppState = message.state;
        render(message.state);
      }
    });

    state.socket.addEventListener("close", () => {
      state.connected = false;
      updatePlayerConnectionUi();
      scheduleReconnect();
    });

    state.socket.addEventListener("error", () => {
      state.connected = false;
      updatePlayerConnectionUi();
    });
  }

  function scheduleReconnect() {
    window.clearTimeout(state.reconnectTimer);
    state.reconnectTimer = window.setTimeout(connect, 800);
  }

  function ensureConnected() {
    if (!state.socket || state.socket.readyState === WebSocket.CLOSED || state.socket.readyState === WebSocket.CLOSING) {
      connect();
    }
  }

  function setupHost() {
    setupLanguageSwitch();

    fetch("/api/info")
      .then((response) => response.json())
      .then((info) => {
        state.info = info;
        setText("playerUrl", info.playerUrl);
        setText("lanInfo", `Server: ${info.lanIp}:${info.port}`);
        setHotkeyInput(info.resetHotkey);
        const qrCode = document.getElementById("qrCode");
        if (qrCode) {
          qrCode.src = info.qrDataUrl;
        }
    });

    document.getElementById("resetButton")?.addEventListener("click", () => {
      resetRound();
    });

    setupHotkeyControl();

    const showTiming = document.getElementById("showTiming");
    if (showTiming) {
      showTiming.checked = state.showTiming;
      showTiming.addEventListener("change", () => {
        state.showTiming = showTiming.checked;
        localStorage.setItem("buzzShowTiming", String(state.showTiming));
        rerenderLastState();
      });
    }

  }

  function setupLanguageSwitch() {
    document.getElementById("langRu")?.addEventListener("click", () => setLanguage("ru"));
    document.getElementById("langEn")?.addEventListener("click", () => setLanguage("en"));
  }

  function setLanguage(language) {
    state.language = language;
    localStorage.setItem("buzzLanguage", language);
    applyLanguage();
    rerenderLastState();
  }

  function applyLanguage() {
    document.documentElement.lang = state.language;

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.getAttribute("data-i18n");
      if (key) {
        element.textContent = t(key);
      }
    });

    document.getElementById("langRu")?.classList.toggle("active", state.language === "ru");
    document.getElementById("langEn")?.classList.toggle("active", state.language === "en");
  }

  function t(key) {
    return translations[state.language]?.[key] ?? translations.en[key] ?? key;
  }

  function setupHotkeyControl() {
    const input = document.getElementById("resetHotkeyInput");
    const saveButton = document.getElementById("saveHotkeyButton");

    input?.addEventListener("keydown", (event) => {
      event.preventDefault();
      const accelerator = eventToAccelerator(event);
      if (accelerator) {
        input.value = accelerator;
        setText("hotkeyStatus", t("hotkeyPressToUse"));
      }
    });

    input?.addEventListener("focus", () => {
      setText("hotkeyStatus", t("hotkeyPressCombo"));
    });

    saveButton?.addEventListener("click", () => {
      const resetHotkey = input?.value?.trim();
      if (!resetHotkey) {
        setText("hotkeyStatus", t("hotkeyChoose"));
        return;
      }

      fetch("/api/settings/hotkey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetHotkey })
      })
        .then((response) => response.json().then((body) => ({ ok: response.ok, body })))
        .then(({ ok, body }) => {
          setHotkeyInput(body.resetHotkey);
          setText("hotkeyStatus", ok ? `${t("hotkeySaved")} ${body.resetHotkey}` : body.message);
        })
        .catch(() => {
          setText("hotkeyStatus", t("hotkeySaveFailed"));
        });
    });
  }

  function setupPlayer() {
    const joinForm = document.getElementById("joinForm");
    const nameInput = document.getElementById("nameInput");

    if (state.playerName) {
      nameInput.value = state.playerName;
      showBuzzView(state.playerName);
      setText("buzzStatus", t("reconnecting"));
    }

    joinForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      send({ type: "join", name: nameInput.value });
    });

    document.getElementById("buzzButton")?.addEventListener("click", () => {
      if (!state.connected || state.socket?.readyState !== WebSocket.OPEN) {
        setText("buzzStatus", t("offlineTap"));
        ensureConnected();
        return;
      }

      send({ type: "buzz" });
      const button = document.getElementById("buzzButton");
      button.disabled = true;
      setText("buzzStatus", t("accepted"));
    });
  }

  function setupOverlay() {
    send({ type: "hello", role: "overlay" });
  }

  function render(appState) {
    if (path === "/host" || path === "/") {
      setText("round", appState.round);
      setText("playerCount", appState.players.length);
      setText("buzzCount", appState.buzzes.length);
      renderBuzzList("buzzList", appState.buzzes, false);
      renderPlayerList(appState.players);
    }

    if (path === "/player") {
      setText("roundLabel", `${t("round")} ${appState.round}`);
      const buzzed = appState.buzzes.some((buzz) => buzz.playerId === state.playerId);
      const button = document.getElementById("buzzButton");
      if (button) {
        button.disabled = buzzed || !state.connected;
      }
      setText("buzzStatus", buzzed ? t("accepted") : state.connected ? t("ready") : t("reconnecting"));
    }

    if (path === "/overlay") {
      renderBuzzList("overlayTop", appState.buzzes.slice(0, 3), true);
    }
  }

  function renderBuzzList(elementId, buzzes, compact) {
    const list = document.getElementById(elementId);
    if (!list) {
      return;
    }

    list.innerHTML = "";
    if (buzzes.length === 0) {
      if (compact) {
        return;
      }
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = compact ? "Waiting..." : t("nobody");
      list.appendChild(empty);
      return;
    }

    const firstBuzzAt = buzzes[0]?.at ?? 0;
    buzzes.forEach((buzz, index) => {
      const item = document.createElement("li");
      const timing = compact
        ? `<small>${formatOverlayTiming(buzz.at, firstBuzzAt, index)}</small>`
        : state.showTiming
          ? `<small>${formatTiming(buzz.at, firstBuzzAt)}</small>`
          : "";
      item.innerHTML = `<span>${index + 1}</span><strong>${escapeHtml(buzz.playerName)}</strong>${timing}`;
      list.appendChild(item);
    });
  }

  function resetRound() {
    send({ type: "reset" });
  }

  function setHotkeyInput(value) {
    const input = document.getElementById("resetHotkeyInput");
    if (input && value) {
      input.value = value;
    }
  }

  function rerenderLastState() {
    if (state.lastAppState) {
      render(state.lastAppState);
    }
  }

  function formatTiming(timestamp, firstTimestamp) {
    const utc = new Date(timestamp).toISOString().replace("T", " ").replace("Z", " GMT");
    const delta = timestamp - firstTimestamp;
    return delta === 0 ? `${utc} | first` : `${utc} | +${delta} ms`;
  }

  function formatOverlayTiming(timestamp, firstTimestamp, index) {
    if (index === 0) {
      return formatClockTime(timestamp);
    }

    return `+${formatDelta(timestamp - firstTimestamp)} ms`;
  }

  function formatClockTime(timestamp) {
    return new Date(timestamp).toISOString().slice(11, 23);
  }

  function formatDelta(delta) {
    return delta < 10 && delta !== Math.round(delta) ? delta.toFixed(1) : String(Math.round(delta));
  }

  function isTyping(target) {
    const tagName = target?.tagName?.toLowerCase();
    return tagName === "input" || tagName === "textarea" || target?.isContentEditable;
  }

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
      PageDown: "PageDown"
    };

    if (namedKeys[key]) {
      return namedKeys[key];
    }

    return key.length === 1 ? key.toUpperCase() : "";
  }

  function renderPlayerList(players) {
    const list = document.getElementById("playerList");
    if (!list) {
      return;
    }

    list.innerHTML = "";
    if (players.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = t("noPlayers");
      list.appendChild(empty);
      return;
    }

    players.forEach((player) => {
      const item = document.createElement("li");
      item.innerHTML = `<strong>${escapeHtml(player.name)}</strong><span>${player.connected ? "online" : "offline"}</span>`;
      list.appendChild(item);
    });
  }

  function showBuzzView(name) {
    document.getElementById("joinView")?.classList.add("hidden");
    document.getElementById("buzzView")?.classList.remove("hidden");
    setText("playerName", name);
    updatePlayerConnectionUi();
  }

  function showJoinView() {
    document.getElementById("joinView")?.classList.remove("hidden");
    document.getElementById("buzzView")?.classList.add("hidden");
  }

  function updatePlayerConnectionUi() {
    if (path !== "/player" || !state.playerName) {
      return;
    }

    const button = document.getElementById("buzzButton");
    if (button) {
      button.disabled = !state.connected;
    }

    if (!state.connected) {
      setText("buzzStatus", t("reconnecting"));
    }
  }

  function clearSavedPlayer() {
    state.playerId = null;
    state.playerName = null;
    localStorage.removeItem("buzzPlayerId");
    localStorage.removeItem("buzzPlayerName");
  }

  function send(payload) {
    if (state.socket?.readyState === WebSocket.OPEN) {
      state.socket.send(JSON.stringify(payload));
    }
  }

  function getRole() {
    if (path === "/player") {
      return "player";
    }
    if (path === "/overlay") {
      return "overlay";
    }
    return "host";
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = String(value);
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
})();
