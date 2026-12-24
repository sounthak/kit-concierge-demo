import { ask } from "./ask.mjs";

// Where does a reply spend its time? Reads eve's own events.
//   npm run timing -- https://your-preview.vercel.app
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const question = process.argv[3] ?? "Lake District day walk in March, beginner, £250 budget, what kit?";
const RUNS = 3;

for (let i = 1; i <= RUNS; i++) {
  console.log(`\nrun ${i}`);
  let previous = 0;
  for (const [name, ms] of (await ask(base, question)).steps) {
    console.log(`${String(ms).padStart(6)} ms  +${String(ms - previous).padEnd(6)} ${name}`);
    previous = ms;
  }
}
