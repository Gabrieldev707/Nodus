import frozenConfig from 'file:///C:/Users/dluxa/Documents/Codex/Nodus/eslint.config.mjs';
const root='C:/Users/dluxa/Documents/Codex/Nodus';
export default [
  {ignores:['.tmp/**']},
  ...frozenConfig,
  {languageOptions:{parserOptions:{tsconfigRootDir:root}}},
];
