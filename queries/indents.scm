; Indent after these nodes
[
  (function_declaration)
  (if_statement)
  (loop_statement)
  (switch_statement)
  (case_statement)
  (enum_declaration)
  (struct_declaration)
  (sum_declaration)
  (contract_declaration)
  (compile_if_statement)
] @indent

; Dedent on '$' keyword (block terminator)
"$" @outdent
