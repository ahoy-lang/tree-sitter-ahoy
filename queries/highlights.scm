; Fallback: every identifier is a variable until a more specific rule below
; (function, type, property, parameter, constant, ...) overrides it.
(identifier) @variable

; Keywords
[
  "if"
  "then"
  "elif"
  "else"
  "guard"
  "loop"
  "while"
  "until"
  "switch"
  "import"
  "struct"
  "enum"
  "alias"
  "distinct"
  "contract"
  "view"
  "program"
  "return"
  "do"
  "to"
  "in"
  "on"
  "type"
  "fn"
  "assert"
  "defer"
  "unsafe"
  "static"
] @keyword

; Compile-time `#if` is two grammar tokens; highlight the phase marker
(compile_if_statement "#" @preproc)

; Control flow statement keywords
(halt_statement) @keyword
(next_statement) @keyword

; Contextual empty if-arm: `if C pass else ...`
(if_statement
  empty: (identifier) @keyword)

; Task spawn: `ahoy f(args)` and `r: ahoy f(args)`
(spawn_statement "ahoy" @keyword)
(spawn_expression "ahoy" @keyword)

; Function calls
(call_expression
  function: (identifier) @function)

(pipe_call_expression
  function: (identifier) @function)

; Method calls
(method_call
  method: (identifier) @function)

(pipe_method_call
  method: (identifier) @function)

; Function definitions
(function_declaration
  name: (identifier) @function)

(function_declaration
  method_name: (identifier) @function)

(function_declaration
  type_name: (identifier) @type)

; Built-in functions
(call_expression
  function: (identifier) @function.builtin
  (#match? @function.builtin "^(ahoy|ahoyf|print|printf|sprintf|sahoyf|log|panic)$"))

(pipe_call_expression
  function: (identifier) @function.builtin
  (#match? @function.builtin "^(ahoy|ahoyf|print|printf|sprintf|sahoyf|log|panic)$"))

; `ahoy("...")` print shorthand: `ahoy` is a keyword token, not an identifier.
(call_expression
  function: "ahoy" @function.builtin)

; Types
(type) @type
; The blanket `(identifier) @variable` fallback also matches the name
; inside a type node (Vector3, Texture2D, user structs). Capturing that
; identifier directly as @type is more specific, so imported/C type names
; keep the type colour instead of falling back to variable text.
(type (identifier) @type)
(pointer_type (identifier) @type)
(primitive_type) @type.builtin

; Variables
(parameter
  name: (identifier) @variable.parameter)

(grouped_parameter
  name: (identifier) @variable.parameter)

(variable_declaration
  name: (identifier) @variable)

(grouped_local_declaration
  name: (identifier) @variable)

(static_declaration
  name: (identifier) @variable)

(walrus_declaration
  name: (identifier) @variable)

(named_argument
  name: (identifier) @variable.parameter)

(constant_declaration
  name: (identifier) @constant)

(grouped_constant_declaration
  name: (identifier) @constant)

(alias_declaration
  name: (identifier) @type)

(distinct_declaration
  name: (identifier) @type)

(contract_declaration
  name: (identifier) @type)

(contract_method
  name: (identifier) @function.method)

(view_type "view" @type.builtin)

(struct_declaration
  name: (identifier) @type)

(struct_field
  name: (identifier) @property)

(enum_declaration
  name: (identifier) @type)

(sum_declaration
  (sum_keyword) @keyword
  name: (identifier) @type)

(enum_member
  name: (identifier) @constant)

; Sum type variants
(sum_variant
  name: (identifier) @constructor)

(sum_variant
  (sum_field
    name: (identifier) @property))

; Loop bindings
(loop_statement
  variable: (identifier) @variable)

(loop_statement
  element: (identifier) @variable)

(loop_statement
  key: (identifier) @variable)

(loop_statement
  value: (identifier) @variable)

; Switch patterns
(case_value
  (identifier) @constant)

; `_` discard / default switch arm
(discard) @variable.special

; Operators
[
  "is"
  "and"
  "or"
  "not"
  "in"
  "&"
  "|"
  "~"
  "!"
  "<<"
  ">>"
  "+"
  "-"
  "*"
  "/"
  "%"
  "**"
  ">"
  "<"
  ">="
  "<="
  "??"
  "="
  "+="
  "-="
  "*="
  "/="
  "%="
  "->"
  "&"
  "^"
] @operator

; Function declaration marker
["@"] @keyword.function

; Punctuation

[
  ":"
  "::"
  ","
  "|"
  "$"
  "#"
] @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
  "["
  "]"
  "<"
  ">"
] @punctuation.bracket

; Literals

(string) @string
; F-strings: literal segments stay string-coloured, while each {expr}
; interpolation parses as a normal expression. Identifiers inside resolve
; through the fallback `(identifier) @variable` rule, so variables inside
; braces look like variables rather than the whole string being green.
(f_string_start) @string
(f_string_end) @string
(f_string_text) @string
(f_string_interpolation
  ["{" "}"] @punctuation.bracket)
(raw_string) @string.special
(char) @string.special
(number) @number
(boolean) @constant.builtin
(null) @constant.builtin

; Typed object literals
(typed_object_literal
  type_name: (identifier) @type)

; Object literal properties
(object_pair
  key: (identifier) @property)

(dict_pair
  key: (string) @string)

; Member access - highlight both enum name and member
(member_access
  object: (identifier) @type
  member: (identifier) @constant)

(static_member_access
  member: (identifier) @property)

; Quoted field access: obj{'field'} / obj{"field"}
(brace_member_access
  key: (identifier) @property)
(brace_member_access
  key: (string) @property)

; Comments

(comment) @comment

; Imports

(import_statement
  path: (string) @string.special)
