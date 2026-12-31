import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
	Lesson,
	OneOff,
	PracticalCase,
	Quiz,
	ScamCase,
	Story,
	TrackContent,
} from "../content/types";

/** The real content in db.json, for the tests that check what users read. */
export const realContent = JSON.parse(
	readFileSync(resolve(process.cwd(), "db/db.json"), "utf8"),
) as {
	tracks: TrackContent[];
	lessons: Lesson[];
	quizzes: Quiz[];
	oneOffs: OneOff[];
	cases: PracticalCase[];
	scamCases: ScamCase[];
	stories: Story[];
};
