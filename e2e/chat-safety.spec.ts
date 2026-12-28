import type { Page } from "@playwright/test";

import { expect, sessionFor, settle, test } from "./support/app";

/*
 * Staying safe in chat: the rules come before the first message, a refused
 * message goes back in the box, and someone you block goes quiet.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const ME = sessionFor("hr").loginId;
const DIRECT = "00000000-0000-4000-8000-000000000301";
const GROUP = "00000000-0000-4000-8000-000000000302";

const person = (userId: string, name: string) => ({
  userId,
  name,
  firstName: name.split(" ")[0],
  avatarUrl: null,
  jobRole: "Payroll Specialist",
  active: true,
});
const me = person(ME, "Demo Manager");
const bola = person("00000000-0000-4000-8000-000000000311", "Bola Ade");
const zainab = person("00000000-0000-4000-8000-000000000312", "Zainab Bello");

const said = (id: string, conversationId: string, from: { userId: string }, body: string) => ({
  id,
  conversationId,
  senderId: from.userId,
  kind: "text",
  body,
  clientId: null,
  createdAt: "2026-12-21T09:00:00.000Z",
  editedAt: null,
  deletedAt: null,
  attachments: [],
});

const chat = (id: string, kind: "direct" | "group", name: string, people: ReturnType<typeof person>[]) => ({
  id,
  kind,
  name,
  avatarUrl: null,
  other: kind === "direct" ? people[1] : null,
  createdBy: ME,
  members: people.map((member) => ({ ...member, role: "member", lastReadAt: null })),
  lastMessage: null,
  unread: 0,
  muted: false,
  lastReadAt: null,
  updatedAt: "2026-12-21T09:00:00.000Z",
});

/** A small chat service: remembers the rules, blocks, and what was sent. */
async function chatService(page: Page, { accepted = false } = {}) {
  const state = { accepted, blocked: [] as string[], posts: [] as { path: string; body: unknown }[] };
  const chats = [
    chat(DIRECT, "direct", "Bola Ade", [me, bola]),
    {
      ...chat(GROUP, "group", "Finance team", [me, bola, zainab]),
      lastMessage: { ...said("m5", GROUP, me, "Thanks, both."), senderName: "Demo" },
    },
  ];
  const messages = {
    [DIRECT]: [said("m1", DIRECT, bola, "Did the Apapa invoices come in?")],
    [GROUP]: [
      said("m2", GROUP, bola, "Bank files are ready."),
      said("m3", GROUP, bola, "Please check them today."),
      said("m4", GROUP, zainab, "Month end is Thursday."),
    ],
  };
  const rules = () => ({
    version: 1,
    rules: [{ title: "Be respectful", text: "No insults, threats or harassment." }],
    acceptedAt: state.accepted ? "2026-12-21T09:00:00.000Z" : null,
  });

  await page.route("**/backend/api/chat/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/backend/api/chat", "");
    const ok = (data: unknown) => route.fulfill({ json: { status: "success", data } });
    // Opening a chat signs in for live updates and marks it read by itself; the rest is the person's doing.
    const automatic = path === "/realtime/auth" || path.endsWith("/read");
    if (request.method() === "POST" && !automatic) {
      state.posts.push({ path, body: request.postDataJSON() });
    }

    if (path === "/rules") return ok(rules());
    if (path === "/rules/accept") {
      state.accepted = true;
      return ok(rules());
    }
    if (path === "/blocks" && request.method() === "POST") {
      state.blocked.push((request.postDataJSON() as { userId: string }).userId);
      return ok({ blocked: true });
    }
    if (path === "/blocks") {
      return ok(state.blocked.map(() => ({ ...bola, blockedAt: "2026-12-21T09:00:00.000Z" })));
    }
    if (path.startsWith("/blocks/")) {
      state.blocked = [];
      return ok({ blocked: false });
    }
    if (path.endsWith("/report")) return ok({ reported: true, reviewers: 1 });
    if (path === "/conversations") return ok(chats);
    if (path === "/unread") return ok({ total: 0 });

    const [, , id, rest] = path.split("/");
    if (rest === "messages" && request.method() === "POST") {
      const { body, clientId } = request.postDataJSON() as { body: string; clientId: string };
      if (body.includes("rudeword")) {
        return route.fulfill({
          status: 400,
          json: { status: "error", error: { message: "Your message has a word that isn’t allowed here." } },
        });
      }
      return ok({ ...said("sent", id, me, body), clientId });
    }
    if (rest === "messages") {
      const people = Object.fromEntries([me, bola, zainab].map((p) => [p.userId, p]));
      return ok({ messages: messages[id as keyof typeof messages] ?? [], hasMore: false, people });
    }
    if (!rest && id) return ok(chats.find((c) => c.id === id));
    return ok({});
  });
  return state;
}

