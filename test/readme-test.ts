import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

function readme(): string {
	return readFileSync(join(packageRoot, "README.md"), "utf8")
}

function paragraphs(text: string): string[] {
	return text.split(/\n\s*\n/)
}

function publishedSolidity(): string[] {
	const found: string[] = []
	const walk = (absoluteDir: string, current: string) => {
		for (const name of readdirSync(absoluteDir)) {
			const absolute = join(absoluteDir, name)
			const relative = `${current}/${name}`
			if (statSync(absolute).isDirectory()) walk(absolute, relative)
			else if (name.endsWith(".sol")) found.push(relative)
		}
	}
	for (const directory of ["contracts/utils", "contracts/interfaces"]) {
		walk(join(packageRoot, directory), directory)
	}
	return found
}

function descriptionFromCode(source: string): string {
	const title = source.match(/@title\s+([^\n]+)/)
	if (title?.[1]) return title[1].trim()
	const dev = source.match(/@dev\s+([^\n]+)/)
	assert.ok(dev?.[1], "published file has no NatSpec description")
	return dev[1].trim()
}

describe("README", function () {
	it("Describes the library as Solidity support for ERC-721 and ERC-1155", function () {
		const text = readme()
		assert.match(text, /Solidity/)
		assert.match(text, /ERC-721/)
		assert.match(text, /ERC-1155/)
	})

	it("States version 1.0.0 and does not keep the pre-release warning", function () {
		const text = readme()
		assert.match(text, /1\.0\.0/)
		assert.equal(text.includes("0.9.9"), false)
		assert.equal(/may change before the 1\.0\.0 release/i.test(text), false)
	})

	it("Shows how to install the package with npm and with Yarn", function () {
		const text = readme()
		assert.match(text, /npm\s+(install|i)\b[\s\S]{0,120}@theappstudio\/solidity/)
		assert.match(text, /yarn\s+add\b[\s\S]{0,120}@theappstudio\/solidity/)
	})

	it("Names the OpenZeppelin 5.6.1 peer dependency the consuming project installs", function () {
		const paragraph = paragraphs(readme()).find((item) => /peer dependency/i.test(item))
		assert.ok(paragraph)
		assert.match(paragraph, /@openzeppelin\/contracts/)
		assert.match(paragraph, /\^5\.6\.1/)
		assert.match(paragraph, /install/i)
	})

	it("Lists every published Solidity file with the description taken from its code", function () {
		const text = readme()
		const files = publishedSolidity()
		assert.ok(files.length >= 9)
		for (const relative of files) {
			const description = descriptionFromCode(readFileSync(join(packageRoot, relative), "utf8"))
			assert.ok(text.includes(relative), relative)
			assert.ok(text.includes(description), `${relative}: ${description}`)
		}
	})

	it("Shows a named SVG import and does not use a global package import", function () {
		const text = readme()
		assert.match(text, /import\s*\{\s*SVG\s*\}\s*from\s*["']@theappstudio\/solidity\/contracts\/utils\/SVG\.sol["']/)
		assert.equal(/^\s*import\s+["']@theappstudio\/solidity\//m.test(text), false)
	})

	it("Notes the Solidity ^0.8.24 pragma", function () {
		const text = readme()
		assert.match(text, /pragma/i)
		assert.match(text, /\^0\.8\.24/)
	})

	it("Says the test mocks are not part of the package and does not point at a mock", function () {
		const text = readme()
		assert.match(text, /mocks are not part of the package/i)
		assert.equal(text.includes("contracts/mocks"), false)
		assert.equal(text.includes("SubscribableServiceMock"), false)
		assert.equal(/Mock\.sol/.test(text), false)
	})

	it("Explains that yarn verify runs typecheck, lint, format check, Slither, and the tests", function () {
		const paragraph = paragraphs(readme()).find((item) => item.includes("yarn verify"))
		assert.ok(paragraph)
		const lower = paragraph.toLowerCase()
		let cursor = 0
		for (const step of ["typecheck", "lint", "format", "slither", "test"]) {
			const at = lower.indexOf(step, cursor)
			assert.ok(at >= 0, step)
			cursor = at + step.length
		}
	})

	it("Says Slither 0.11.6 must be on the PATH and the devcontainer provides it", function () {
		const paragraph = paragraphs(readme()).find(
			(item) => /0\.11\.6/.test(item) && /PATH/.test(item) && /\.devcontainer/.test(item),
		)
		assert.ok(paragraph)
	})

	it("Explains that Slither exceptions go in the Slither config or in a commented line-level disable", function () {
		const paragraph = paragraphs(readme()).find(
			(item) => item.includes("slither.config.json") && item.includes("slither-disable-next-line"),
		)
		assert.ok(paragraph)
		assert.match(paragraph, /detector/i)
		assert.match(paragraph, /pragma/)
	})

	it("Names the MIT license", function () {
		assert.match(readme(), /MIT license|license[^\n]{0,40}MIT/i)
	})

	it("Names only package paths and imported symbols that exist in the code", function () {
		const text = readme()
		const pathPattern =
			/@theappstudio\/solidity\/(contracts\/[A-Za-z0-9_./-]+\.sol)|(?<![\w./-])contracts\/(?:utils|interfaces)\/[A-Za-z0-9_./-]+\.sol/g
		const paths = new Set<string>()
		for (const match of text.matchAll(pathPattern)) {
			const relative = match[1] ?? match[0]
			assert.equal(relative.includes("/mocks/"), false, relative)
			assert.ok(existsSync(join(packageRoot, relative)), relative)
			paths.add(relative)
		}
		assert.ok(paths.size > 0)

		const namedImport =
			/import\s*\{([^}]+)\}\s*from\s*["'](@theappstudio\/solidity\/contracts\/[^"']+\.sol|contracts\/[^"']+\.sol)["']/g
		for (const match of text.matchAll(namedImport)) {
			const specifier = match[2]
			assert.ok(specifier)
			const relative = specifier.startsWith("@theappstudio/solidity/")
				? specifier.slice("@theappstudio/solidity/".length)
				: specifier
			assert.equal(relative.includes("/mocks/"), false, relative)
			const sourcePath = join(packageRoot, relative)
			assert.ok(existsSync(sourcePath), relative)
			const source = readFileSync(sourcePath, "utf8")
			for (const imported of (match[1] ?? "").split(",")) {
				const name = imported.split(/\s+as\s+/)[0]?.trim()
				assert.ok(name, imported)
				assert.match(source, new RegExp(`\\b(?:contract|library|interface|error|struct|enum|function)\\s+${name}\\b`))
			}
		}
	})
})
