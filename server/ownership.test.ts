import assert from "node:assert/strict";
import { test } from "node:test";
import { MemStorage } from "./storage";

test("a notification can only be marked read by its owner", async () => {
  const storage = new MemStorage();
  const notification = await storage.createNotification({
    userId: "owner",
    title: "Update",
    message: "A new update",
    type: "new_content",
  });

  assert.equal(await storage.markNotificationRead(notification.id, "other-user"), undefined);
  assert.equal((await storage.getNotification(notification.id))?.read, false);
  assert.equal((await storage.markNotificationRead(notification.id, "owner"))?.read, true);
});

test("an event can only be deleted by its creator", async () => {
  const storage = new MemStorage();
  const event = await storage.createCivicEvent({
    title: "Town meeting",
    date: new Date("2026-10-01"),
    type: "meeting",
    createdBy: "owner",
  });

  assert.equal(await storage.deleteCivicEvent(event.id, "other-user"), false);
  assert.ok(await storage.getCivicEvent(event.id));
  assert.equal(await storage.deleteCivicEvent(event.id, "owner"), true);
  assert.equal(await storage.getCivicEvent(event.id), undefined);
});

test("an unowned event cannot be deleted by a signed-in user", async () => {
  const storage = new MemStorage();
  const event = await storage.createCivicEvent({
    title: "Public event",
    date: new Date("2026-10-01"),
    type: "meeting",
  });

  assert.equal(await storage.deleteCivicEvent(event.id, "owner"), false);
  assert.ok(await storage.getCivicEvent(event.id));
});