# tree-sitter-ahoy

Tree-sitter grammar and editor queries for the
[Ahoy programming language](https://github.com/ahoy-lang/ahoy).

Used by the [Zed extension](https://github.com/ahoy-lang/zed-ahoy), VS Code
highlighting, and any editor that consumes a tree-sitter grammar. The grammar
is generated from [`grammar.js`](grammar.js); `src/` is checked in so editors
can build without the tree-sitter CLI.

## Features

The grammar parses the current Ahoy surface, including:

- Programs, namespaced and plain imports, constants, and grouped constants
  (`(A = 1, B, C = 3)::int = 2`)
- Functions with typed/default/grouped parameters, receivers and methods,
  contracts, aliases, and distinct types
- Lambdas, function values, pipe calls (`print|"hi"|`), and method calls
- Variables, walrus declarations, grouped local declarations, and tuple
  assignment
- Structs, enums, sums, arrays, dictionaries, and typed object literals
- Runtime `if`/`elif`/`else` and compile-time `#if`/`elif`/`else` with the
  shared `$` terminator
- `loop` forms: `while`, `until`, `i:a to b`, `element in array`,
  `key,value in dict`, counter loops, and forever loops
- `switch`/`match`, `guard ... else`, `defer`, `unsafe`, `static`, `assert`,
  `halt`, and `next`
- Task spawn (`ahoy f(args)`), symbol arithmetic/bitwise operators, ternaries,
  and unique access
- `? line` comments and `/? ... ?/` block comments

Queries are provided for highlights, locals, outline, tags, and injections.

## Installation

### npm

```bash
npm install tree-sitter-ahoy
```

### From source

```bash
git clone https://github.com/ahoy-lang/tree-sitter-ahoy
cd tree-sitter-ahoy
npm install
npm run generate
```

## Usage

### Node.js

```javascript
const Parser = require('tree-sitter');
const Ahoy = require('tree-sitter-ahoy');

const parser = new Parser();
parser.setLanguage(Ahoy);

const sourceCode = `
x: 42
ahoy|"Hello, World!\\n"|
`;

const tree = parser.parse(sourceCode);
console.log(tree.rootNode.toString());
```

### CLI

```bash
# Parse a file
tree-sitter parse example.ahoy

# Run the corpus tests
tree-sitter test

# Regenerate the parser after editing grammar.js
tree-sitter generate

# Build the WASM grammar used by web/playground integrations
tree-sitter build --wasm
```

## Development

### Testing

```bash
npm test
```

The corpus in `test/corpus/` covers programs, imports, declarations, control
flow, expressions, and current syntax such as `if`/`#if` and grouped
constants. Add a corpus case with every grammar change.

### Regenerating the parser

After modifying `grammar.js` or the queries:

```bash
npm run generate          # src/grammar.json, src/node-types.json, src/parser.c
npm test                  # corpus
tree-sitter build --wasm  # tree-sitter-ahoy.wasm
```

Commit the generated files together with `grammar.js`; the Zed extension and
editor integrations consume the checked-in artefacts.

### Structure

```text
tree-sitter-ahoy/
├── grammar.js              # Grammar definition
├── tree-sitter.json        # Grammar metadata (scope, file types)
├── src/                    # Generated parser (C)
├── bindings/               # Language bindings (C, Node.js)
├── queries/
│   ├── highlights.scm
│   ├── locals.scm
│   ├── outline.scm
│   ├── tags.scm
│   └── injections.scm
├── test/corpus/            # Corpus tests
└── tree-sitter-ahoy.wasm   # Prebuilt WASM grammar
```

## Releases

Tags use the shared Ahoy dev scheme (`dev-YYYY-MM`, with `a`/`b` suffixes for
same-month fixes). `dev-2026-12` is the current release.

## Contributing

Contributions are welcome. Please run `npm test` and include a corpus case
with grammar or query changes.

## License

MIT

## Related

- [Ahoy compiler](https://github.com/ahoy-lang/ahoy)
- [Ahoy LSP](https://github.com/ahoy-lang/ahoy-lsp)
- [Tree-sitter documentation](https://tree-sitter.github.io/tree-sitter/)
