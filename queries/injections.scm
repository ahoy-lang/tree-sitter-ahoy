; Ahoy has no embedded languages. Zed requires an @injection.content capture
; in any injections query, so keep a deliberately never-matching rule rather
; than shipping an empty query (which Zed logs as a missing-capture error).
((comment) @injection.content
 (#eq? @injection.content "__ahoy_no_injection__")
 (#set! injection.language "ahoy"))
