import { defineConfig } from 'tsdown'

export default defineConfig({
  exports: {
    devExports: true,
    customExports: (exports, { isPublish }) =>
      isPublish ? exports : { ...exports, './testing': './testing/index.ts' },
  },
})
