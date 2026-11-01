import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

// Frozen from the sprint base. Acceptance allows only version 1.0.0, the files
// list, and the pedantic Slither script, so verify's order and the build
// scripts stay free of lint, format, Slither, and test steps.
const releasePackage = {
	name: "@theappstudio/solidity",
	version: "1.0.0",
	type: "module",
	description: "Solidity-based libraries for supporting ERC-721 and ERC-1155 smart contracts",
	keywords: ["solidity", "onchain", "svg"],
	homepage: "https://github.com/theappstudiollc/contracts-sol#readme",
	bugs: {
		url: "https://github.com/theappstudiollc/contracts-sol/issues",
	},
	license: "MIT",
	author: "DS Mitchell",
	files: ["contracts/utils", "contracts/interfaces"],
	repository: {
		type: "git",
		url: "git+https://github.com/theappstudiollc/contracts-sol.git",
	},
	scripts: {
		coverage: "hardhat test --coverage",
		build: "hardhat compile",
		test: "hardhat test",
		clean: "hardhat clean",
		typecheck: "tsc --noEmit",
		lint: 'eslint --max-warnings 0 test hardhat.config.ts && solhint --max-warnings 0 "contracts/**/*.sol"',
		format: "prettier --write .",
		"format:check": "prettier --check .",
		slither: "slither . --fail-pedantic",
		verify: "yarn typecheck && yarn lint && yarn format:check && yarn slither && yarn test",
	},
	peerDependencies: {
		"@openzeppelin/contracts": "^5.6.1",
	},
	devDependencies: {
		"@nomicfoundation/hardhat-network-helpers": "^3.0.0",
		"@nomicfoundation/hardhat-node-test-runner": "^3.0.0",
		"@nomicfoundation/hardhat-viem": "^3.0.4",
		"@nomicfoundation/hardhat-viem-assertions": "^3.0.5",
		"@openzeppelin/contracts": "5.6.1",
		"@types/node": "^20.10.0",
		eslint: "^10.13.0",
		"eslint-config-prettier": "^9.0.0",
		hardhat: "^3.8.0",
		jiti: "^2.7.0",
		prettier: "^3.9.10",
		"prettier-plugin-solidity": "^2.4.1",
		solhint: "^6.2.5",
		typescript: "^5.9.3",
		"typescript-eslint": "^8.72.0",
		viem: "^2.47.6",
	},
}

function readJson(relative: string): unknown {
	return JSON.parse(readFileSync(join(packageRoot, relative), "utf8"))
}

function filesUnder(relativeDir: string): string[] {
	const found: string[] = []
	const walk = (absoluteDir: string, current: string) => {
		for (const name of readdirSync(absoluteDir)) {
			const absolute = join(absoluteDir, name)
			const relative = `${current}/${name}`
			if (statSync(absolute).isDirectory()) walk(absolute, relative)
			else found.push(relative)
		}
	}
	walk(join(packageRoot, relativeDir), relativeDir)
	return found
}

function isPackResult(value: unknown): value is { files: { path: string }[] } {
	if (typeof value !== "object" || value === null || !("files" in value)) return false
	const { files } = value
	return (
		Array.isArray(files) &&
		files.every((file) => typeof file === "object" && file !== null && "path" in file && typeof file.path === "string")
	)
}

describe("Package publish", function () {
	it("Publishes 1.0.0 by changing only the version, the files list, and the pedantic Slither script", function () {
		assert.deepEqual(readJson("package.json"), releasePackage)
	})

	it("Packs utils and interfaces, plus the readme, license, and manifest, and leaves the mocks out", function () {
		const result = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
			cwd: packageRoot,
			encoding: "utf8",
		})
		assert.equal(result.status, 0, result.stderr)
		const stdout = result.stdout
		const start = stdout.indexOf("[")
		const end = stdout.lastIndexOf("]")
		assert.ok(start >= 0 && end > start, stdout)
		const parsed: unknown = JSON.parse(stdout.slice(start, end + 1))
		assert.ok(Array.isArray(parsed) && isPackResult(parsed[0]), stdout)
		const packed = parsed[0].files.map((file) => file.path.split("\\").join("/")).sort()
		const expected = [
			...filesUnder("contracts/utils"),
			...filesUnder("contracts/interfaces"),
			"README.md",
			"LICENSE",
			"package.json",
		].sort()
		assert.ok(expected.length > 5)
		assert.deepEqual(packed, expected)
		assert.equal(
			packed.some((path) => path.includes("contracts/mocks")),
			false,
		)
	})
})
