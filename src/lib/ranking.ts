import type { ProgressSnapshot } from "../stores/progress";
import { getJson } from "./api";
import type { Track } from "./tracks";

/** Translation keys under "ranking.animals". */
export const NICKNAME_ANIMALS = [
	"fox",
	"owl",
	"otter",
	"lynx",
	"heron",
	"badger",
	"dolphin",
	"falcon",
	"turtle",
	"squirrel",
	"wolf",
	"bee",
] as const;

export interface Nickname {
	animal: (typeof NICKNAME_ANIMALS)[number];
	number: number;
}

export interface RankedUser {
	id: string;
	track?: Track | null;
	progress?: Partial<
		Pick<ProgressSnapshot, "weekStart" | "weeklyXpByTrack" | "showRanking">
	>;
}

export interface RankingRow {
	position: number;
	nickname: Nickname;
	xp: number;
	isMe: boolean;
}

/** How many rows are shown before the user's own. */
export const RANKING_SIZE = 5;

/** The same made up name every time, with nothing that points to the person. */
export function nicknameFor(userId: string): Nickname {
	let hash = 7;
	for (const character of userId) {
		hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
	}
	return {
		animal: NICKNAME_ANIMALS[hash % NICKNAME_ANIMALS.length],
		number: (Math.floor(hash / NICKNAME_ANIMALS.length) % 90) + 10,
	};
}

/** The ranking is part of the Arena, and any other track can turn it on. */
export function seesRanking(choice: boolean | null, track: Track | null) {
	return choice ?? track === "arena";
}

/**
 * This week's ranking of one track. Only XP earned on that track during the
 * week counts, so arriving from another track starts at zero. People who
 * turned the ranking off are not in it. Equal XP shares a position.
 */
export function buildRanking(
	users: readonly RankedUser[],
	me: { id: string; xp: number },
	track: Track,
	weekStart: string,
): RankingRow[] {
	const others = users
		.filter(
			({ id, track: theirs, progress }) =>
				id !== me.id &&
				theirs === track &&
				progress?.weekStart === weekStart &&
				seesRanking(progress.showRanking ?? null, track),
		)
		.map(({ id, progress }) => ({
			id,
			xp: progress?.weeklyXpByTrack?.[track] ?? 0,
		}))
		.filter(({ xp }) => xp > 0);
	const rows = [...others, me]
		.sort((a, b) => b.xp - a.xp)
		.map(({ id, xp }, _index, sorted) => ({
			position: sorted.findIndex((other) => other.xp === xp) + 1,
			nickname: nicknameFor(id),
			xp,
			isMe: id === me.id,
		}));
	return rows.filter((row, index) => index < RANKING_SIZE || row.isMe);
}

export function fetchRankedUsers(): Promise<RankedUser[]> {
	return getJson<RankedUser[]>("/users");
}
