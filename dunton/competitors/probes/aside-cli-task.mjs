// Aside's command line runs a real browsing task with its agent and must return the page's heading.
// This spends model quota on the signed-in Aside account, so it only runs with --costly, and only
// after `npm run competitors -- login aside` made a test profile: sign the CLI into that same test
// account with `aside login`, so the weekly job never spends your own account's quota.
export default {
  features: ["dev-cli-exec", "agent-browser-tasks"],
  title: "aside CLI opens example.com and reports its heading",
  kind: "cli",
  appliesTo: ["aside"],
  costly: true,
  needsLogin: true,
  timeoutMs: 300000,
  run: async ({ exec }) => {
    const { code, stdout, stderr, timedOut } = await exec("aside", ["--permission", "ask", "Open https://example.com and reply with only the text of its main heading."], { timeoutMs: 280000 });
    const output = `${stdout}\n${stderr}`;
    if (/log ?in|sign(ed)? in|unauthori[sz]ed|not authenticated/i.test(output) && !/example domain/i.test(output)) {
      return { result: "skipped", detail: "the aside CLI is not signed in: run `aside login`" };
    }
    if (timedOut) return { result: "error", detail: "aside did not finish within 280s" };
    if (/example domain/i.test(stdout)) return { result: "pass", detail: stdout.trim().split("\n").at(-1).slice(0, 200) };
    return { result: "fail", detail: `exit ${code}: ${output.trim().slice(0, 300)}` };
  },
};
