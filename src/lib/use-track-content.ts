import { fetchCases, fetchLessons, fetchTrack } from "./content-api";
import { AppError } from "./errors";
import { useAuth } from "./use-auth";
import { useLoad } from "./use-load";

/** The signed in user's track with its lessons and practical cases. */
export function useTrackContent() {
	const { user } = useAuth();
	return useLoad(async () => {
		const track = user.value?.track;
		if (!track) throw new AppError("contentNotFound");
		const [content, lessons, cases] = await Promise.all([
			fetchTrack(track),
			fetchLessons(track),
			fetchCases(track),
		]);
		return { content, lessons, cases };
	});
}
