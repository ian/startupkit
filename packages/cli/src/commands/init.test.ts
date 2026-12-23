import { describe, expect, it } from "vitest"
import {
	buildDegitSource,
	DEFAULT_TEMPLATE_SOURCE,
	resolveDestDir,
	slugify
} from "./init.js"

describe("init command - unit tests", () => {
	describe("slugify", () => {
		it("converts spaces to dashes", () => {
			expect(slugify("My Project Name")).toBe("my-project-name")
		})

		it("converts underscores to dashes", () => {
			expect(slugify("my_project_name")).toBe("my-project-name")
		})

		it("removes special characters", () => {
			expect(slugify("My Project!@#$%")).toBe("my-project")
		})

		it("lowercases everything", () => {
			expect(slugify("UPPERCASE")).toBe("uppercase")
		})

		it("collapses consecutive dashes and trims edges", () => {
			expect(slugify("-my---project-")).toBe("my-project")
		})
	})

	describe("buildDegitSource", () => {
		it("returns the default repo unchanged", () => {
			expect(buildDegitSource(DEFAULT_TEMPLATE_SOURCE)).toBe(
				"ian/startupkit/templates/repo"
			)
		})

		it("appends templates/repo to a bare repo", () => {
			expect(buildDegitSource("user/repo")).toBe("user/repo/templates/repo")
		})

		it("keeps the branch when given user/repo#branch", () => {
			expect(buildDegitSource("user/repo#main")).toBe(
				"user/repo/templates/repo#main"
			)
		})

		it("passes through a full source with branch", () => {
			expect(buildDegitSource("user/repo/templates/repo#develop")).toBe(
				"user/repo/templates/repo#develop"
			)
		})
	})

	describe("resolveDestDir", () => {
		const cwd = "/home/user/projects"

		it("uses --dir when provided", () => {
			expect(resolveDestDir({ dir: "custom", name: "ignored", cwd })).toBe(
				"/home/user/projects/custom"
			)
		})

		it("defaults to the slugified name", () => {
			expect(resolveDestDir({ name: "My App", cwd })).toBe(
				"/home/user/projects/my-app"
			)
		})
	})
})
