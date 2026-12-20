Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- `safeParse` at every trust boundary (request body, form, env, webhook, `JSON.parse`); `parse` only where a throw is the intended result.
- `z.coerce.boolean()` is `Boolean(input)`: `"false"` becomes `true`. For strings use `z.stringbool()` (Zod 4) or an explicit enum transform. Verified, Zod 4 docs.
- `.optional()` accepts `undefined`, not `""`: empty form fields need a preprocess or `.or(z.literal(''))`.
- Cross-field `refine` / `superRefine` needs `path`, or the error lands on the root and the form shows nothing.
- `.partial()` for update schemas is a trap when update rules differ from create rules: write the update schema.
- Forms need `z.input<typeof S>`, not `z.infer` (output), when the schema has defaults, coercion or transforms.
- `refine` after `transform` sees the transformed value.
- Validate env once at module load and export the parsed object; never read `process.env` elsewhere.
- Recursive types: `z.lazy` with an explicit type annotation.
- Zod 4: string formats are top-level (`z.email()`, `z.uuid()`, `z.iso.date()`); `z.string().email()` still works but is deprecated. Verified, Zod 4 source.
- Zod 4: customise errors with the `error` param (`z.string().min(5, { error: 'Too short' })` or a string); `message` is deprecated, kept for Zod 3 compatibility. Verified, Zod 4 source.
- Zod 3 and 4 may both be installed (`zod/v4`, `zod/v3` subpaths): check which import the file uses before applying either API.
- Do not trust a client-side schema alone: run the same schema on the server.

## Deep files
None. Library API questions go to Context7.
