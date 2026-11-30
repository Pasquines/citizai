import { describe, expect, it } from "vitest";
import { helpTasksFromBoard } from "./get-involved";

describe("get involved board", () => {
  it("reads open Help wanted cards in order and splits the skills line", () => {
    const tasks = helpTasksFromBoard({
      lists: [{ id: "l1", name: "Help wanted" }, { id: "l2", name: "Done" }],
      cards: [
        { id: "b", name: "Second", desc: "Plain summary", idList: "l1", pos: 2, shortUrl: "https://trello.com/c/b" },
        { id: "a", name: "First", desc: "Skills: Samoan\nRead translations.", idList: "l1", pos: 1, shortUrl: "https://trello.com/c/a" },
        { id: "c", name: "Finished", idList: "l2", pos: 1 },
        { id: "d", name: "Archived", idList: "l1", closed: true, pos: 3 },
      ],
    });
    expect(tasks.map(task => task.title)).toEqual(["First", "Second"]);
    expect(tasks[0]).toMatchObject({ skills: "Samoan", summary: "Read translations.", url: "https://trello.com/c/a" });
    expect(tasks[1]).toMatchObject({ skills: "", summary: "Plain summary" });
  });
  it("returns nothing when the list is missing", () => {
    expect(helpTasksFromBoard({ lists: [{ id: "x", name: "Ideas" }], cards: [] })).toEqual([]);
  });
});
