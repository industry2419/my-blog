import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	applyCoverDisplayPaths,
	assignPostCovers,
	normalizeCoverReference,
} from "../src/utils/post-cover-pool.ts";

const cover = (name) => `/images/albums/PostCovers/${name}.webp`;

const post = (id, published, extra = {}) => ({
	id,
	data: {
		published: new Date(published),
		...extra,
	},
});

describe("normalizeCoverReference", () => {
	it("去掉查询串与哈希并统一斜杠", () => {
		assert.equal(
			normalizeCoverReference("\\images\\albums\\PostCovers\\a.webp?v=1#top"),
			"/images/albums/PostCovers/a.webp",
		);
		assert.equal(normalizeCoverReference("  "), "");
		assert.equal(normalizeCoverReference(undefined), "");
	});
});

describe("assignPostCovers", () => {
	it("没写 image 的文章按发布时间从早到晚领取相册照片", () => {
		const assigned = assignPostCovers(
			[post("newer", "2026-01-03"), post("older", "2026-01-01")],
			[cover("first"), cover("second")],
		);
		assert.deepEqual(assigned, {
			older: cover("first"),
			newer: cover("second"),
		});
	});

	it("同一天发布的文章按 id 稳定排序", () => {
		const assigned = assignPostCovers(
			[post("z-post", "2026-01-01"), post("a-post", "2026-01-01")],
			[cover("first"), cover("second")],
		);
		assert.deepEqual(assigned, {
			"a-post": cover("first"),
			"z-post": cover("second"),
		});
	});

	it("保留文章自己写的 image，并把那张相册照片记为已使用", () => {
		const explicit = cover("kaguya");
		const assigned = assignPostCovers(
			[
				post("hello", "2026-01-01", { image: explicit }),
				post("later", "2026-01-02"),
			],
			[explicit, cover("unused")],
		);
		assert.deepEqual(assigned, { later: cover("unused") });
	});

	it("显式引用带查询串或反斜杠时同样能识别为已使用", () => {
		const assigned = assignPostCovers(
			[
				post("hello", "2026-01-01", { image: `${cover("kaguya")}?v=2` }),
				post("later", "2026-01-02"),
			],
			[`\\images\\albums\\PostCovers\\kaguya.webp`, cover("unused")],
		);
		assert.deepEqual(assigned, { later: cover("unused") });
	});

	it("同一张照片不会被重复分配，照片用完后剩余文章保持无封面", () => {
		const assigned = assignPostCovers(
			[
				post("p1", "2026-01-01"),
				post("p2", "2026-01-02"),
				post("p3", "2026-01-03"),
			],
			[cover("only-one"), cover("only-one"), ""],
		);
		assert.deepEqual(assigned, { p1: cover("only-one") });
	});

	it("新增更晚发布的文章不会改动旧文章已经领到的封面", () => {
		const photos = [cover("first"), cover("second"), cover("third")];
		const before = assignPostCovers(
			[post("p1", "2026-01-01"), post("p2", "2026-01-02")],
			photos,
		);
		const after = assignPostCovers(
			[
				post("p1", "2026-01-01"),
				post("p2", "2026-01-02"),
				post("p3", "2026-01-03"),
			],
			photos,
		);
		assert.equal(after.p1, before.p1);
		assert.equal(after.p2, before.p2);
		assert.equal(after.p3, cover("third"));
	});
});

describe("applyCoverDisplayPaths", () => {
	const derivative = (name) => `/assets/albums/PostCovers/${name}.webp`;

	it("有衍生图时改用衍生图，缺失时回退原图", () => {
		const assigned = { p1: cover("with-derived"), p2: cover("no-derived") };
		const photos = [
			{ src: cover("with-derived"), thumbnail: derivative("with-derived") },
			{ src: cover("no-derived") },
		];
		assert.deepEqual(applyCoverDisplayPaths(assigned, photos), {
			p1: derivative("with-derived"),
			p2: cover("no-derived"),
		});
	});

	it("分配表里出现相册之外的地址时原样保留", () => {
		assert.deepEqual(
			applyCoverDisplayPaths({ p1: "/images/covers/manual.webp" }, []),
			{ p1: "/images/covers/manual.webp" },
		);
	});
});
