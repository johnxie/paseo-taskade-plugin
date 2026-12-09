import { describe, expect, it } from "vitest";
import { matchesQuery, openTaskRows, projectUrl, taskAttachmentText, toTaskRows, withoutProjectTitle } from "./format";

const tasks = [
  { id: "a", text: "Launch plan", parentId: null, completed: false },
  { id: "b", text: "Write the post", parentId: "a", completed: false },
  { id: "c", text: "Pick a date", parentId: "a", completed: true },
  { id: "d", text: "Book the venue", parentId: "c", completed: false },
  { id: "e", text: "  Orphan  ", parentId: "missing", completed: false },
];

describe("toTaskRows", () => {
  it("adds a depth from the parent chain and trims text", () => {
    expect(toTaskRows(tasks).map((row) => [row.id, row.depth, row.text])).toEqual([
      ["a", 0, "Launch plan"],
      ["b", 1, "Write the post"],
      ["c", 1, "Pick a date"],
      ["d", 2, "Book the venue"],
      ["e", 0, "Orphan"],
    ]);
  });

  it("treats missing fields as an open task with no text", () => {
    expect(toTaskRows([{ id: "x" }])).toEqual([{ id: "x", text: "", parentId: null, completed: false, depth: 0 }]);
  });
});

describe("openTaskRows", () => {
  it("hides completed tasks and the tasks below them", () => {
    expect(openTaskRows(toTaskRows(tasks)).map((row) => row.id)).toEqual(["a", "b", "e"]);
  });
});

describe("matchesQuery", () => {
  const [row] = toTaskRows(tasks);
  it("matches any part of the text without case", () => {
    expect(matchesQuery(row, "PLAN")).toBe(true);
    expect(matchesQuery(row, "budget")).toBe(false);
    expect(matchesQuery(row, "  ")).toBe(true);
  });
});

describe("taskAttachmentText", () => {
  it("lists the task, project, status, parent and link", () => {
    const [, child] = toTaskRows(tasks);
    expect(taskAttachmentText(child, "Roadmap", projectUrl("p1"), "Launch plan")).toBe(
      [
        "Taskade task: Write the post",
        "Project: Roadmap",
        "Status: Open",
        "Parent task: Launch plan",
        "Link: https://www.taskade.com/d/p1",
      ].join("\n"),
    );
  });
});

describe("withoutProjectTitle", () => {
  it("drops a single leading top-level row and moves its subtasks up", () => {
    const rows = toTaskRows([
      { id: "title", text: "Roadmap" },
      { id: "a", text: "Launch plan", parentId: "title" },
      { id: "b", text: "Write the post", parentId: "a" },
    ]);
    expect(withoutProjectTitle(rows)).toEqual([
      { id: "a", text: "Launch plan", parentId: null, completed: false, depth: 0 },
      { id: "b", text: "Write the post", parentId: "a", completed: false, depth: 1 },
    ]);
  });

  it("keeps the rows when there are several top-level rows", () => {
    const rows = toTaskRows(tasks);
    expect(withoutProjectTitle(rows)).toEqual(rows);
    expect(withoutProjectTitle([])).toEqual([]);
  });
});
