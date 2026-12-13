; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: UNROLLED PIN TOGGLE (NO LOOP)
; ==============================================================================
; Problem: R5 = 1 (PIN_EN), then R6 = 1, R6 = 0 (PIN_OUT) repeatedly without loop.
; Target: asm_files/way_2/problem4.asm (28 instructions <= 32 max)
; ==============================================================================

LOADI #1       ; 0x00: R0 = 1
STORE 0x5      ; 0x01: R5 (PIN_EN) = 1 (Enable Pin 0 output)
STORE 0x6      ; 0x02: R6 (PIN_OUT) = 1
LOADI #0       ; 0x03: R0 = 0
STORE 0x6      ; 0x04: R6 (PIN_OUT) = 0
LOADI #1       ; 0x05: R0 = 1
STORE 0x6      ; 0x06: R6 (PIN_OUT) = 1
LOADI #0       ; 0x07: R0 = 0
STORE 0x6      ; 0x08: R6 (PIN_OUT) = 0
LOADI #1       ; 0x09: R0 = 1
STORE 0x6      ; 0x0A: R6 (PIN_OUT) = 1
LOADI #0       ; 0x0B: R0 = 0
STORE 0x6      ; 0x0C: R6 (PIN_OUT) = 0
LOADI #1       ; 0x0D: R0 = 1
STORE 0x6      ; 0x0E: R6 (PIN_OUT) = 1
LOADI #0       ; 0x0F: R0 = 0
STORE 0x6      ; 0x10: R6 (PIN_OUT) = 0
LOADI #1       ; 0x11: R0 = 1
STORE 0x6      ; 0x12: R6 (PIN_OUT) = 1
LOADI #0       ; 0x13: R0 = 0
STORE 0x6      ; 0x14: R6 (PIN_OUT) = 0
LOADI #1       ; 0x15: R0 = 1
STORE 0x6      ; 0x16: R6 (PIN_OUT) = 1
LOADI #0       ; 0x17: R0 = 0
STORE 0x6      ; 0x18: R6 (PIN_OUT) = 0
LOADI #1       ; 0x19: R0 = 1
STORE 0x6      ; 0x1A: R6 (PIN_OUT) = 1
HALT           ; 0x1B: Stop
