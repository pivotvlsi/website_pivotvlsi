; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: FIBONACCI SEQUENCE GENERATOR (LOOP + HALT)
; ==============================================================================
; Problem: Compute Fibonacci Sequence with loop:
;   Init: R0 = 0, R1 = 1, R2 = 0
;   Loop: ADD (R0 = R0 + R1), JMPC 1 (halt on 4-bit overflow > 15),
;         R3 = R0, R1 = R2, R2 = R3, JMP 0
; Target: asm_files/way_3/problem3.asm
;
; Jump Table Configuration:
;   - JUMP_TABLE[0] = 0x5  (Loop start: ADD)
;   - JUMP_TABLE[1] = 0xD  (Exit: HALT on 4-bit carry/overflow after 13)
; ==============================================================================

; #JUMP_TABLE[0] = 0x5
; #JUMP_TABLE[1] = 0xD

LOADI #0       ; 0x00: R0 = 0
STORE 0x2      ; 0x01: R2 = 0
LOADI #1       ; 0x02: R0 = 1
STORE 0x1      ; 0x03: R1 = 1
LOAD 0x2       ; 0x04: R0 = 0

; --- Loop Start (0x05) ---
ADD            ; 0x05: R0 = R0 + R1
JMPC 1         ; 0x06: If 4-bit overflow (> 15, after 13), jump to HALT (0xD)
STORE 0x3      ; 0x07: R3 = R0 (current Fibonacci term)
LOAD 0x2       ; 0x08: R0 = old R2
STORE 0x1      ; 0x09: R1 = R2
LOAD 0x3       ; 0x0A: R0 = current Fibonacci term
STORE 0x2      ; 0x0B: R2 = R0
JMP 0          ; 0x0C: Jump back to 0x05 (ADD)
HALT           ; 0x0D: Stop
