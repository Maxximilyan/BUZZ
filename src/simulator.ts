import {
  HubConnection,
  HubConnectionBuilder,
  HttpTransportType,
  LogLevel,
} from "@microsoft/signalr";

type Seat = { name: string; role: number; isOnline: boolean };
type Events = {
  ready: (teams: string[]) => void;
  open: () => void;
  lock: () => void;
  confirmed: (team: string) => void;
  lost: (reason: "siLost" | "siSeats" | "siFailed") => void;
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

  async connect() {
    const timeout = setTimeout(() => this.fail("siFailed"), 15000);
    try {
      const first = this.createLink();
      await first.start();
      const info = await first.invoke<{ persons: Seat[] }>("TryGetGameInfo", 1);
      const seats = info.persons.filter((p) => p.role === 1);
      const teams = seats.map((p) => p.name);
      if (
        !teams.length ||
        seats.some((p) => p.isOnline || !p.name.trim()) ||
        new Set(teams.map((n) => n.trim().toLowerCase())).size !== teams.length
      ) {
        this.fail("siSeats");
        return;
      }
      for (const [i, team] of teams.entries()) {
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
          this.fail("siSeats");
          return;
        }
      }
      if (this.stopped) return;
      this.connected = true;
      this.events.ready(teams);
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
