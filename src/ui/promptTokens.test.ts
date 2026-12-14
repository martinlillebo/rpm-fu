import { describe, expect, it } from "vitest";
import { allChallenges } from "../content/index.ts";
import { readdirSync } from "node:fs";
import { KNOWN_PACKAGES, looksLikeCode, tokenizePrompt, type PromptToken } from "./promptTokens.ts";

const show = (ts: PromptToken[]) => ts.map((t) => (t.kind === "text" ? t.text : `[${t.kind}:${t.text}]`)).join("");

describe("tokenizePrompt", () => {
  it("treats the command before → as code, keeping the blank", () => {
    expect(show(tokenizePrompt("rpm -q ____ throwing-star → who offers it?"))).toBe(
      "[code:rpm -q ][blank:____][code: throwing-star] → who offers it?",
    );
    expect(show(tokenizePrompt("dnf ____ /usr/bin/dark-scroll → which package ships it?"))).toBe(
      "[code:dnf ][blank:____][code: /usr/bin/dark-scroll] → which package ships it?",
    );
  });

  it("picks out paths, flags, globs and file names, without trailing punctuation", () => {
    expect(show(tokenizePrompt("Which package owns /etc/katana.conf?"))).toBe("Which package owns [code:/etc/katana.conf]?");
    expect(show(tokenizePrompt("What's inside dark-scroll*.rpm? Don't install it!"))).toBe(
      "What's inside [code:dark-scroll*.rpm]? Don't install it!",
    );
    expect(show(tokenizePrompt("rpm refuses to query a .rpm file without -p."))).toBe(
      "[code:rpm] refuses to query a [code:.rpm] file without [code:-p].",
    );
  });

  it("merges adjacent code words and dnf subcommands", () => {
    expect(show(tokenizePrompt("rpm -q --qf can print any Header field."))).toBe("[code:rpm -q --qf] can print any Header field.");
    expect(show(tokenizePrompt("dnf history shows a package's changelog."))).toBe("[code:dnf history] shows a package's changelog.");
    expect(show(tokenizePrompt("Every dnf transaction gets a numeric ID."))).toBe("Every [code:dnf] transaction gets a numeric ID.");
    expect(show(tokenizePrompt("rpm itself keeps a full transaction history."))).toBe("[code:rpm] itself keeps a full transaction history.");
  });

  it("puts known package names in the code face, even after prose or with a possessive", () => {
    expect(show(tokenizePrompt("rpm -ql dark-scroll works before it is installed."))).toBe("[code:rpm -ql dark-scroll] works before it is installed.");
    expect(show(tokenizePrompt("Is katana installed?"))).toBe("Is [code:katana] installed?");
    expect(show(tokenizePrompt("List openssh-server's config files!"))).toBe("List [code:openssh-server]'s config files!");
    expect(show(tokenizePrompt("On Fedora, /bin/sh is provided by bash."))).toBe("On Fedora, [code:/bin/sh] is provided by [code:bash].");
  });

  it("knows every Dojo package", () => {
    for (const f of readdirSync(new URL("../../dojo/specs/", import.meta.url))) expect(KNOWN_PACKAGES).toContain(f.replace(/\.spec$/, ""));
  });

  it("leaves plain sentences alone", () => {
    expect(tokenizePrompt("Recommends is a hard dependency.")).toEqual([{ kind: "text", text: "Recommends is a hard dependency." }]);
    expect(looksLikeCode("Don't")).toBe(false);
    expect(looksLikeCode("%post")).toBe(true);
  });

  it("round-trips every prompt in the pool", () => {
    for (const c of allChallenges()) {
      const text = c.format === "swipe" ? c.statement : c.prompt;
      expect(tokenizePrompt(text).map((t) => t.text).join("")).toBe(text);
    }
  });
});
