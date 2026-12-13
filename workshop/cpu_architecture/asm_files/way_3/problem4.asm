; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: CONTROLLED N-PULSE GENERATOR (LOOP + HALT)
; ==============================================================================
; Problem: R5 = 1 (PIN_EN), toggle R6 (PIN_OUT) for N = 5 pulses, then HALT.
;          Change #11 to #(16 - N) to generate any N pulses (1..15).
; Target: asm_files/way_3/problem4.asm
;
; Jump Table Configuration:
;   - JUMP_TABLE[0] = 0x5  (Loop start: LOADI #1)
;   - JUMP_TABLE[1] = 0xE  (Exit: HALT after N pulses)
; ==============================================================================

; #JUMP_TABLE[0] = 0x5
; #JUMP_TABLE[1] = 0xE

LOADI #1       ; 0x00: R0 = 1
STORE 0x5      ; 0x01: R5 (PIN_EN) = 1 (Enable Pin 0 output)
STORE 0x1      ; 0x02: R1 = 1 (counter increment)
LOADI #11      ; 0x03: 16 - 5 = 11 (for 5 pulses)
STORE 0x2      ; 0x04: R2 = 11

; --- Loop Start (0x05) ---
LOADI #1       ; 0x05: R0 = 1
STORE 0x6      ; 0x06: R6 (PIN_OUT) = 1
LOADI #0       ; 0x07: R0 = 0
STORE 0x6      ; 0x08: R6 (PIN_OUT) = 0
LOAD 0x2       ; 0x09: R0 = R2
ADD            ; 0x0A: R0 = R2 + 1
JMPC 1         ; 0x0B: After 5 pulses (overflow > 15), jump to HALT (0xE)
STORE 0x2      ; 0x0C: R2 = R0
JMP 0          ; 0x0D: Jump back to 0x05
HALT           ; 0x0E: Stop
