import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

function readText(relative: string): string {
	return readFileSync(join(packageRoot, relative), "utf8")
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value)
}

function detectorsOf(value: unknown): string[] {
	if (typeof value === "string")
		return value
			.split(",")
			.map((item) => item.trim())
			.filter(Boolean)
	assert.ok(Array.isArray(value) && value.every((item) => typeof item === "string"))
	return value.map((item) => item.trim()).filter(Boolean)
}

function solidityFiles(directory: string): string[] {
	const found: string[] = []
	const walk = (absoluteDir: string) => {
		for (const name of readdirSync(absoluteDir)) {
			if (name === "node_modules" || name === "artifacts" || name === "cache" || name === ".git") continue
			const absolute = join(absoluteDir, name)
			if (statSync(absolute).isDirectory()) walk(absolute)
			else if (name.endsWith(".sol")) found.push(absolute)
		}
	}
	walk(directory)
	return found
}

describe("Slither policy", function () {
	it("Excludes only listed detectors and does not set a fail_on override", function () {
		const parsed: unknown = JSON.parse(readText("slither.config.json"))
		assert.ok(isRecord(parsed))
		assert.deepEqual(Object.keys(parsed).sort(), ["detectors_to_exclude", "filter_paths", "skip_clean"])
		assert.equal(parsed.filter_paths, "node_modules")
		assert.equal(parsed.skip_clean, true)
		assert.equal("fail_on" in parsed, false)
		for (const key of Object.keys(parsed)) assert.equal(key.startsWith("exclude"), false, key)

		const detectors = detectorsOf(parsed.detectors_to_exclude)
		assert.ok(detectors.includes("pragma"))
		const lines = readText("LINT-EXCEPTIONS.md").split("\n")
		for (const detector of detectors) {
			const line = lines.find((item) => item.startsWith(`${detector}:`))
			assert.ok(line, detector)
			assert.ok(line.slice(detector.length + 1).trim().length > 0, detector)
		}
	})

	it("Records each line-level Slither exception above the line, with one detector and a file", function () {
		const exceptions = readText("LINT-EXCEPTIONS.md").split("\n")
		for (const absolute of solidityFiles(join(packageRoot, "contracts"))) {
			const relative = absolute
				.slice(packageRoot.length + 1)
				.split("\\")
				.join("/")
			const lines = readFileSync(absolute, "utf8").split("\n")
			for (let index = 0; index < lines.length; index++) {
				const line = lines[index] ?? ""
				if (!line.includes("slither-disable")) continue
				const matched = line.match(/^\s*\/\/\s*slither-disable-next-line\s+([A-Za-z0-9-]+)\s*$/)
				assert.ok(matched?.[1], `${relative}:${index + 1}`)
				const next = lines[index + 1]
				assert.ok(next !== undefined && next.trim() !== "" && !next.trim().startsWith("//"), relative)
				assert.ok(!next.trim().startsWith("/*") && !next.trim().startsWith("*"), relative)
				const detector = matched[1]
				const recorded = exceptions.some((item) => item.startsWith(`${detector}:`) && item.includes(relative))
				assert.ok(recorded, `${detector} ${relative}`)
			}
		}
	})

	it("Does not ship a Slither triage database", function () {
		const walk = (directory: string) => {
			for (const name of readdirSync(directory)) {
				if (name === "node_modules" || name === "artifacts" || name === "cache" || name === ".git") continue
				const absolute = join(directory, name)
				assert.notEqual(name, "slither.db.json", absolute)
				if (statSync(absolute).isDirectory()) walk(absolute)
			}
		}
		walk(packageRoot)
	})
})
