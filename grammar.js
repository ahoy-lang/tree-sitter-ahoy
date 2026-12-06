module.exports = grammar({
  name: 'ahoy',

  word: $ => $.identifier,

  // Reserved words win over the identifier regex when both are valid at a
  // position (otherwise `program demo` parses as an identifier expression).

  extras: $ => [
    /[ \t\r\n;]/,
    $.comment,
  ],

  conflicts: $ => [
    [$.expression, $._postfix_base],
    [$.parameter, $.expression],
    [$.pointer_type, $.expression],
    [$.parameter, $.type, $.expression],
    [$.parameter, $.type],
    [$.expression_list, $.ternary_expression],
    [$.ternary_expression, $.lambda_expression],
    [$.expression, $.lambda_expression],
    [$.parameter, $.grouped_local_declaration, $.expression],
    [$.parameter, $.grouped_local_declaration, $.tuple_target, $.expression],
    [$.parameter, $.grouped_local_declaration, $.tuple_target],
    [$.grouped_local_declaration, $.tuple_target],
    [$.tuple_target],
    [$.tuple_target, $._case_expression],
    [$.variable_declaration, $.tuple_target],
    [$.assignment, $.tuple_target],
    [$.walrus_declaration, $.tuple_target],
    [$.tuple_group_target, $._case_expression],
    [$.walrus_declaration, $.tuple_group_target],
    [$.assignment, $.tuple_group_target],
    [$.variable_declaration, $.tuple_group_target],
    [$.grouped_local_declaration, $.tuple_group_target],
    [$.parameter, $.grouped_local_declaration, $.tuple_group_target],
    [$.parameter, $.grouped_local_declaration, $.tuple_group_target, $.expression],
    [$.parameter, $.grouped_constant_declaration, $.grouped_local_declaration],
    [$.grouped_constant_declaration, $.grouped_local_declaration, $.tuple_group_target],
    [$.parameter, $.grouped_constant_declaration, $.grouped_local_declaration, $.tuple_group_target],
    [$.parameter, $.grouped_constant_declaration, $.grouped_local_declaration, $.tuple_group_target, $.expression],
    [$.parameter, $.grouped_local_declaration],
    [$.primitive_type, $.dict_type],
    [$.primitive_type, $.array_type],
    [$.case_body],
    [$.if_statement, $.block],
    [$._expression_statement, $.expression],
    [$._expression_statement, $._postfix_base],
    [$._expression_statement, $.expression, $._postfix_base],
    [$._case_expression, $._postfix_base],
    [$._case_expression, $.expression],
    [$._case_expression, $.expression, $._postfix_base],
    [$.spawn_statement, $._postfix_base],
    [$.type, $.expression],
    [$.typed_object_literal, $._postfix_base],
    [$.expression, $._postfix_base, $.typed_object_literal],
    [$.argument_list, $.parenthesized_expression],
    [$.identifier_list, $._case_expression],
    [$._case_expression, $._postfix_base, $.typed_object_literal],
  ],

  rules: {
    source_file: $ => repeat($._statement),

    // Statement terminators are treated as whitespace; blocks are delimited by
    // `$`, so newlines and semicolons only need to be skipped.

    comment: $ => token(prec(1, choice(
      // Normal comment: `? text`
      seq('?', /[^?\n][^\n]*/),
      // A lone `?` (banner separator) up to the end of the line. It must
      // consume the newline so `??` still lexes as the ternary operator.
      seq('?', /[ \t]*\r?\n/),
      // Block comment: `/? ... ?/`. It may span lines and sit inline. The
      // body pattern mirrors the C grammar's comment rule: a run of `?` is
      // only the closer when it is immediately followed by `/`.
      prec(2, seq('/?', /[^?]*\?+([^/?][^?]*\?+)*/, '/')),
    ))),

    // Program declaration (package name)
    program_declaration: $ => prec.right(10, seq(
      'program',
      field('name', $.identifier),
    )),

    // Import statement, with an optional namespace: import ns "path.h"
    import_statement: $ => seq(
      'import',
      optional(field('namespace', $.identifier)),
      field('path', $.string),
    ),

    _statement: $ => choice(
      $.program_declaration,
      $.import_statement,
      $.function_declaration,
      $.constant_declaration,
      $.grouped_constant_declaration,
      $.enum_declaration,
      $.sum_declaration,
      $.struct_declaration,
      $.alias_declaration,
      $.distinct_declaration,
      $.contract_declaration,
      $.grouped_local_declaration,
      $.tuple_assignment,
      $.walrus_declaration,
      $.variable_declaration,
      $.assignment,
      $.if_statement,
      $.loop_statement,
      $.compile_if_statement,
      $.guard_statement,
      $.return_statement,
      $.halt_statement,
      $.next_statement,
      $.assert_statement,
      $.defer_statement,
      $.unsafe_statement,
      $.static_declaration,
      $.spawn_statement,
      $._expression_statement,
    ),

    // Statements can be calls / method calls / indexed expressions, but not a
    // bare identifier: that would make statement keywords (`if`, `loop`,
    // `program`, ...) lex as identifier expressions at the start of a line.
    _expression_statement: $ => choice(
      $.ternary_expression,
      $.match_expression,
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.pipe_call_expression,
      $.pipe_method_call,
      $.method_call,
      $.member_access,
      $.static_member_access,
      $.brace_member_access,
      $.array_access,
      $.dict_access,
      $.array_literal,
      $.dict_literal,
      $.typed_object_literal,
      $.parenthesized_expression,
      $.lambda_expression,
      $.unique_access,
      $.switch_statement,
    ),

    // ------------------------------------------------------------------
    // Function declarations
    //
    //   @ name |params| ret do
    //   @ (recv Type) name |params| ret do
    //   @ Type.name |params| ret do
    // The trailing `:` still parses (deprecated by the compiler), as does
    // the older `name :: |params| ret:` form without the `@` marker.
    // ------------------------------------------------------------------
    function_declaration: $ => prec.right(choice(
      // `@`-prefixed form also supports associated functions: @ Type.name
      seq(
        '@',
        optional(seq(
          '(',
          field('receiver_name', $.identifier),
          field('receiver_type', $.type),
          ')',
        )),
        choice(
          seq(
            field('type_name', $.identifier),
            '.',
            field('method_name', $.identifier),
          ),
          field('name', $.identifier),
        ),
        optional('::'),
        '|',
        optional($.parameter_list),
        '|',
        optional(field('return_type', $.return_types)),
        choice('do', ':'),
        field('body', $.block),
      ),
      // Empty body: the `$` alone closes the function, so no marker is
      // needed: `@ f || void $`.
      seq(
        '@',
        optional(seq(
          '(',
          field('receiver_name', $.identifier),
          field('receiver_type', $.type),
          ')',
        )),
        choice(
          seq(
            field('type_name', $.identifier),
            '.',
            field('method_name', $.identifier),
          ),
          field('name', $.identifier),
        ),
        optional('::'),
        '|',
        optional($.parameter_list),
        '|',
        optional(field('return_type', $.return_types)),
        '$',
      ),
      // Legacy `name :: |params| ret:` spelling without the `@` marker.
      // The `::` is required here: `name |args|` is a pipe call.
      seq(
        field('name', $.identifier),
        '::',
        '|',
        optional($.parameter_list),
        '|',
        optional(field('return_type', $.return_types)),
        choice('do', ':'),
        field('body', $.block),
      ),
    )),

    parameter_list: $ => seq(
      choice($.grouped_parameter, $.parameter),
      repeat(seq(',', choice($.grouped_parameter, $.parameter))),
    ),

    // Shared-type parameter group: `(p0, p1, p2): float`. Per-name defaults
    // are written inside the group (`(a = 1, b = 2): int`); equal defaults
    // may instead use one scalar after the type (`(a, b): int = 0`).
    grouped_parameter: $ => seq(
      '(',
      field('name', $.identifier),
      optional(seq('=', field('default', $.expression))),
      repeat(seq(',', field('name', $.identifier), optional(seq('=', field('default', $.expression))))),
      ')',
      ':',
      field('type', $.type),
      optional(seq('=', field('default', $.expression))),
    ),

    parameter: $ => seq(
      field('name', $.identifier),
      optional(seq(':', field('type', $.type))),
      optional(seq('=', field('default', $.expression))),
    ),

    return_types: $ => prec.left(seq(
      $.return_type_item,
      repeat(seq(',', $.return_type_item)),
    )),

    // `N*Type` in a signature means N return slots of that type; the
    // compiler expands it at parse time.
    return_type_item: $ => choice(
      $.type,
      seq(field('count', $.number), '*', $.type),
    ),

    // ------------------------------------------------------------------
    // Types
    // ------------------------------------------------------------------
    type: $ => choice(
      $.primitive_type,
      $.array_type,
      $.buffer_type,
      $.dict_type,
      $.view_type,
      $.function_type,
      $.pointer_type,
      $.identifier,
    ),

    // Only words the compiler actually reserves as type keywords. Others
    // (`pool`, `job`, `vector2`, `color`, `i64`, ...) are ordinary identifiers
    // used as type names, and must stay usable as variable names too.
    primitive_type: $ => choice(
      'int', 'float', 'double', 'string', 'bool', 'char',
      'dict', 'array',
      'any', 'infer', 'void', 'error',
    ),

    array_type: $ => seq('array', '[', $.type, ']'),

    buffer_type: $ => seq('buffer', '[', $.type, ']'),

    view_type: $ => seq('view', '[', $.type, ']'),

    dict_type: $ => choice(
      seq('dict', '[', $.type, ',', $.type, ']'),
      seq('dict', '<', $.type, ',', $.type, '>'),
    ),

    function_type: $ => seq(
      'fn',
      '|',
      optional($.function_type_list),
      '|',
      optional(seq('->', $.return_types)),
    ),

    function_type_list: $ => seq(
      $.type,
      repeat(seq(',', $.type)),
    ),

    pointer_type: $ => seq(
      choice($.primitive_type, $.identifier),
      repeat1('*'),
    ),

    // ------------------------------------------------------------------
    // Declarations
    // ------------------------------------------------------------------
    struct_declaration: $ => seq(
      'struct',
      optional(seq(':', choice('json', 'soa'))),
      field('name', $.identifier),
      ':',
      field('body', $.struct_body),
    ),

    struct_body: $ => prec.right(seq(
      repeat(choice($.struct_field, ',')),
      '$',
    )),

    struct_field: $ => choice(
      // Regular / static field: `position: vector2`, `#hand_size:int = 5`
      seq(
        optional('#'),
        field('name', choice($.identifier, 'type', $.primitive_type)),
        ':',
        field('type', $.type),
        optional(seq('=', field('default', $.expression))),
      ),
      // Shared-type fields: `(bname, state): string`, with either per-name
      // defaults `(x = 1, y = 2): int` or one scalar `(x, y): int = 0`.
      // A `#` on an individual name makes that field static.
      seq(
        '(',
        optional('#'),
        field('name', $.identifier),
        optional(seq('=', field('default', $.expression))),
        repeat(seq(',', optional('#'), field('name', $.identifier), optional(seq('=', field('default', $.expression))))),
        ')',
        ':',
        field('type', $.type),
        optional(seq('=', field('default', $.expression))),
      ),
      // Nested type header: `type smoke_particle:`. The following fields are
      // ordinary struct fields; indentation is not part of the token stream,
      // so the header is kept as a single field instead of guessing a scope.
      seq(
        'type',
        field('name', $.identifier),
        ':',
      ),
    ),

    // Enum declaration: `enum Name:` or `enum:int Name:`.
    enum_declaration: $ => seq(
      'enum',
      optional(seq(':', field('enum_type', $.type))),
      field('name', $.identifier),
      optional(':'),
      field('members', $.enum_members),
    ),

    enum_members: $ => prec.right(choice(
      // Comma-separated inline members, with an optional trailing comma.
      seq(
        repeat1(choice($.enum_member, ',')),
        optional('$'),
      ),
      // Newline-separated block members have no commas; the repeat above
      // already accepts those, so this is only the empty-enum case.
      '$',
    )),

    enum_member: $ => seq(
      optional(field('value', choice(
        $.number,
        $.string,
        $.char,
        $.boolean,
        $.array_literal,
        $.dict_literal,
      ))),
      field('name', $.identifier),
      optional(seq(':', 'mutable')),
    ),

    // Sum type (`sum Name:`): tagged variants with optional payload fields.
    sum_declaration: $ => seq(
      $.sum_keyword,
      field('name', $.identifier),
      ':',
      field('variants', $.sum_variants),
    ),

    // Contextual `sum` keyword: require the separating space so `sum: int = 0`
    // stays a variable declaration (and `sum(...)` stays a call).
    sum_keyword: $ => token(seq('sum', /[ \t]+/)),

    sum_variants: $ => prec.right(seq(
      repeat($.sum_variant),
      '$',
    )),

    sum_variant: $ => seq(
      field('name', $.identifier),
      optional(choice(
        // Canonical: definition syntax, like a function header.
        seq(
          '|',
          optional(seq($.sum_field, repeat(seq(',', $.sum_field)))),
          '|',
        ),
        // Accepted for compatibility: the old call-shaped spelling.
        seq(
          '(',
          optional(seq($.sum_field, repeat(seq(',', $.sum_field)))),
          ')',
        ),
      )),
    ),

    sum_field: $ => seq(
      field('name', $.identifier),
      optional(seq(':', field('type', $.type))),
    ),

    alias_declaration: $ => seq(
      'alias',
      field('name', $.identifier),
      ':',
      field('type', $.type),
    ),

    distinct_declaration: $ => seq(
      'distinct',
      field('name', $.identifier),
      ':',
      field('type', $.type),
    ),

    // Contract: a named method set. The parser also generates a table
    // struct with the same name; receiver methods fill it.
    contract_declaration: $ => seq(
      'contract',
      field('name', $.identifier),
      ':',
      field('methods', $.contract_methods),
    ),

    contract_methods: $ => prec.right(seq(
      repeat(choice(
        $.contract_embed,
        $.contract_type_alias,
        $.contract_method,
      )),
      '$',
    )),

    contract_embed: $ => seq(
      field('contract', $.identifier),
      repeat(seq(',', field('contract', $.identifier))),
    ),

    contract_type_alias: $ => seq(
      'type',
      field('name', $.identifier),
      '=',
      field('type', $.type),
    ),

    contract_method: $ => seq(
      field('name', $.identifier),
      '|',
      optional(seq(
        choice($.grouped_parameter, $.contract_param),
        repeat(seq(',', choice($.grouped_parameter, $.contract_param))),
      )),
      '|',
      field('return', $.return_types),
      // Optional default body: `note || string:` then a block closed by `$`.
      optional(seq(':', field('default', $.block))),
    ),

    contract_param: $ => seq(
      field('name', $.identifier),
      optional(seq(':', field('type', $.type))),
    ),

    // Constant declaration: `NAME::int= 4` or `NAME:: 4`.
    constant_declaration: $ => prec.right(seq(
      field('name', $.identifier),
      '::',
      optional(seq(field('type', $.type), '=')),
      field('value', $.expression),
    )),

    // Grouped constants: `(A = 1, B, C = 3)::int = 2`.
    // A bare name takes the group scalar; an explicit value overrides it.
    grouped_constant_declaration: $ => prec.right(seq(
      '(',
      field('name', $.identifier),
      optional(seq('=', field('value', $.expression))),
      repeat(seq(',', field('name', $.identifier), optional(seq('=', field('value', $.expression))))),
      ')',
      '::',
      field('type', $.type),
      optional(seq('=', field('value', $.expression))),
    )),

    // Variable declaration: `x: Type = value` or inferred `x: value`.
    variable_declaration: $ => prec.right(seq(
      field('name', $.identifier),
      ':',
      optional(seq(field('type', $.type), '=')),
      field('value', $.expression),
    )),

    // Grouped local declaration: `(a, b = 1): Type = 0`.
    // Locals must be initialized; the scalar is a shared base value and
    // per-name values override it.
    grouped_local_declaration: $ => prec.right(seq(
      '(',
      field('name', $.identifier),
      optional(seq('=', field('value', $.expression))),
      repeat(seq(',', field('name', $.identifier), optional(seq('=', field('value', $.expression))))),
      ')',
      ':',
      field('type', $.type),
      optional(seq('=', field('value', $.expression))),
    )),

    // `x := value` (the compiler rejects this form for a single name, but it
    // still parses it, so the highlight tree should not fall apart).
    walrus_declaration: $ => seq(
      field('name', $.identifier),
      ':=',
      field('value', $.expression),
    ),

    // Assignment: `x = value`, `obj.field += value`, `arr[i] = value`.
    // Non-identifier targets also accept `:` as a store operator.
    assignment: $ => prec.right(choice(
      seq(
        field('target', choice(
          $.identifier,
          $.sum_keyword,
          $.member_access,
          $.static_member_access,
          $.brace_member_access,
          $.array_access,
          $.dict_access,
          $.unary_expression,
        )),
        field('operator', choice('=', '+=', '-=', '*=', '/=', '%=')),
        field('value', $.expression),
      ),
      seq(
        field('target', choice(
          $.member_access,
          $.static_member_access,
          $.brace_member_access,
          $.array_access,
          $.dict_access,
          $.unary_expression,
        )),
        field('operator', ':'),
        field('value', $.expression),
      ),
    )),

    // Tuple assignment / multiple return: `a, b := f()`,
    // `(a, b):float, ok:bool := f()` (typed names and shared-type groups),
    // and the deprecated positional type list `a, b :(int, int) = f()`.
    tuple_assignment: $ => prec.right(seq(
      field('targets', choice($.tuple_target_list, $.tuple_group_target)),
      choice(
        seq(':=', optional(seq('(', optional($.type_list), ')', '=')), field('values', $.expression_list)),
        seq(':', optional(seq('(', optional($.type_list), ')')), '=', field('values', $.expression_list)),
        seq(':', field('types', $.type_list), '=', field('values', $.expression_list)),
        // Inferred tuple declaration: a, b: f().
        seq(':', field('values', $.expression_list)),
        // Plain reassignment: a, b = x, y (also inside switch arms).
        seq('=', optional(seq('(', optional($.type_list), ')', '=')), field('values', $.expression_list)),
      ),
    )),

    type_list: $ => seq($.type, repeat(seq(',', $.type))),

    identifier_list: $ => seq(
      choice($.identifier, $.discard),
      repeat1(seq(',', choice($.identifier, $.discard))),
    ),

    // Tuple binding targets: plain names, per-name types, or a group of
    // names sharing one type. `(a, b):float, ok:bool := f()`.
    tuple_target_list: $ => seq(
      $.tuple_target,
      repeat1(seq(',', $.tuple_target)),
    ),

    tuple_target: $ => choice(
      choice($.identifier, $.discard),
      seq(choice($.identifier, $.discard), ':', $.type),
      $.tuple_group_target,
    ),

    // A single shared-type group may bind several names on its own:
    // `(a, b, c):float := f()`.
    tuple_group_target: $ => seq(
      '(',
      choice($.identifier, $.discard),
      repeat(seq(',', choice($.identifier, $.discard))),
      ')',
      ':',
      $.type,
    ),

    expression_list: $ => prec.left(seq(
      $.expression,
      repeat(seq(',', $.expression)),
    )),

    // ------------------------------------------------------------------
    // Control flow
    // ------------------------------------------------------------------
    if_statement: $ => prec.right(choice(
      // Empty then-arm spelling: `if C pass else B $` (desugars to
      // `if not C then B`). `pass` is contextual here, not a reserved word,
      // so a variable named `pass` still parses as a declaration elsewhere.
      seq(
        'if',
        field('condition', $.expression),
        field('empty', $.identifier),
        optional(seq(
          'else',
          field('alternative', repeat($._statement)),
        )),
        '$',
      ),
      // Shared terminator: one `$` closes the whole if/elif/else chain.
      seq(
        'if',
        field('condition', $.expression),
        'then',
        field('consequence', repeat($._statement)),
        repeat(seq(
          'elif',
          field('condition', $.expression),
          'then',
          field('consequence', repeat($._statement)),
        )),
        optional(seq(
          'else',
          field('alternative', repeat($._statement)),
        )),
        '$',
      ),
      // Per-arm terminators: `then ... $ else ... $`, used for empty arms
      // and for code that closes every arm explicitly.
      seq(
        'if',
        field('condition', $.expression),
        'then',
        field('consequence', $.block),
        repeat(seq(
          'elif',
          field('condition', $.expression),
          'then',
          field('consequence', $.block),
        )),
        optional(seq(
          'else',
          field('alternative', $.block),
        )),
      ),
    )),

    switch_statement: $ => prec.right(seq(
      'switch',
      field('value', $.expression),
      ':',
      repeat1($.case_statement),
      '$',
    )),

    case_statement: $ => prec.right(seq(
      optional('on'),
      field('pattern', choice($.case_pattern, $.discard)),
      ':',
      optional($.case_body),
    )),

    case_pattern: $ => seq(
      $.case_value,
      repeat(seq(',', $.case_value)),
      optional(seq('to', $.case_value)),
    ),

    case_value: $ => choice(
      $.expression,
      seq('.', field('member', $.identifier)),
    ),

    // A switch arm may be a bare literal (the value of the switch expression).
    _case_expression: $ => choice(
      $.identifier,
      $.number,
      $.string,
      $.raw_string,
      $.f_string,
      $.char,
      $.boolean,
      $.null,
    ),

    case_body: $ => repeat1(choice(
      $._statement,
      // Tuple-valued arm body: `"EXCELLENT", 1` / `10, 20`.
      seq($._case_expression, repeat(seq(',', $._case_expression))),
    )),

    // Loop statement
    loop_statement: $ => seq(
      'loop',
      choice(
        // loop while condition do
        seq('while', field('condition', $.expression), 'do', field('body', $.block)),
        // loop until condition do
        seq('until', field('condition', $.expression), 'do', field('body', $.block)),
        // loop i:start to end do
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
          'to',
          field('end', $.expression),
          'do',
          field('body', $.block),
        ),
        // loop i:start while condition do
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
          'while',
          field('condition', $.expression),
          'do',
          field('body', $.block),
        ),
        // loop i:start until condition do
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
          'until',
          field('condition', $.expression),
          'do',
          field('body', $.block),
        ),
        // loop element in array do
        seq(
          field('element', $.identifier),
          'in',
          field('iterable', $.expression),
          'do',
          field('body', $.block),
        ),
        // loop key,value in dict do
        seq(
          field('key', $.identifier),
          ',',
          field('value', $.identifier),
          'in',
          field('iterable', $.expression),
          'do',
          field('body', $.block),
        ),
        // Forever loop with a counter starting at zero: loop i do
        seq(
          field('variable', $.identifier),
          'do',
          field('body', $.block),
        ),
        // Forever loop: loop do
        seq(
          'do',
          field('body', $.block),
        ),
      ),
    ),

    // Compile-time conditional: `#if COND then ... elif COND then ... else ... $`.
    // One `$` closes the whole chain, exactly as in the compiler's parser.
    compile_if_statement: $ => prec.right(seq(
      '#',
      'if',
      optional('not'),
      field('condition', $.expression),
      'then',
      field('consequence', repeat($._statement)),
      repeat(seq(
        'elif',
        optional('not'),
        field('elif_condition', $.expression),
        'then',
        field('elif_consequence', repeat($._statement)),
      )),
      optional(seq(
        'else',
        field('alternative', repeat($._statement)),
      )),
      '$',
    )),

    // guard condition else <diverging statement> $
    guard_statement: $ => seq(
      'guard',
      field('condition', $.expression),
      'else',
      field('diverging', $.block),
    ),

    // Return statement
    return_statement: $ => prec.right(seq(
      'return',
      optional(field('value', $.expression_list)),
    )),

    // Halt statement (exit loop)
    halt_statement: $ => 'halt',

    // Next statement (continue to next iteration)
    next_statement: $ => choice('next', 'continue'),

    // Function-local persistent storage: `static calls: int = 0`.
    static_declaration: $ => seq(
      'static',
      field('name', $.identifier),
      ':',
      optional(seq(field('type', $.type), '=')),
      field('value', $.expression),
    ),

    // Task spawn statement: `ahoy f(args)` / `ahoy obj.method(args)`.
    // The parenthesised spellings remain ordinary call expressions so
    // `ahoy("text", x)` keeps its print-shorthand parse.
    spawn_statement: $ => seq(
      'ahoy',
      field('call', $.call_expression),
    ),

    assert_statement: $ => seq(
      'assert',
      field('condition', $.expression),
    ),

    defer_statement: $ => seq(
      'defer',
      choice(
        $.return_statement,
        $.halt_statement,
        $.next_statement,
        $.expression,
      ),
    ),

    unsafe_statement: $ => seq(
      'unsafe',
      optional(':'),
      $.block,
    ),

    // Block: statements terminated by the language's `$` block close.
    block: $ => prec.left(seq(
      repeat($._statement),
      '$',
    )),

    // ------------------------------------------------------------------
    // Expressions
    // ------------------------------------------------------------------
    expression: $ => choice(
      $.spawn_expression,
      $.ternary_expression,
      $.match_expression,
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.pipe_call_expression,
      $.pipe_method_call,
      $.method_call,
      $.member_access,
      $.static_member_access,
      $.brace_member_access,
      $.array_access,
      $.dict_access,
      $.array_literal,
      $.dict_literal,
      $.typed_object_literal,
      $.parenthesized_expression,
      $.lambda_expression,
      $.identifier,
      $.number,
      $.string,
      $.raw_string,
      $.f_string,
      $.char,
      $.boolean,
      $.null,
      $.unique_access,
      $.switch_statement,
    ),

    // Ternary: condition ?? consequence : alternative
    ternary_expression: $ => prec.right(0, seq(
      field('condition', $.expression),
      '??',
      field('consequence', $.expression),
      ':',
      field('alternative', $.expression),
    )),

    // `x is A, B` / `x is not A, B` comparison-list sugar.
    match_expression: $ => prec.left(3, seq(
      field('left', $.expression),
      field('operator', choice('is', seq('is', 'not'))),
      field('right', $.expression_list),
    )),

    // Binary expressions with precedence
    binary_expression: $ => choice(
      // Logical OR
      prec.left(1, seq(
        field('left', $.expression),
        field('operator', 'or'),
        field('right', $.expression),
      )),
      // Logical AND
      prec.left(2, seq(
        field('left', $.expression),
        field('operator', 'and'),
        field('right', $.expression),
      )),
      // Bitwise OR / XOR / AND
      prec.left(4, seq(
        field('left', $.expression),
        field('operator', '|'),
        field('right', $.expression),
      )),
      prec.left(5, seq(
        field('left', $.expression),
        field('operator', '~'),
        field('right', $.expression),
      )),
      prec.left(6, seq(
        field('left', $.expression),
        field('operator', '&'),
        field('right', $.expression),
      )),
      // Comparison
      prec.left(3, seq(
        field('left', $.expression),
        field('operator', choice('>', '<', '>=', '<=')),
        field('right', $.expression),
      )),
      // Shifts
      prec.left(7, seq(
        field('left', $.expression),
        field('operator', choice('<<', '>>')),
        field('right', $.expression),
      )),
      // Addition/Subtraction
      prec.left(8, seq(
        field('left', $.expression),
        field('operator', choice('+', '-')),
        field('right', $.expression),
      )),
      // Multiplication/Division/Modulo
      prec.left(9, seq(
        field('left', $.expression),
        field('operator', choice('*', '/', '%')),
        field('right', $.expression),
      )),
      // Exponentiation (right associative)
      prec.right(10, seq(
        field('left', $.expression),
        field('operator', '**'),
        field('right', $.expression),
      )),
    ),

    // Unary expressions
    unary_expression: $ => prec.right(11, seq(
      field('operator', choice('not', '-', '&', '^', '!')),
      field('operand', $.expression),
    )),

    // `%player` unique-name scene access.
    unique_access: $ => prec(14, seq(
      '%',
      field('name', $.identifier),
    )),

    // Task spawn used as a value: `r: ahoy f(args)`.
    spawn_expression: $ => prec(15, seq(
      'ahoy',
      field('call', $.call_expression),
    )),

    // Function call: f(args), int(x), f32(x)
    call_expression: $ => prec(15, seq(
      field('function', choice(
        $.identifier,
        'ahoy',
        $.primitive_type,
        $.member_access,
      )),
      '(',
      optional($.argument_list),
      ')',
    )),

    // Legacy pipe-call spelling: `print|"hi"|`, `f||`, `obj.method|arg|`.
    pipe_call_expression: $ => prec(15, seq(
      field('function', $.identifier),
      token.immediate('|'),
      optional($.pipe_argument_list),
      '|',
    )),

    pipe_method_call: $ => prec(16, seq(
      field('object', $._postfix_base),
      '.',
      field('method', $.identifier),
      '|',
      optional($.pipe_argument_list),
      '|',
    )),

    // Pipe arguments exclude bare pipe calls: the closing `|` of one call is
    // otherwise also a valid opener for a nested call on the last argument.
    pipe_argument_list: $ => seq(
      $._pipe_expression,
      repeat(seq(',', $._pipe_expression)),
    ),

    _pipe_expression: $ => prec(1, choice(
      $.unary_expression,
      $.array_literal,
      $.dict_literal,
      $.typed_object_literal,
      $.parenthesized_expression,
      $.unique_access,
      $.identifier,
      $.number,
      $.string,
      $.raw_string,
      $.f_string,
      $.char,
      $.boolean,
      $.null,
    )),

    // Named argument: `create_window(title: "App", width: 1920)`.
    // A single-parameter lambda (`map(x: x * 2)`) has the same token shape;
    // highlighting is unaffected and the compiler decides which it is.
    named_argument: $ => seq(
      field('name', $.identifier),
      ':',
      field('value', $.expression),
    ),

    argument_list: $ => seq(
      choice($.expression, $.named_argument),
      repeat(seq(',', choice($.expression, $.named_argument))),
      optional(','),
    ),

    // Method call: obj.method(args), Type.make(args)
    method_call: $ => prec(16, seq(
      field('object', $._postfix_base),
      '.',
      field('method', $.identifier),
      '(',
      optional($.argument_list),
      ')',
    )),

    // Member access: obj.field, Enum.MEMBER
    member_access: $ => prec(13, seq(
      field('object', $._postfix_base),
      '.',
      field('member', choice($.identifier, 'type', 'any')),
    )),

    // Static member access: obj.#field
    static_member_access: $ => prec(13, seq(
      field('object', $._postfix_base),
      '.',
      '#',
      field('member', $.identifier),
    )),

    // Quoted field access: obj{'field'} / obj{"field"}.
    brace_member_access: $ => prec(17, seq(
      field('object', $._postfix_base),
      '{',
      field('key', choice($.string, $.identifier)),
      '}',
    )),

    // Array access: arr[i], with optional string slice s[lo:hi]
    array_access: $ => prec(17, seq(
      field('array', $._postfix_base),
      '[',
      choice(
        field('index', $.expression),
        seq(
          optional(field('start', $.expression)),
          ':',
          optional(field('end', $.expression)),
        ),
      ),
      ']',
    )),

    // Deprecated dict access: d<key>
    dict_access: $ => prec(17, seq(
      field('dict', $._postfix_base),
      '<',
      field('key', $.expression),
      '>',
    )),

    _postfix_base: $ => choice(
      $.identifier,
      $.number,
      $.string,
      $.raw_string,
      $.f_string,
      $.char,
      $.boolean,
      $.null,
      $.array_literal,
      $.dict_literal,
      $.typed_object_literal,
      $.parenthesized_expression,
      $.call_expression,
      $.pipe_call_expression,
      $.pipe_method_call,
      $.method_call,
      $.member_access,
      $.static_member_access,
      $.brace_member_access,
      $.array_access,
      $.dict_access,
    ),

    // Array literal: [1, 2, 3]
    array_literal: $ => seq(
      '[',
      optional(seq(
        $.expression,
        repeat(seq(',', $.expression)),
        optional(','),
      )),
      ']',
    ),

    // Dict / object literal: {k: v} or <"k": v>
    dict_literal: $ => prec.dynamic(5, prec(10, choice(
      seq(
        '{',
        optional(seq(
          choice($.object_pair, $.dict_pair),
          repeat(seq(',', choice($.object_pair, $.dict_pair))),
          optional(','),
        )),
        '}',
      ),
      seq(
        '<',
        optional(seq(
          $.dict_pair,
          repeat(seq(',', $.dict_pair)),
          optional(','),
        )),
        '>',
      ),
    ))),

    // Struct instantiation: Signal{name: name, handler: handler}
    // Higher precedence than `identifier` + dict_literal, which has the same
    // token shape but loses the type name and the object-literal structure.
    typed_object_literal: $ => prec.dynamic(20, seq(
      field('type_name', $.identifier),
      '{',
      optional(seq(
        choice($.object_pair, $.object_shorthand),
        repeat(seq(',', choice($.object_pair, $.object_shorthand))),
        optional(','),
      )),
      '}',
    )),

    // Field shorthand `V{x, y}` means `V{x: x, y: y}`.
    object_shorthand: $ => field('name', $.identifier),

    object_pair: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $.expression),
    ),

    dict_pair: $ => prec(20, seq(
      field('key', $.string),
      ':',
      field('value', $.expression),
    )),

    // Parenthesized expression
    parenthesized_expression: $ => seq(
      '(',
      $.expression,
      ')',
    ),

    // Lambda: (a, b) do a + b, or the deprecated (a, b): a + b.
    // A single-parameter lambda is `x do x + 2`; the legacy `x: x + 2`
    // spelling is covered by `named_argument` (highlighting is identical).
    lambda_expression: $ => choice(
      seq(
        '(',
        optional(seq(
          $.parameter,
          repeat(seq(',', $.parameter)),
        )),
        ')',
        choice('do', ':'),
        field('body', $.expression),
      ),
      seq(
        field('parameter', $.identifier),
        'do',
        field('body', $.expression),
      ),
    ),

    // ------------------------------------------------------------------
    // Primitives
    // ------------------------------------------------------------------
    identifier: $ => /[a-zA-Z][a-zA-Z0-9_]*|_[a-zA-Z0-9_]+/,

    // `_` discard placeholder (`a, _ := f()`, `_:` default switch arm).
    // No high lexical precedence: `_MAX_UNDO` must lex as one identifier, not
    // as a discard followed by `MAX_UNDO`.
    discard: $ => token('_'),

    number: $ => token(choice(
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
      /0[oO][0-7_]+/,
      /\d[\d_]*\.\d[\d_]*/,
      /\d[\d_]*/,
    )),

    // Both quote styles produce string tokens in the compiler; single quotes
    // are also used for character literals, but a multi-character single-
    // quoted value (for example an object key) is still a string.
    string: $ => token(choice(
      seq(
        '"',
        repeat(choice(
          /[^"\\]/,
          /\\./,
        )),
        '"',
      ),
      seq(
        "'",
        repeat(choice(
          /[^'\\]/,
          /\\./,
        )),
        "'",
      ),
    )),

    raw_string: $ => token(seq(
      '`',
      /[^`]*/,
      '`',
    )),

    // F-strings are split into literal text and {expression} interpolation
    // groups so editors can highlight interpolated variables as variables
    // instead of colouring the whole string. The compiler already parses each
    // {..} group into an expression (pkg/parser_fstring.go); this mirrors
    // that split in the tree-sitter grammar.
    f_string: $ => seq(
      $.f_string_start,
      repeat(choice(
        $.f_string_text,
        $.f_string_interpolation,
      )),
      $.f_string_end,
    ),

    // A regex, not the literal 'f"': keyword extraction for `word:
    // $.identifier` would otherwise lex just the `f` as a keyword prefix and
    // split `f"..."` into an identifier followed by a string. It is also not
    // token.immediate: immediate tokens are not selected reliably at the
    // start of a declaration expression, which broke `x: f"..."`.
    f_string_start: $ => token(prec(10, /f"/)),

    // Immediate tokens here: whitespace and other extras inside a string are
    // literal text, not skippable grammar trivia.
    f_string_end: $ => token.immediate('"'),

    // Higher lexical precedence than comments: otherwise a `?` at the start
    // of f-string text is consumed as a comment (the comment token is longer
    // because it can include the closing quote).
    f_string_text: $ => token.immediate(prec(2, /([^"\\{]|\\.)+/)),

    f_string_interpolation: $ => prec(1, seq(
      token.immediate('{'),
      field('expression', $.expression),
      token.immediate('}'),
    )),

    char: $ => token(seq(
      "'",
      choice(
        /[^'\\]/,
        /\\./,
      ),
      "'",
    )),

    boolean: $ => choice(
      'true',
      'false',
    ),

    null: $ => 'null',
  },
});
