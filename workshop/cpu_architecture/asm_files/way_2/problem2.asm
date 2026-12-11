; PIVOT-IV 4-bit Fibonacci Series: 0, 1, 1, 2, 3, 5, 8, 13
LOADI #0       ; R0 = 0 (F0)
STORE 0x5      ; Output 0 to PIN_OUT
LOADIB #1      ; R1 = 1 (F1)
MOV R0, R1     ; R0 = 1
STORE 0x5      ; Output 1 to PIN_OUT
ADD            ; R0 = 1 + 1 = 2 (F2)
STORE 0x5      ; Output 2 to PIN_OUT
LOADIB #1      ; R1 = 1
ADD            ; R0 = 2 + 1 = 3 (F3)
STORE 0x5      ; Output 3 to PIN_OUT
LOADIB #2      ; R1 = 2
ADD            ; R0 = 3 + 2 = 5 (F4)
STORE 0x5      ; Output 5 to PIN_OUT
LOADIB #3      ; R1 = 3
ADD            ; R0 = 5 + 3 = 8 (F5)
STORE 0x5      ; Output 8 to PIN_OUT
LOADIB #5      ; R1 = 5
ADD            ; R0 = 8 + 5 = 13 (F6)
STORE 0x5      ; Output 13 to PIN_OUT
HALT