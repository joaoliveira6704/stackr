import { describe, expect, it } from "vitest";
import {
	buildRanking,
	nicknameFor,
	RANKING_SIZE,
	type RankedUser,
	seesRanking,
} from "./ranking";

const WEEK = "2026-12-28";

function arenaUser(
	id: string,
	xp: number,
	progress: RankedUser["progress"] = {},
): RankedUser {
	return {
		id,
		track: "arena",
		progress: { weekStart: WEEK, weeklyXpByTrack: { arena: xp }, ...progress },
	};
}

function ranking(users: RankedUser[], myXp: number) {
	return buildRanking(users, { id: "me", xp: myXp }, "arena", WEEK);
}

describe("buildRanking", () => {
	it("orders people by the XP of the week", () => {
		const rows = ranking([arenaUser("a", 30), arenaUser("b", 90)], 50);

		expect(rows.map((row) => row.xp)).toEqual([90, 50, 30]);
		expect(rows.map((row) => row.isMe)).toEqual([false, true, false]);
	});

	it("shares a position between people with the same XP", () => {
		const rows = ranking([arenaUser("a", 50), arenaUser("b", 20)], 50);

		expect(rows.map((row) => row.position)).toEqual([1, 1, 3]);
	});

	it("leaves out last week, other tracks and people who opted out", () => {
		const rows = ranking(
			[
				arenaUser("old", 90, { weekStart: "2026-12-21" }),
				{ ...arenaUser("moved", 90), track: "strategist" },
				arenaUser("hidden", 90, { showRanking: false }),
				arenaUser("idle", 0),
				{ id: "new", track: "arena" },
			],
			10,
		);

		expect(rows).toHaveLength(1);
	});

	it("always shows the user, even below the top of the list", () => {
		const users = Array.from({ length: 8 }, (_, index) =>
			arenaUser(`u${index}`, 100 + index),
		);
		const rows = ranking(users, 0);

		expect(rows).toHaveLength(RANKING_SIZE + 1);
		expect(rows.at(-1)).toMatchObject({ isMe: true, position: 9 });
	});
});

describe("seesRanking", () => {
	it("is on by default only in the Arena, and the user can change it", () => {
		expect(seesRanking(null, "arena")).toBe(true);
		expect(seesRanking(null, "foundation")).toBe(false);
		expect(seesRanking(true, "foundation")).toBe(true);
		expect(seesRanking(false, "arena")).toBe(false);
	});
});

describe("nicknameFor", () => {
	it("gives the same person the same name every time", () => {
		expect(nicknameFor("abc")).toEqual(nicknameFor("abc"));
	});
});
