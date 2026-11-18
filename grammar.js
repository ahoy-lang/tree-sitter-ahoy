module.exports = grammar({
  name: 'ahoy',

  word: $ => $.identifier,

  extras: $ => [
    /[ \t]/,  // Only spaces and tabs, not newlines
    $.comment,
  ],

  conflicts: $ => [
    [$.typed_object_literal, $.expression],
    [$._statement, $.if_statement],
    [$._statement, $.case_statement],
    [$.primitive_type, $.array_type],
    [$.primitive_type, $.dict_type],
    [$.primitive_type, $.buffer_type],
    [$.pointer_type, $.expression],
    [$.pointer_type, $.identifier],
    [$.type, $.expression],
    [$.type, $.expression, $.typed_object_literal],
    [$.block],
    [$.switch_statement],
  ],

  rules: {
    source_file: $ => seq(
      repeat(choice(';', '\n')),
      optional($.program_declaration),
      optional(seq(
        $._statement,
        repeat(seq(
          repeat1(choice(';', '\n')),
          $._statement,
        )),
        repeat(choice(';', '\n')),
      )),
    ),

    // Program declaration (package name)
    program_declaration: $ => seq(
      'program',
      field('name', $.identifier),
      repeat1(choice(';', '\n')),
    ),

    _statement: $ => choice(
      $.import_statement,
      $.function_declaration,
      $.constant_declaration,
      $.enum_declaration,
      $.sum_declaration,
      $.struct_declaration,
      $.tuple_assignment,
      $.variable_declaration,
      $.assignment,
      $.if_statement,
      $.switch_statement,
      $.loop_statement,
      $.when_statement,
      $.guard_statement,
      $.return_statement,
      $.halt_statement,
      $.next_statement,
      $.method_call,
      $.call_expression,
    ),

    comment: $ => token(prec(1, seq('?', /[^?].*/))),

    // Import statement
    import_statement: $ => seq(
      'import',
      field('path', $.string),
    ),

    // Function / method declaration:
    //   @ name |params| ret:
    //   @ (recv Type) name |params| ret:
    //   @ Type.name |params| ret:
    // The older `name :: |params| ret:` form is still accepted.
    function_declaration: $ => prec.right(seq(
      optional('@'),
      optional(seq(
        '(',
        field('receiver_name', $.identifier),
        field('receiver_type', $.identifier),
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
      ':',
      field('body', $.block),
    )),

    return_types: $ => prec.right(seq(
      $.type,
      repeat(seq(',', $.type)),
    )),

    parameter_list: $ => seq(
      $.parameter,
      repeat(seq(',', $.parameter)),
    ),

    parameter: $ => seq(
      field('name', $.identifier),
      ':',
      field('type', $.type),
      optional(seq('=', field('default', $.expression))),
    ),

    type: $ => choice(
      $.primitive_type,
      $.array_type,
      $.dict_type,
      $.buffer_type,
      $.function_type,
      $.pointer_type,
      $.identifier,
    ),

    primitive_type: $ => choice(
      'int', 'float', 'double', 'string', 'raw_string', 'bool', 'char',
      'dict', 'array', 'buffer', 'buffer_int', 'vector2', 'color', 'json',
      'any', 'infer', 'void', 'error', 'pool', 'job',
      'i8', 'u8', 'i16', 'u16', 'i32', 'u32', 'i64', 'u64', 'f32',
    ),

    array_type: $ => seq('array', '[', $.type, ']'),

    buffer_type: $ => seq('buffer', '[', $.type, ']'),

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

    // Variable declaration: `x: Type = value` or inferred `x: value`.
    variable_declaration: $ => seq(
      field('name', $.identifier),
      ':',
      optional(seq(field('type', $.type), '=')),
      field('value', $.expression),
    ),

    // Assignment: `x = value`, `obj.field = value`, `arr[i] = value`.
    assignment: $ => prec.right(seq(
      field('target', choice(
        $.identifier,
        $.member_access,
        $.array_access,
        $.dict_access,
      )),
      '=',
      field('value', $.expression),
    )),

    // Constant declaration: `NAME::int= 4` or `NAME:: 4`.
    constant_declaration: $ => seq(
      field('name', $.identifier),
      '::',
      optional(field('type', $.type)),
      optional('='),
      field('value', $.expression),
    ),

    // Struct declaration
    struct_declaration: $ => seq(
      'struct',
      optional(field('name', $.identifier)),
      ':',
      field('body', $.struct_body),
    ),

    struct_body: $ => prec.right(seq(
      repeat(choice(';', '\n')),
      $.struct_field,
      repeat(seq(
        repeat1(choice(';', '\n')),
        $.struct_field,
      )),
      repeat(choice(';', '\n')),
      '$',
    )),

    struct_field: $ => choice(
      // Regular field: position: vector2
      seq(
        field('name', $.identifier),
        ':',
        field('type', $.type),
        optional(seq('=', field('default', $.expression))),
      ),
      // Nested type: type smoke_particle: ...
      prec.right(seq(
        'type',
        field('name', $.identifier),
        ':',
        optional($.struct_body),
      )),
    ),

    // Enum declaration: `enum Name:` or `enum:int Name:`.
    enum_declaration: $ => seq(
      'enum',
      optional(seq(':', field('enum_type', $.type))),
      field('name', $.identifier),
      ':',
      field('members', $.enum_members),
    ),

    enum_members: $ => prec.right(seq(
      repeat(choice(';', '\n')),
      $.enum_member,
      repeat(seq(
        repeat1(choice(';', '\n')),
        $.enum_member,
      )),
      repeat(choice(';', '\n')),
      '$',
    )),

    enum_member: $ => choice(
      seq(field('value', $.number), field('name', $.identifier)),
      field('name', $.identifier),
    ),

    // Sum type (`sum Name:`): tagged variants with optional payload fields.
    sum_declaration: $ => seq(
      'sum',
      field('name', $.identifier),
      ':',
      field('variants', $.sum_variants),
    ),

    sum_variants: $ => prec.right(seq(
      repeat(choice(';', '\n')),
      $.sum_variant,
      repeat(seq(
        repeat1(choice(';', '\n')),
        $.sum_variant,
      )),
      repeat(choice(';', '\n')),
      '$',
    )),

    sum_variant: $ => seq(
      field('name', $.identifier),
      optional(choice(
        // Canonical: definition syntax, like a function header.
        seq(
          '|',
          optional(seq(
            $.sum_field,
            repeat(seq(',', $.sum_field)),
          )),
          '|',
        ),
        // Accepted for compatibility: the old call-shaped spelling.
        seq(
          '(',
          optional(seq(
            $.sum_field,
            repeat(seq(',', $.sum_field)),
          )),
          ')',
        ),
      )),
    ),

    sum_field: $ => seq(
      field('name', $.identifier),
      ':',
      field('type', $.type),
    ),

    // Tuple assignment (multiple assignment)
    tuple_assignment: $ => seq(
      field('targets', $.identifier_list),
      ':',
      field('values', $.expression_list),
    ),

    identifier_list: $ => seq(
      $.identifier,
      repeat1(seq(',', $.identifier)),
    ),

    expression_list: $ => seq(
      $.expression,
      repeat1(seq(',', $.expression)),
    ),

    // If statement (supports inline and multi-line)
    if_statement: $ => prec.right(seq(
      'if',
      field('condition', $.expression),
      'then',
      field('consequence', choice($.block, $.call_expression, $.assignment, $.return_statement)),
      optional(choice(
        seq(
          'anif',
          field('alternative_condition', $.expression),
          'then',
          field('alternative', choice($.block, $.call_expression, $.assignment, $.return_statement)),
        ),
        seq(
          'else',
          optional('then'),
          field('alternative', choice($.block, $.call_expression, $.assignment, $.return_statement)),
        ),
      )),
    )),

    // Switch statement
    switch_statement: $ => prec.right(seq(
      'switch',
      field('value', $.expression),
      choice('then', 'on', ':'),
      repeat(choice(';', '\n')),
      repeat1(seq(
        $.case_statement,
        repeat(choice(';', '\n')),
      )),
    )),

    case_statement: $ => seq(
      optional('on'),
      field('pattern', choice(
        $.expression,
        '_',
        seq('.', $.identifier),
      )),
      ':',
      field('body', choice($.block, $.call_expression, $.assignment, $.return_statement)),
    ),

    // Loop statement (multiple variants)
    loop_statement: $ => seq(
      'loop',
      choice(
        // Range loop with variable: loop i:start to end
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
          'to',
          field('end', $.expression),
        ),
        // Range loop without init: loop i to end (starts at 0)
        seq(
          field('variable', $.identifier),
          'to',
          field('end', $.expression),
        ),
        // While loop with init and till: loop i:start till condition
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
          'till',
          field('condition', $.expression),
        ),
        // While loop with till: loop i till condition
        seq(
          field('variable', $.identifier),
          'till',
          field('condition', $.expression),
        ),
        // While loop without variable: loop till condition
        seq(
          'till',
          field('condition', $.expression),
        ),
        // Forever loop with counter: loop i:start
        seq(
          field('variable', $.identifier),
          ':',
          field('start', $.expression),
        ),
        // Forever loop without args: loop
        seq(),
        // Array loop: loop element in array
        seq(
          field('element', $.identifier),
          'in',
          field('iterable', $.expression),
        ),
        // Dict loop: loop key,value in dict
        seq(
          field('key', $.identifier),
          ',',
          field('value', $.identifier),
          'in',
          field('iterable', $.expression),
        ),
      ),
      choice('do', ':'),
      field('body', $.block),
    ),

    // When statement (compile-time conditional)
    when_statement: $ => seq(
      'when',
      field('condition', $.expression),
      'then',
      field('body', $.block),
      optional(seq('else', field('alternative', $.block))),
    ),

    // guard condition else return/halt/next $
    guard_statement: $ => seq(
      'guard',
      field('condition', $.expression),
      'else',
      field('diverging', $.expression),
      '$',
    ),

    // Return statement
    return_statement: $ => prec.right(seq(
      'return',
      optional(field('value', $.expression)),
    )),

    // Halt statement (exit loop)
    halt_statement: $ => 'halt',

    // Next statement (continue to next iteration)
    next_statement: $ => 'next',

    // Block: statements terminated by the language's `$` block close.
    block: $ => prec.right(seq(
      repeat(choice(';', '\n')),
      optional(seq(
        $._statement,
        repeat(seq(repeat1(choice(';', '\n')), $._statement)),
      )),
      repeat(choice(';', '\n')),
      '$',
    )),

    // Expressions
    expression: $ => choice(
      $.ternary_expression,
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.method_call,
      $.array_access,
      $.dict_access,
      $.member_access,
      $.array_literal,
      $.dict_literal,
      $.typed_object_literal,
      $.object_literal,
      $.identifier,
      $.number,
      $.string,
      $.char,
      $.boolean,
      $.parenthesized_expression,
    ),

    // Ternary expression
    ternary_expression: $ => prec.right(0, seq(
      field('condition', $.expression),
      '??',
      field('consequence', $.expression),
      ':',
      field('alternative', $.expression),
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
      // Comparison
      prec.left(3, seq(
        field('left', $.expression),
        field('operator', choice(
          'is',
          '>',
          '<',
          '>=',
          '<=',
          'greater_than',
          'less_than',
        )),
        field('right', $.expression),
      )),
      // Addition/Subtraction
      prec.left(4, seq(
        field('left', $.expression),
        field('operator', choice('+', '-', 'plus', 'minus')),
        field('right', $.expression),
      )),
      // Multiplication/Division/Modulo
      prec.left(5, seq(
        field('left', $.expression),
        field('operator', choice('*', '/', '%', 'times', 'div', 'mod')),
        field('right', $.expression),
      )),
    ),

    // Unary expressions
    unary_expression: $ => prec.right(6, seq(
      field('operator', choice('not', '-')),
      field('operand', $.expression),
    )),

    // Function call (calls use parens now: f(args), f(); definitions keep |...|)
    call_expression: $ => prec(7, seq(
      field('function', $.identifier),
      '(',
      optional($.argument_list),
      ')',
    )),

    argument_list: $ => seq(
      $.expression,
      repeat(seq(',', $.expression)),
    ),

    // Method call (arr.map(x), arr.pop())
    method_call: $ => prec(10, seq(
      field('object', choice($.identifier, $.call_expression, $.member_access, $.method_call)),
      '.',
      field('method', $.identifier),
      '(',
      optional($.argument_list),
      ')',
    )),

    // Array access with []
    array_access: $ => prec(8, seq(
      field('array', choice($.identifier, $.call_expression)),
      '[',
      field('index', $.expression),
      ']',
    )),

    // Dict access with {}
    dict_access: $ => prec(8, seq(
      field('dict', choice($.identifier, $.call_expression)),
      '{',
      field('key', $.string),
      '}',
    )),

    // Member access with dot notation
    member_access: $ => prec(9, seq(
      field('object', choice($.identifier, $.call_expression, $.member_access)),
      '.',
      field('member', $.identifier),
    )),

    // Array literal with []
    array_literal: $ => seq(
      '[',
      optional(seq(
        $.expression,
        repeat(seq(',', $.expression)),
      )),
      ']',
    ),

    // Dict literal with <> (the legacy {} form is ambiguous with structs).
    dict_literal: $ => seq(
      '<',
      optional(seq(
        $.dict_pair,
        repeat(seq(',', $.dict_pair)),
      )),
      '>',
    ),

    // Bare object literal with {}
    object_literal: $ => seq(
      '{',
      optional(seq(
        $.object_pair,
        repeat(seq(',', $.object_pair)),
      )),
      '}',
    ),

    // Struct instantiation: Signal{name: name, handler: handler}
    typed_object_literal: $ => seq(
      field('type_name', $.identifier),
      '{',
      optional(seq(
        $.object_pair,
        repeat(seq(',', $.object_pair)),
      )),
      '}',
    ),

    object_pair: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $.expression),
    ),

    dict_pair: $ => seq(
      field('key', $.string),
      ':',
      field('value', $.expression),
    ),

    // Parenthesized expression
    parenthesized_expression: $ => seq(
      '(',
      $.expression,
      ')',
    ),

    // Primitives
    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    number: $ => choice(
      /\d+\.\d+/,  // float
      /\d+/,       // int
    ),

    string: $ => token(seq(
      '"',
      repeat(choice(
        /[^"\\]/,
        /\\./,
      )),
      '"',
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
  },
});
