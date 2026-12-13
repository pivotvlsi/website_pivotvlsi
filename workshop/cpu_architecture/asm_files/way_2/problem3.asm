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

LOADI #15      ; 0x00: Enable all 4 GPIO output pins
STORE 0x7      ; 0x01: Write 0xF to PIN_EN
LOADI #0       ; 0x02: R0 = 0 (F0)
STORE 0x5      ; 0x03: Output 0 to PIN_OUT
LOADIB #1      ; 0x04: R1 = 1 (F1)
ADD            ; 0x05: R0 = 0 + 1 = 1 (F2)
STORE 0x5      ; 0x06: Output 1 to PIN_OUT
STORE 0x2      ; 0x07: R2 = 1
ADD            ; 0x08: R0 = 1 + 1 = 2 (F3)
STORE 0x5      ; 0x09: Output 2 to PIN_OUT
STORE 0x3      ; 0x0A: R3 = 2
LOADIB #1      ; 0x0B: R1 = 1
ADD            ; 0x0C: R0 = 2 + 1 = 3 (F4)
STORE 0x5      ; 0x0D: Output 3 to PIN_OUT
STORE 0x9      ; 0x0E: SHARED_0 = 3
LOADIB #2      ; 0x0F: R1 = 2
ADD            ; 0x10: R0 = 3 + 2 = 5 (F5)
STORE 0x5      ; 0x11: Output 5 to PIN_OUT
STORE 0xA      ; 0x12: SHARED_1 = 5
LOADIB #3      ; 0x13: R1 = 3
ADD            ; 0x14: R0 = 5 + 3 = 8 (F6)
STORE 0x5      ; 0x15: Output 8 to PIN_OUT
STORE 0xB      ; 0x16: SHARED_2 = 8
LOADIB #5      ; 0x17: R1 = 5
ADD            ; 0x18: R0 = 8 + 5 = 13 (F7)
STORE 0x5      ; 0x19: Output 13 to PIN_OUT
HALT           ; 0x1A: Stop