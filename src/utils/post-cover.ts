import { getCollection } from "astro:content";
import { findAlbum } from "@utils/album-scanner";
import {
	applyCoverDisplayPaths,
	assignPostCovers,
} from "@utils/post-cover-pool";
import { postCoverConfig } from "@/config/postCoverConfig";

export interface PostCoverEntryLike {
	id: string;
	data: { image?: string };
}

/** 同一份分配结果的两套地址：列表卡片用压缩衍生图，文章页用原图。 */
export interface PostCoverMaps {
	/** 相册原图地址：文章详情封面、OG 图用，保证大图清晰度。 */
	full: Record<string, string>;
	/** 相册衍生图地址（缺失时回退原图）：列表卡片用，避免下载原始大图。 */
	card: Record<string, string>;
}

const EMPTY_MAPS: PostCoverMaps = { full: {}, card: {} };

/**
 * 构建期解析「文章 id → 相册封面」的分配表。
 * 关闭时直接返回空对象，不扫描相册、不查询文章集合（零额外开销）。
 */
export async function getPostCoverMaps(): Promise<PostCoverMaps> {
	const pool = postCoverConfig.pool;
	if (!pool.enable) return EMPTY_MAPS;

	const albumId = pool.album.trim();
	if (!albumId) {
		console.warn(
			"[post-cover] pool.album is empty; album cover pool is skipped",
		);
		return EMPTY_MAPS;
	}

	const album = findAlbum(albumId);
	if (!album) {
		console.warn(
			`[post-cover] album "${albumId}" was not found under public/images/albums; album cover pool is skipped`,
		);
		return EMPTY_MAPS;
	}

	const posts = await getCollection("posts");
	const candidates = posts.map((post) => ({
		id: post.id,
		data: {
			image: post.data.image,
			published: post.data.published,
			publishedAt: post.data.publishedAt,
		},
	}));

	// 「是否已被占用」永远按相册原图判定：前端文章可能直接写原图地址，
	// 若改用衍生图参与分配，同一张照片会被再分配一次。
	const full = assignPostCovers(
		candidates,
		album.photos.map((photo) => photo.src),
	);
	const card = applyCoverDisplayPaths(full, album.photos);

	return { full, card };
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