test("the rules come before the first message, and a refused one goes back in the box", async ({ page }) => {
  const state = await chatService(page);
  await page.goto(`/dashboard/messages/${DIRECT}`);
  const box = page.getByLabel("Message", { exact: true });
  await box.fill("You rudeword");
  await box.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Before you post" });
  await expect(dialog).toContainText("Be respectful");
  expect(state.posts, "nothing is sent before agreeing").toEqual([]);

  await dialog.getByRole("button", { name: "I agree" }).click();
  await expect(page.getByText("Message not sent")).toBeVisible();
  await expect(box).toHaveValue("You rudeword");
  await expect(page.getByText("You rudeword", { exact: true }), "it leaves the chat").toHaveCount(1);

  await box.fill("They came in this morning.");
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await expect(dialog, "the rules are only asked once").toBeHidden();
  expect(state.posts.map((post) => post.path)).toEqual([
    "/rules/accept",
    `/conversations/${DIRECT}/messages`,
    `/conversations/${DIRECT}/messages`,
  ]);
});

test("blocking someone closes the chat with them until it’s undone", async ({ page }) => {
  await chatService(page, { accepted: true });
  await page.goto(`/dashboard/messages/${DIRECT}`);
  await page.getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("menuitem", { name: "Block Bola" }).click();

  const dialog = page.getByRole("dialog", { name: "Block Bola?" });
  await dialog.getByRole("button", { name: "Block Bola" }).click();
  await expect(page.getByText("You blocked Bola, so you can’t message each other here.")).toBeVisible();
  await expect(page.getByLabel("Message", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Unblock Bola" }).click();
  await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
});

test("a group hides what someone you blocked wrote until you ask for it", async ({ page }) => {
  const state = await chatService(page, { accepted: true });
  state.blocked = [bola.userId];
  await page.goto(`/dashboard/messages/${GROUP}`);

  await expect(page.getByText("Month end is Thursday.")).toBeVisible();
  await expect(page.getByText("2 messages from Bola Ade, who you blocked.")).toBeVisible();
  await expect(page.getByText("Bank files are ready.")).toHaveCount(0);

  await page.getByRole("button", { name: "Show" }).click();
  await expect(page.getByText("Bank files are ready.")).toBeVisible();
  await expect(page.getByText("Please check them today.")).toBeVisible();
});

test("reporting a person needs what happened, and says HR has it", async ({ page }) => {
  const state = await chatService(page, { accepted: true });
  await page.goto(`/dashboard/messages/${DIRECT}`);
  await settle(page);
  await page.getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("menuitem", { name: "Report Bola to HR" }).click();

  const dialog = page.getByRole("dialog", { name: "Report Bola Ade" });
  const send = dialog.getByRole("button", { name: "Report" });
  await expect(send).toBeDisabled();
  await dialog.getByLabel("What happened, and when?").fill("Rude messages on Monday.");
  await send.click();

  await expect(page.getByText("Reported to HR")).toBeVisible();
  expect(state.posts).toContainEqual({
    path: `/people/${bola.userId}/report`,
    body: { reason: "Rude messages on Monday." },
  });
});

test("chat knows you by your login: your own message says You, and leaving takes you out", async ({ page }) => {
  expect(ME, "the login and the employee record have different IDs").not.toBe(sessionFor("hr").user.id);
  await chatService(page, { accepted: true });
  await page.goto(`/dashboard/messages/${GROUP}`);
  await expect(page.getByText("You: Thanks, both.")).toBeVisible();

  await page.getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("menuitem", { name: "Leave group" }).click();
  const left = page.waitForRequest((request) => request.method() === "DELETE");
  await page.getByRole("alertdialog", { name: "Leave Finance team?" }).getByRole("button", { name: "Leave group" }).click();
  expect(new URL((await left).url()).pathname).toBe(`/backend/api/chat/conversations/${GROUP}/members/${ME}`);
});
