/**
 * 文章封面池配置。值与默认配置见 src/config/postCoverConfig.ts。
 */

export interface PostCoverPoolConfig {
	/** 是否启用相册封面池：为没写 image 的文章从相册里自动抽取未使用过的照片当封面。 */
	enable: boolean;
	/** 候选相册 ID，对应 public/images/albums/<album>/ 的目录名。 */
	album: string;
}

export interface PostCoverConfig {
	pool: PostCoverPoolConfig;
}
