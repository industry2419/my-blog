import { getCollection } from "astro:content";
import { findAlbum } from "@utils/album-scanner";
import { assignPostCovers } from "@utils/post-cover-pool";
import { postCoverConfig } from "@/config/postCoverConfig";

export interface PostCoverEntryLike {
	id: string;
	data: { image?: string };
}

/**
 * 构建期解析「文章 id → 相册封面」的分配表。
 * 关闭时直接返回空对象，不扫描相册、不查询文章集合（零额外开销）。
 */
export async function getPostCoverMap(): Promise<Record<string, string>> {
	const pool = postCoverConfig.pool;
	if (!pool.enable) return {};

	const albumId = pool.album.trim();
	if (!albumId) {
		console.warn(
			"[post-cover] pool.album is empty; album cover pool is skipped",
		);
		return {};
	}

	const album = findAlbum(albumId);
	if (!album) {
		console.warn(
			`[post-cover] album "${albumId}" was not found under public/images/albums; album cover pool is skipped`,
		);
		return {};
	}

	const posts = await getCollection("posts");
	return assignPostCovers(
		posts.map((post) => ({
			id: post.id,
			data: {
				image: post.data.image,
				published: post.data.published,
				publishedAt: post.data.publishedAt,
			},
		})),
		album.photos.map((photo) => photo.src),
	);
}

/** 单篇文章的封面：frontmatter image 优先，其次使用相册池分配结果。 */
export function resolvePostCover(
	entry: PostCoverEntryLike,
	coverMap: Readonly<Record<string, string>>,
): string {
	const explicit =
		typeof entry.data.image === "string" ? entry.data.image.trim() : "";
	return explicit || coverMap[entry.id] || "";
}
