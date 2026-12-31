import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

/** Vieta a una cartella di importare da livelli che non le spettano. */
const layer = (files, forbidden, message) => ({
  files: [files],
  rules: {
    'no-restricted-imports': ['error', { patterns: [{ regex: forbidden, message }] }],
  },
})

export default tseslint.config(
  { ignores: ['dist', '.wrangler', '.superpowers', 'docs', 'src/server/worker-env.d.ts', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  reactHooks.configs.flat['recommended-latest'],
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }] } },
  { files: ['**/*.test.{ts,tsx}', '**/test-support.ts*', 'e2e/**'], rules: { '@typescript-eslint/no-non-null-assertion': 'off' } },

  // Livelli dell'applicazione
  layer('src/shared/**', '/(domain|server|client)/', 'shared non dipende da nessun altro livello'),
  layer('src/domain/**', '/(server|client)/', 'le regole del gioco dipendono solo da shared'),
  layer('src/server/**', '/client/', 'il server non conosce l’interfaccia'),
  layer('src/client/**', '/(domain|server)/', 'il client conosce solo shared'),

  // Atomic design: ogni livello usa solo i precedenti
  layer('src/client/components/atoms/**', '/(shared|domain|server|hooks|services|pages|molecules|organisms|templates)/', 'gli atomi non conoscono il gioco né i livelli superiori'),
  layer('src/client/components/molecules/**', '/(shared|domain|server|services|pages|organisms|templates)/', 'le molecole usano solo atomi e hook generici'),
  layer('src/client/components/organisms/**', '/(domain|server|services|pages|templates)/', 'gli organismi ricevono dati e callback, senza rete'),
  layer('src/client/components/templates/**', '/(shared|domain|server|hooks|services|pages|organisms)/', 'i template definiscono solo la disposizione'),
)
