/**
 * 相册封面池的纯分配逻辑（不依赖 Astro、配置或文件系统，便于单测）。
 *
 * 规则：
 * 1. 文章自己在 frontmatter 写了 `image` 的，继续用自己的封面，并把它占用的图记为「已使用」；
 * 2. 其余文章按发布时间从早到晚（同日按文章 id），依次领取相册里还没被用过的照片；
 * 3. 同一张照片最多分配给一篇文章；照片用尽后，剩余文章保持无封面；
 * 4. 新发布的文章排在队尾，不会改变较早文章的分配结果。
 */

export interface PostCoverCandidate {
	id: string;
	data: {
		image?: string;
		published: Date;
		publishedAt?: Date;
	};
}

function safeDecode(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

/** 规范化用于「是否已使用」比较的图片引用：去首尾空白、查询串与哈希，统一斜杠。 */
export function normalizeCoverReference(value: unknown): string {
	if (typeof value !== "string") return "";
	const trimmed = value.trim();
	if (!trimmed) return "";
	const [pathname] = trimmed.split(/[?#]/);
	return safeDecode(pathname.replaceAll("\\", "/").trim());
}

function getTime(value: Date | undefined): number {
	return value instanceof Date ? value.getTime() : Number.NaN;
}

function compareCandidates(
	a: PostCoverCandidate,
	b: PostCoverCandidate,
): number {
	const calendar = getTime(a.data.published) - getTime(b.data.published);
	if (Number.isFinite(calendar) && calendar !== 0) return calendar;

	const instantA = getTime(a.data.publishedAt) || getTime(a.data.published);
	const instantB = getTime(b.data.publishedAt) || getTime(b.data.published);
	if (
		Number.isFinite(instantA) &&
		Number.isFinite(instantB) &&
		instantA !== instantB
	) {
		return instantA - instantB;
	}
	return a.id.localeCompare(b.id);
}

/**
 * 返回「文章 id → 相册照片路径」的分配表（只包含没有自带 image 的文章）。
 * 结果只取决于传入的文章与相册照片，因此同一份输入在本地预览与线上构建完全一致。
 */
export function assignPostCovers(
	posts: readonly PostCoverCandidate[],
	albumPhotos: readonly string[],
): Record<string, string> {
	const ordered = [...posts].sort(compareCandidates);

	const used = new Set<string>();
	for (const post of ordered) {
		const explicit = normalizeCoverReference(post.data.image);
		if (explicit) used.add(explicit);
	}

	const available: string[] = [];
	const seen = new Set<string>();
	for (const photo of albumPhotos) {
		const normalized = normalizeCoverReference(photo);
		if (!normalized || seen.has(normalized)) continue;
		seen.add(normalized);
		available.push(normalized);
	}

	const assigned: Record<string, string> = {};
	let cursor = 0;
	for (const post of ordered) {
		if (normalizeCoverReference(post.data.image)) continue;
		while (cursor < available.length && used.has(available[cursor]))
			cursor += 1;
		if (cursor >= available.length) break;
		const picked = available[cursor];
		used.add(picked);
		assigned[post.id] = picked;
		cursor += 1;
	}
	return assigned;
}
