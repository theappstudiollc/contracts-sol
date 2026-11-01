import eslintConfigPrettier from "eslint-config-prettier"
import tseslint from "typescript-eslint"

// Recommended typescript-eslint rules, then prettier so formatting rules stay off.
export default tseslint.config(...tseslint.configs.recommended, eslintConfigPrettier)
