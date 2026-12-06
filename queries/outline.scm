; Ahoy Language Outline Configuration

; Plain functions: `@ name |...| ret:`
(function_declaration
  "@" @context
  name: (identifier) @name
  return_type: (return_types)? @context) @item

; Methods / associated functions: `@ Type.name |...| ret:`
(function_declaration
  "@" @context
  type_name: (identifier) @context
  method_name: (identifier) @name
  return_type: (return_types)? @context) @item

; Receiver methods: `@ (recv Type) name |...| ret:`
(function_declaration
  "@" @context
  receiver_type: (type) @context
  name: (identifier) @name
  return_type: (return_types)? @context) @item

; Parameters, typed or not
(parameter
  name: (identifier) @name
  type: (type)? @context) @item

; Shared-type group: every name is a parameter of the same type.
(grouped_parameter
  name: (identifier) @name
  type: (type) @context) @item

; Variables, typed (`x: T = v`) or inferred (`x: v`)
(variable_declaration
  name: (identifier) @name
  type: (type)? @context) @item

; Grouped locals: every name shares one type.
(grouped_local_declaration
  name: (identifier) @name
  type: (type) @context) @item

; Constants, with or without a type
(constant_declaration
  name: (identifier) @name
  "::" @context
  type: (type)? @context) @item

; Grouped constants: every name shares one type.
(grouped_constant_declaration
  name: (identifier) @name
  "::" @context
  type: (type) @context) @item

; Alias and distinct declarations
(alias_declaration
  name: (identifier) @name
  type: (type)? @context) @item

(distinct_declaration
  name: (identifier) @name
  type: (type)? @context) @item

; Structs
(struct_declaration
  ("struct" @context)
  name: (identifier) @name) @item

; Struct fields - show with type when present
(struct_field
  name: (identifier) @name
  type: (type)? @context) @item

; Enums
(enum_declaration
  ("enum" @context)
  name: (identifier) @name) @item

; Sum types
(sum_declaration
  (sum_keyword) @context
  name: (identifier) @name) @item

; Sum variants
(sum_variant
  name: (identifier) @name) @item

; Enum members - show with value when present
(enum_member
  value: (number)? @context
  name: (identifier) @name) @item
