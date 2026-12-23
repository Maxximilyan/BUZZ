import {
  HubConnection,
  HubConnectionBuilder,
  HttpTransportType,
  LogLevel,
} from "@microsoft/signalr";

type Seat = { name: string; role: number; isOnline: boolean };
// Unnamed entries are available slots. WebNew assigns new names to the
// first offline slot, so reserve exact name matches before new names.
export function planSeats(seats: Seat[], requested: string[] = []) {
  if (!seats.length) return "siSeats";
  if (seats.some((p) => p.isOnline)) return "siBusy";
  const named = seats.map((p) => p.name).filter((name) => name.trim());
  const names = requested.length
    ? requested.map((name) => name.trim())
    : named.length
      ? named
      : Array.from(
          { length: Math.min(seats.length, 2) },
          (_, i) => "Команда " + (i + 1),
        );
  if (names.length > seats.length) return "siCapacity";
  if (
    names.some((name) => !name.trim() || /[\r\n]/.test(name)) ||
    new Set(names.map((name) => name.trim().toLowerCase())).size !==
      names.length
  )
    return "siNames";
  return {
    names,
    joinOrder: [
      ...names.filter((n) => named.includes(n)),
      ...names.filter((n) => !named.includes(n)),
    ],
  };
}
type Events = {
  ready: (teams: string[]) => void;
  open: () => void;
  lock: () => void;
  confirmed: (team: string) => void;
  lost: (
    reason:
      | "siLost"
      | "siSeats"
      | "siFailed"
      | "siCapacity"
      | "siBusy"
      | "siNames"
      | "siRejected",
  ) => void;
};

// SImulator WebNew binds the player identity to a SignalR connection.
// Keep one connection per seat even when a team has several phones.
export class Simulator {
  private links = new Map<string, HubConnection>();
  private stopped = false;
  private connected = false;
  constructor(
    private port: number,
    private events: Events,
  ) {}

  async connect(requested?: string[]) {
    const timeout = setTimeout(() => this.fail("siFailed"), 15000);
    try {
      const first = this.createLink();
      await first.start();
      const info = await first.invoke<{ persons: Seat[] }>("TryGetGameInfo", 1);
      const seats = info.persons.filter((p) => p.role === 1);
      const plan = planSeats(seats, requested);
      if (typeof plan === "string") {
        this.fail(plan);
        return;
      }
      for (const [i, team] of plan.joinOrder.entries()) {
        if (this.stopped) return;
        const hub = i === 0 ? first : this.createLink();
        this.links.set(team, hub);
        hub.on("Receive", (message: { text: string }) => {
          if (this.stopped || !this.connected) return;
          const event = message.text.split("\n")[0];
          if (event === "ORAL_ANSWER") this.events.confirmed(team);
          // TRY and CANCEL are broadcast to every seat. Consume only one copy.
          if (i !== 0) return;
          if (event === "TRY") this.events.open();
          if (["CANCEL", "STAGE", "ANSWER", "ASK_STAKE"].includes(event))
            this.events.lock();
        });
        if (i !== 0) await hub.start();
        const status = await hub.invoke<number>("JoinGame2", {
          gameId: 1,
          userName: team,
          role: 1,
          sex: 0,
        });
        if (status !== 0) {
          this.fail("siRejected");
          return;
        }
      }
      if (this.stopped) return;
      this.connected = true;
      this.events.ready(plan.names);
    } catch {
      this.fail("siFailed");
    } finally {
      clearTimeout(timeout);
    }
  }

  private hubs: HubConnection[] = [];
  private createLink() {
    const hub = new HubConnectionBuilder()
      .withUrl("http://127.0.0.1:" + this.port + "/sihost", {
        transport: HttpTransportType.WebSockets,
        skipNegotiation: true,
      })
      .configureLogging(LogLevel.None)
      .build();
    this.hubs.push(hub);
    hub.on("Disconnect", () => this.fail("siLost"));
    hub.on("GamePersonsChanged", () => {});
    hub.onclose(() => this.fail("siLost"));
    return hub;
  }

  press(team: string) {
    const hub = this.links.get(team);
    if (!hub || this.stopped) return;
    void hub
      .send("SendMessage", {
        text: "I",
        isSystem: true,
        sender: team,
        receiver: "@",
      })
      .catch(() => this.fail("siLost"));
  }

  private fail(reason: Parameters<Events["lost"]>[0]) {
    if (this.stopped) return;
    void this.stop();
    this.events.lost(reason);
  }

  async stop() {
    this.stopped = true;
    await Promise.allSettled(this.hubs.map((h) => h.stop()));
  }
}
