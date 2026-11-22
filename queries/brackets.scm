; Bracket pairs for Zed (vim `%` motion, rainbow brackets, match highlight)

("(" @open ")" @close)
("[" @open "]" @close)
("{" @open "}" @close)
("|" @open "|" @close)

; Ahoy blocks close with `$`. The shared-terminator forms keep the `$` as a
; direct child; per-arm forms keep it inside each arm's block.
(if_statement "if" @open "$" @close)
(loop_statement "loop" @open (block "$" @close))
(switch_statement "switch" @open "$" @close)
(when_statement "when" @open (block "$" @close))
(function_declaration "@" @open (block "$" @close))
(unsafe_statement "unsafe" @open (block "$" @close))

; Type declarations
(struct_declaration "struct" @open (struct_body "$" @close))
(enum_declaration "enum" @open (enum_members "$" @close))
(sum_declaration (sum_keyword) @open (sum_variants "$" @close))
(contract_declaration "contract" @open (contract_methods "$" @close))
(impl_declaration "impl" @open (impl_body "$" @close))
