import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

function source(relative: string): string {
	return readFileSync(join(packageRoot, relative), "utf8")
}

function docBlockBefore(text: string, signature: string): string {
	const index = text.indexOf(signature)
	assert.ok(index > 0, signature)
	const match = text.slice(0, index).match(/((?:[ \t]*\/\/\/.*\n)+)[ \t\n]*$/)
	assert.ok(match?.[1], signature)
	return match[1]
}

function tagText(block: string, tag: string): string {
	const parts: string[] = []
	let current = ""
	let buf: string[] = []
	const flush = () => {
		const text = buf.join(" ").replace(/\s+/g, " ").trim()
		if (current === tag && text) parts.push(text)
		buf = []
	}
	for (const line of block.split("\n")) {
		const text = line.replace(/^[ \t]*\/\/\/[ \t]?/, "").trim()
		if (!text) continue
		const matched = text.match(/^@(\w+)\b\s*(.*)$/)
		if (matched) {
			flush()
			current = matched[1] ?? ""
			buf = matched[2] ? [matched[2]] : []
		} else buf.push(text)
	}
	flush()
	return parts.join("\n")
}

describe("NatSpec", function () {
	it("Documents colorAttributeRGBValue's return as rgb(r,g,b)", function () {
		const block = docBlockBefore(source("contracts/utils/SVG.sol"), "function colorAttributeRGBValue(")
		const returned = tagText(block, "return")
		assert.ok(returned.includes("rgb(r,g,b)"), returned)
		assert.equal(returned.toLowerCase().includes("url"), false, returned)
	})

	it("Documents fromPackedColor's argument as a packed uint24 such as 0x835525", function () {
		const block = docBlockBefore(source("contracts/utils/SVG.sol"), "function fromPackedColor(")
		const param = tagText(block, "param")
		assert.match(param, /packed/i)
		assert.match(param, /uint24/)
		assert.match(param, /0x835525/)
		assert.equal(param.includes("ISVGTypes.Color"), false, param)
	})

	it("Documents colorAttribute as a leading-space fill, stop-color, or stroke attribute", function () {
		const block = docBlockBefore(source("contracts/utils/SVG.sol"), "function colorAttribute(")
		const notice = tagText(block, "notice")
		let cursor = 0
		for (const phrase of [
			"SVG color attribute",
			"ISVGTypes.ColorAttribute",
			" fill='value'",
			"Fill",
			" stop-color='value'",
			"Stop",
			" stroke='value'",
			"otherwise",
			"already formatted",
			"colorAttributeRGBValue",
			"colorAttributeURLValue",
		]) {
			const at = notice.indexOf(phrase, cursor)
			assert.ok(at >= 0, `${phrase} in: ${notice}`)
			cursor = at + phrase.length
		}
		assert.match(tagText(block, "dev"), /always starts with a space/)
		assert.equal(block.includes("ColorType"), false)
		assert.equal(block.includes("None"), false)
	})
})
