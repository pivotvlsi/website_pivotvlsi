; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: UNROLLED FIBONACCI (R0=0, R1=1, R2=0, ADD/SHIFT)
; ==============================================================================
; Algorithm (unrolled without loop, no GPIO):
;   Init: R0 = 0, R1 = 1, R2 = 0
;   Repeat: ADD (R0 = R0 + R1), save R3, R1 = R2, R2 = R0
; Target: asm_files/way_2/problem3.asm (29 instructions <= 32 max)
; ==============================================================================

LOADI #0       ; 0x00: R0 = 0
STORE 0x2      ; 0x01: R2 = 0
LOADI #1       ; 0x02: R0 = 1
STORE 0x1      ; 0x03: R1 = 1
LOAD 0x2       ; 0x04: R0 = 0

; --- Step 1: F = 1 ---
ADD            ; 0x05: R0 = 0 + 1 = 1
STORE 0x3      ; 0x06: R3 = 1
LOAD 0x2       ; 0x07: R0 = old R2 (0)
STORE 0x1      ; 0x08: R1 = R2 (0)
LOAD 0x3       ; 0x09: R0 = 1
STORE 0x2      ; 0x0A: R2 = R0 (1)

; --- Step 2: F = 1 ---
ADD            ; 0x0B: R0 = 1 + 0 = 1
STORE 0x3      ; 0x0C: R3 = 1
LOAD 0x2       ; 0x0D: R0 = old R2 (1)
STORE 0x1      ; 0x0E: R1 = R2 (1)
LOAD 0x3       ; 0x0F: R0 = 1
STORE 0x2      ; 0x10: R2 = R0 (1)

; --- Step 3: F = 2 ---
ADD            ; 0x11: R0 = 1 + 1 = 2
STORE 0x3      ; 0x12: R3 = 2
LOAD 0x2       ; 0x13: R0 = old R2 (1)
STORE 0x1      ; 0x14: R1 = R2 (1)
LOAD 0x3       ; 0x15: R0 = 2
STORE 0x2      ; 0x16: R2 = R0 (2)

; --- Step 4: F = 3 ---
ADD            ; 0x17: R0 = 2 + 1 = 3
STORE 0x3      ; 0x18: R3 = 3
LOAD 0x2       ; 0x19: R0 = old R2 (2)
STORE 0x1      ; 0x1A: R1 = R2 (2)
LOAD 0x3       ; 0x1B: R0 = 3
STORE 0x2      ; 0x1C: R2 = R0 (3)

; --- Step 5: F = 5 ---
ADD            ; 0x1D: R0 = 3 + 2 = 5
STORE 0x3      ; 0x1E: R3 = 5
HALT           ; 0x1F: Stop
