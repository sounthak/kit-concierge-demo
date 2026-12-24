import { defineHook } from "eve/hooks";

// Decision: one log line per model run, so a failover shows up as a
// responseModelId that differs from the configured model, next to its cost.
export default defineHook({
  events: {
    "model.settled"(event, ctx) {
      console.log(JSON.stringify({ event: event.type, session: ctx.session.id, ...event.data }));
    },
    "usage.recorded"(event, ctx) {
      console.log(JSON.stringify({ event: event.type, session: ctx.session.id, ...event.data }));
    },
  },
});
