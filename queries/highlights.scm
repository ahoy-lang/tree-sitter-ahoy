; Keywords
[
  "if"
  "then"
  "else"
  "guard"
  "loop"
  "switch"
  "when"
  "import"
  "struct"
  "enum"
  "sum"
  "program"
  "return"
  "do"
  "to"
  "till"
  "in"
  "on"
  "type"
  "fn"
  "is"
  "not"
  "and"
  "or"
  "in"
] @keyword

; Control flow statement keywords
(halt_statement) @keyword
(next_statement) @keyword

; Function calls

(call_expression
  function: (identifier) @function)

; Method calls

(method_call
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
  (#match? @function.builtin "^(ahoy|ahoyf|print|printf|sprintf|sahoyf)$"))

; Types

(type) @type

[
  "int"
  "float"
  "double"
  "string"
  "char"
  "bool"
  "dict"
  "array"
  "buffer"
  "any"
  "infer"
  "void"
] @type.builtin

; Variables

(identifier) @variable

(parameter
  name: (identifier) @variable.parameter)

(variable_declaration
  name: (identifier) @variable)

(constant_declaration
  name: (identifier) @constant)

(struct_declaration
  name: (identifier) @type)

(struct_field
  name: (identifier) @property)

(enum_declaration
  name: (identifier) @type)

(sum_declaration
  ("sum" @keyword)
  name: (identifier) @type)

(enum_member
  name: (identifier) @constant)


; Sum type variants
(sum_variant
  name: (identifier) @constructor)

; Operators

[
  "is"
  "and"
  "or"
  "not"
  "in"
  "+"
  "-"
  "*"
  "/"
  "%"
  ">"
  "<"
  ">="
  "<="
  "??"
  "="
  "->"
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
(char) @string.special
(number) @number
(boolean) @constant.builtin

; Typed object literals
(typed_object_literal
  type_name: (identifier) @type)

; Object literal properties
(object_pair
  key: (identifier) @property)

; Member access - highlight both enum name and member
(member_access
  object: (identifier) @type
  member: (identifier) @constant)

; Comments

(comment) @comment

; Imports

(import_statement
  path: (string) @string.special)
