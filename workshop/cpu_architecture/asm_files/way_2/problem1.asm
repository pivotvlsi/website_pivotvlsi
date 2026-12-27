; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: REGISTER INITIALIZATION (ISA SPEC LOAD/STORE)
; ==============================================================================
; Task: Store 1 in B, 2 in R2, and 4 in R3
; Compliance: Strict isa_spec.md (No MOV instruction; purely LOADI, LOADIB, STORE)
; Registers:
;   - B  (0x1) = 1
;   - R2 (0x2) = 2
;   - R3 (0x3) = 4
; ==============================================================================

LOADIB #1      ; B = 1
LOADI #2       ; R0 = 2
STORE 0x2      ; R2 = 2
LOADI #4       ; R0 = 4
STORE 0x3      ; R3 = 4
HALT