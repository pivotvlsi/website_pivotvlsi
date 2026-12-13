; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: TIMER-BASED N-PULSE CLOCK GENERATOR (LOOP + HALT)
; ==============================================================================
; Problem: Generate N = 5 clock pulses on Pin 0 with adjustable frequency (TIMER)
;          and HALT automatically. Change LOADI #11 to #(16 - N) for N = 1..15.
; Target File: asm_files/way_4/problem4.asm
;
; Jump Table Mapping:
;   - JUMP_TABLE[0] = 0x7  (Loop start: SET1 0)
;   - JUMP_TABLE[1] = 0x14 (Exit: HALT after N pulses)
; ==============================================================================

; #JUMP_TABLE[0] = 0x7
; #JUMP_TABLE[1] = 0x14

LOADI #1       ; 0x00: R0 = 1
STORE 0x5      ; 0x01: Enable Pin 0 output (PIN_EN = 1)
STORE 0x1      ; 0x02: R1 = 1 (pulse counter increment)
; --- Frequency Control: Half-period timer delay (0..15 cycles) ---
; Higher value -> longer half-period -> lower frequency
; Lower value  -> shorter half-period -> higher frequency
LOADI #4       ; 0x03: Half-period timer delay (4 cycles)
STORE 0x2      ; 0x04: R2 = 4

; --- Pulse Count Control: N pulses (1..15) ---
; Set LOADI #(16 - N), e.g. #11 for 5 pulses, #6 for 10 pulses, #1 for 15 pulses
LOADI #11      ; 0x05: 16 - 5 = 11 (for 5 pulses)
STORE 0x3      ; 0x06: R3 = 11

; --- Clock Generator Loop (0x07) ---
SET1 0         ; 0x07: Pin 0 HIGH
LOAD 0x2       ; 0x08: R0 = delay
STORE 0x7      ; 0x09: Load TIMER
LOAD 0x7       ; 0x0A: Stall HIGH phase
SET0 0         ; 0x0B: Pin 0 LOW
LOAD 0x2       ; 0x0C: R0 = delay
STORE 0x7      ; 0x0D: Load TIMER
LOAD 0x7       ; 0x0E: Stall LOW phase
LOAD 0x3       ; 0x0F: R0 = pulse counter (R3)
ADD            ; 0x10: R0 = R3 + 1
JMPC 1         ; 0x11: After 5 pulses (overflow > 15), jump to HALT (0x14)
STORE 0x3      ; 0x12: R3 = R0
JMP 0          ; 0x13: Jump back to 0x07
HALT           ; 0x14: Stop
