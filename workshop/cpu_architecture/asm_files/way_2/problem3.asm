; ==============================================================================
; PIVOT-IV CPU ARCHITECTURE: UNROLLED FIBONACCI SEQUENCE (NO LOOPS)
; ==============================================================================
; Problem: Compute Fibonacci sequence without loops: 0, 1, 1, 2, 3, 5, 8
; Target: asm_files/way_2/problem3.asm
; Compliance: Strict isa_spec.md (Purely 16 Hardware Instructions, Linear Execution)
;
; Fibonacci Memory Destination Mapping (Pure Scratch / Shared Memory):
;   - F(0) = 0   (Initial ACC)
;   - F(1) = 1   (Initial B)
;   - F(2) = 1   -> Stored into Memory 0x2 (R2 Scratchpad)
;   - F(3) = 2   -> Stored into Memory 0x3 (R3 Scratchpad)
;   - F(4) = 3   -> Stored into Memory 0x9 (SHARED_0 / Scratch)
;   - F(5) = 5   -> Stored into Memory 0xA (SHARED_1 / Scratch)
;   - F(6) = 8   -> Stored into Memory 0xB (SHARED_2 / Scratch)
;
; Instruction Layout (Fits exactly in 16 nibbles / instruction memory 0x0 to 0xF):
; ==============================================================================

LOADI #0       ; 0x0: R0 = 0 (F0)
LOADIB #1      ; 0x1: R1 = 1 (F1)
ADD            ; 0x2: R0 = 0 + 1 = 1 (F2)
STORE 0x2      ; 0x3: R2 = 1
ADD            ; 0x4: R0 = 1 + 1 = 2 (F3)
STORE 0x3      ; 0x5: R3 = 2
LOADIB #1      ; 0x6: R1 = 1
ADD            ; 0x7: R0 = 2 + 1 = 3 (F4)
STORE 0x9      ; 0x8: SHARED_0 = 3
LOADIB #2      ; 0x9: R1 = 2
ADD            ; 0xA: R0 = 3 + 2 = 5 (F5)
STORE 0xA      ; 0xB: SHARED_1 = 5
LOADIB #3      ; 0xC: R1 = 3
ADD            ; 0xD: R0 = 5 + 3 = 8 (F6)
STORE 0xB      ; 0xE: SHARED_2 = 8
HALT           ; 0xF: Stop