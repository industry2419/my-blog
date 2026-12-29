import type { PostCoverConfig } from "@/types/postCoverConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 文章封面配置。
 *
 * pool（相册封面池）：
 * - 关闭（默认）时不扫描相册、不查询文章集合，封面完全由文章 frontmatter 的 image 决定，
 *   存量页面零变化；
 * - 开启后，没写 image 的文章会按发布时间从早到晚，依次从指定相册里领取一张还没被用过的
 *   照片当封面；文章自己写了 image 的图算「已使用」，且该文章仍用自己写的封面；
 * - 同一张照片只会被一篇文章领走；相册照片领完后，剩余文章保持无封面；
 * - 较新的文章排在队尾，新增文章不会改动旧文章的封面。
 */
export const postCoverConfig: PostCoverConfig = withUserConfig("postCover", {
	pool: {
		// 安全默认：关闭时不产生任何相册扫描与封面变化。
		enable: false,
		// 候选相册 ID：public/images/albums/<album>/
		album: "PostCovers",
	},
});
